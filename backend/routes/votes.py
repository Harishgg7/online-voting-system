from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.db import get_connection 
# REMOVE THIS LINE:
# from ..blockchain_service import blockchain_controller

import hashlib
import os
from web3 import Web3


router = APIRouter()


class VoteRequest(BaseModel):
    aadhaar: str
    candidate_id: int


SALT = os.environ.get("VOTER_HASH_SALT", "my_secret_voting_salt_2025")


def get_voter_hash_bytes32(aadhaar: str) -> str:
    """
    Generates a secure SHA-256 hash of the Aadhaar number plus a salt, 
    formatted as a 0x-prefixed hex string for use as bytes32 in Solidity.
    """
    data_to_hash = (aadhaar + SALT).encode('utf-8')
    sha256 = hashlib.sha256(data_to_hash).hexdigest()
    return '0x' + sha256


@router.get("/candidates")
def get_candidates():
    conn = get_connection()
    c = conn.cursor()
    
    c.execute("""
        SELECT parties.id, parties.name, parties.symbol_url, parties.history, parties.agenda
        FROM parties
    """)
    candidates = [dict(row) for row in c.fetchall()]
    conn.close()
    return candidates


@router.post("/vote")
def cast_vote(vote: VoteRequest):
    # FIX: Import blockchain_controller inside the function to get the updated value
    from backend.blockchain_service import blockchain_controller
    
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
        print(f"[Vote Route] Calling blockchain_controller.cast_vote with hash: {voter_id_hash[:10]}... and candidate: {vote.candidate_id}")
        tx_hash = blockchain_controller.cast_vote(voter_id_hash, vote.candidate_id)
        print(f"[Vote Route] Blockchain transaction successful: {tx_hash}")
        
    except Exception as e:
        # Check for specific Solidity revert messages from the transaction receipt
        error_message = str(e)
        if "Voter has already cast a ballot" in error_message:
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
        print(f"[Vote Route] Local database updated successfully")
        
    except Exception as e:
        print(f"CRITICAL WARNING: Local DB update failed AFTER blockchain vote! Tx: {tx_hash}, Error: {e}")
        conn.rollback()
        conn.close()
        raise HTTPException(status_code=500, detail="Vote recorded on blockchain, but local status update failed.")
    
    conn.close()

    return {
        "message": "Vote cast and recorded successfully on blockchain.",
        "tx_hash": tx_hash
    }
