# routes/dashboard.py

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from backend.db import get_user_by_aadhaar

router = APIRouter()

class DashboardData(BaseModel):
    name: str
    email: str
    phone: str
    voter_id: str
    voting_status: str

@router.get("/dashboard", response_model=DashboardData, tags=["Dashboard"])
async def get_dashboard(aadhaar: str = Query(...)):
    user = get_user_by_aadhaar(aadhaar)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return DashboardData(
        name=user["name"],
        email=user["email"],
        phone=user["phone"],
        voter_id=user["voter_id"],
        voting_status=user["voting_status"]
    )
