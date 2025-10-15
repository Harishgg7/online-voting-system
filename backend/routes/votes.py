from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.db import get_connection 

router = APIRouter()

class VoteRequest(BaseModel):
    aadhaar: str
    candidate_id: int

@router.get("/candidates")
def get_candidates():
    conn = get_connection()
    c = conn.cursor()
    c.execute("""
        SELECT candidates.id, candidates.name, candidates.photo_url, parties.name AS party, parties.symbol_url
        FROM candidates
        JOIN parties ON candidates.party_id = parties.id
    """)
    candidates = [dict(row) for row in c.fetchall()]
    conn.close()
    return candidates

@router.post("/vote")
def cast_vote(vote: VoteRequest):
    conn = get_connection()
    c = conn.cursor()

    # Check if user exists and fetch voting status
    c.execute("SELECT id, voting_status FROM users WHERE aadhar = ?", (vote.aadhaar,))
    user = c.fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="User not found")

    if user["voting_status"] == "Voted":
        conn.close()
        raise HTTPException(status_code=400, detail="User has already voted")

    # Validate candidate ID
    c.execute("SELECT id FROM candidates WHERE id = ?", (vote.candidate_id,))
    candidate = c.fetchone()
    if not candidate:
        conn.close()
        raise HTTPException(status_code=404, detail="Candidate not found")

    # Insert vote and update user voting status
    c.execute("INSERT INTO votes (user_id, candidate_id) VALUES (?, ?)", (user["id"], vote.candidate_id))
    c.execute("UPDATE users SET voting_status = 'Voted' WHERE id = ?", (user["id"],))
    conn.commit()
    conn.close()

    return {"message": "Vote cast successfully"}
