# routes/parties.py

from fastapi import APIRouter
from pydantic import BaseModel
from backend.db import get_connection 

router = APIRouter()

class PartyCard(BaseModel):
    id: int
    name: str
    symbol_url: str
    history: str
    agenda: str

@router.get("/parties", response_model=list[PartyCard], tags=["Parties"])
async def get_parties():
    conn = get_connection()
    c = conn.cursor()
    c.execute("SELECT id, name, symbol_url, history, agenda FROM parties")
    parties = [PartyCard(**dict(row)) for row in c.fetchall()]
    conn.close()
    return parties
