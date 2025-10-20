from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from backend.db import get_connection 
# Assuming you have an authentication helper to confirm user is an Admin
# from backend.routes.auth import require_admin 

# FIX: Import the initialized blockchain controller from the dedicated service module
from ..blockchain_service import blockchain_controller

router = APIRouter()

# --- Pydantic Models ---

class PartyCard(BaseModel):
    id: int
    name: str
    symbol_url: str
    history: str
    agenda: str

class PartyRegistration(BaseModel):
    """Model for registering a new party."""
    name: str
    symbol_url: str
    history: str
    agenda: str

# --- Dependency (Placeholder for Admin Auth) ---
# In a real system, you would verify the user is the Admin/Owner 
# since addCandidate is onlyOwner in the Solidity contract.
def require_admin():
    # Placeholder: Implement actual JWT/session check here
    return True # For now, we assume authentication passes

# --- Routes ---

@router.get("/parties", response_model=list[PartyCard], tags=["Parties"])
async def get_parties():
    # In a mixed system, we rely on the local database for details 
    # but ensure we have the contract context.

    conn = get_connection()
    c = conn.cursor()
    c.execute("SELECT id, name, symbol_url, history, agenda FROM parties")
    
    # Optional: Get the latest candidate count from the blockchain for verification
    if blockchain_controller:
        try:
            current_blockchain_count = blockchain_controller.get_candidate_count()
            print(f"DEBUG: Blockchain reports {current_blockchain_count} candidates.")
        except Exception as e:
            print(f"WARNING: Could not check blockchain candidate count: {e}")
            
    parties = [PartyCard(**dict(row)) for row in c.fetchall()]
    conn.close()
    
    # TODO: Add logic to ensure parties list matches blockchain count if needed
    
    return parties

@router.post("/parties/register", tags=["Parties"])
async def register_party(
    party_data: PartyRegistration, 
    is_admin: bool = Depends(require_admin) # Check admin status
):
    """
    Registers a new party in the local database and on the blockchain.
    """
    if not is_admin:
        raise HTTPException(status_code=403, detail="Permission denied. Admin privilege required.")
        
    if not blockchain_controller:
        raise HTTPException(status_code=503, detail="Blockchain service is unavailable.")

    # 1. Register on Blockchain (Immutable Record)
    try:
        tx_hash = blockchain_controller.add_candidate(party_data.name)
        
        # Get the new ID assigned by the contract (candidatesCount + 1 from before the transaction)
        # Note: We must wait for the transaction to be mined before getting the final count
        new_candidate_id = blockchain_controller.get_candidate_count() 
        print(f"DEBUG: Candidate {party_data.name} registered on chain with ID {new_candidate_id}. Tx: {tx_hash}")

    except Exception as e:
        # Catch blockchain-specific errors (e.g., Ganache offline, onlyOwner revert)
        print(f"ERROR registering on blockchain: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to commit to blockchain: {e}")

    # 2. Register in Local Database (Display Details)
    conn = get_connection()
    c = conn.cursor()
    try:
        # Use the blockchain ID as the local primary key (CRITICAL for linking)
        c.execute("""
            INSERT INTO parties (id, name, symbol_url, history, agenda)
            VALUES (?, ?, ?, ?, ?)
        """, (
            new_candidate_id, # Use blockchain ID
            party_data.name, 
            party_data.symbol_url, 
            party_data.history, 
            party_data.agenda
        ))
        conn.commit()
    except Exception as e:
        # Rollback or log error if local DB fails after blockchain success
        print(f"WARNING: Local DB insert failed after blockchain success: {e}")
        conn.rollback()
        # In a real-world scenario, you'd need a recovery mechanism here.
        raise HTTPException(status_code=500, detail="Failed to save party details locally.")
    finally:
        conn.close()

    return {
        "status": "success", 
        "message": f"Party {party_data.name} registered successfully.",
        "candidate_id": new_candidate_id,
        "tx_hash": tx_hash
    }
