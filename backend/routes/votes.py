from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.db import get_connection 
# FIX: Import the initialized blockchain controller from the dedicated service module
from ..blockchain_service import blockchain_controller

import hashlib
import os # For salt generation (optional but good practice)
from web3 import Web3 # Used for formatting

router = APIRouter()

class VoteRequest(BaseModel):
    # Using 'aadhaar' as the input, which will be hashed for blockchain
    aadhaar: str
    candidate_id: int

# --- Helper Function for Hashing (Critical for Blockchain ID) ---

# NOTE: In a production system, you would use a secret salt stored securely 
# to make this hash unique across election instances.
SALT = os.environ.get("VOTER_HASH_SALT", "my_secret_voting_salt_2025")

def get_voter_hash_bytes32(aadhaar: str) -> str:
    """
    Generates a secure SHA-256 hash of the Aadhaar number plus a salt, 
    formatted as a 0x-prefixed hex string for use as bytes32 in Solidity.
    """
    data_to_hash = (aadhaar + SALT).encode('utf-8')
    # Generate SHA-256 hash
    sha256 = hashlib.sha256(data_to_hash).hexdigest()
    # Return as 0x-prefixed hex string (Solidity bytes32 format)
    return '0x' + sha256


# --- Routes ---

@router.get("/candidates")
def get_candidates():
    # This route remains largely the same, relying on the local database for display data.
    conn = get_connection()
    c = conn.cursor()
    
    # We assume 'candidates' table ID matches the blockchain's candidate ID
    c.execute("""
        SELECT parties.id, parties.name, parties.symbol_url, parties.history, parties.agenda
        FROM parties
    """)
    candidates = [dict(row) for row in c.fetchall()]
    conn.close()
    return candidates

@router.post("/vote")
def cast_vote(vote: VoteRequest):
    if not blockchain_controller:
        raise HTTPException(status_code=503, detail="Blockchain service is unavailable.")
        
    conn = get_connection()
    c = conn.cursor()

    # 1. GENERATE BLOCKCHAIN ID HASH
    voter_id_hash = get_voter_hash_bytes32(vote.aadhaar)
    
    # 2. LOCAL DATABASE PRE-CHECKS (Fast and efficient)
    
    # Check if user exists and fetch voting status and local user ID
    c.execute("SELECT id, voting_status FROM users WHERE aadhar = ?", (vote.aadhaar,))
    user = c.fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="User not found")

    if user["voting_status"] == "Voted":
        conn.close()
        raise HTTPException(status_code=400, detail="User has already voted")
    
    # Validate candidate ID (must exist in the local DB and therefore on the chain)
    # Note: Assuming the local table 'parties' is being used for candidates
    c.execute("SELECT id FROM parties WHERE id = ?", (vote.candidate_id,))
    candidate = c.fetchone()
    if not candidate:
        conn.close()
        raise HTTPException(status_code=404, detail="Candidate not found")
        
    local_user_id = user["id"]

    # 3. BLOCKCHAIN TRANSACTION (The core vote action)
    tx_hash = None
    try:
        # The cast_vote function handles signing and sending the transaction
        tx_hash = blockchain_controller.cast_vote(voter_id_hash, vote.candidate_id)
        
    except Exception as e:
        # Check for specific Solidity revert messages from the transaction receipt
        error_message = str(e)
        if "Voter has already cast a ballot" in error_message:
            # Although we checked locally, the blockchain is the source of truth
            # Update local DB just in case, then return error
            c.execute("UPDATE users SET voting_status = 'Voted' WHERE id = ?", (local_user_id,))
            conn.commit()
            conn.close()
            raise HTTPException(status_code=400, detail="User has already voted (Blockchain verified)")
        
        print(f"ERROR: Blockchain vote transaction failed: {error_message}")
        conn.close()
        raise HTTPException(status_code=500, detail=f"Failed to record vote on blockchain. Error: {error_message}")

    # 4. LOCAL DATABASE POST-COMMIT ACTIONS (Audit and Status Update)
    
    try:
        # Update user voting status locally
        c.execute("UPDATE users SET voting_status = 'Voted' WHERE id = ?", (local_user_id,))
        
        # Insert vote audit record including the blockchain transaction hash
        c.execute("INSERT INTO votes (user_id, candidate_id, tx_hash) VALUES (?, ?, ?)", 
                  (local_user_id, vote.candidate_id, tx_hash))
        
        conn.commit()
        
    except Exception as e:
        # Critical error: Vote recorded on blockchain, but local DB update failed.
        # This needs urgent attention but the vote itself is secure.
        print(f"CRITICAL WARNING: Local DB update failed AFTER blockchain vote! Tx: {tx_hash}, Error: {e}")
        conn.rollback()
        conn.close()
        raise HTTPException(status_code=500, detail="Vote recorded on blockchain, but local status update failed.")
    
    conn.close()

    return {
        "message": "Vote cast and recorded successfully on blockchain.",
        "tx_hash": tx_hash
    }
