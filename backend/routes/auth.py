# routes/auth.py

import os
import random
import time
from typing import Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

# Adjust import based on your project layout
from backend.db import get_user_by_aadhaar

router = APIRouter()

MAILGUN_API_KEY = "fdc765ac0f67053572a3fecc08911e66-5e1ffd43-05af7c36"
MAILGUN_DOMAIN = "sandboxfaaafd090a654864af16d0c5c7b05ef7.mailgun.org"
SENDER_EMAIL = "postmaster@sandboxfaaafd090a654864af16d0c5c7b05ef7.mailgun.org"
OTP_EXPIRY_SECONDS = 300

OTP_STORE: Dict[str, Dict[str, Any]] = {}  # Aadhaar -> {otp, expiry}

class OTPRequest(BaseModel):
    aadhaar_number: str

class OTPVerify(BaseModel):
    aadhaar_number: str
    otp: str

class VoterData(BaseModel):
    name: str
    email: str
    voting_status: str

def generate_otp() -> str:
    return str(random.randint(100000, 999999))

def send_otp_email(recipient_email: str, otp: str) -> None:
    try:
        import requests
    except ImportError:
        print("ERROR: 'requests' library not found. Run 'pip install requests'.")
        return

    print(f"Preparing to send OTP {otp} to {recipient_email}...")

    if MAILGUN_API_KEY == "fdc765ac0f67053572a3fecc08911e66-5e1ffd43-05af7c36" or MAILGUN_DOMAIN == "sandboxfaaafd090a654864af16d0c5c7b05ef7.mailgun.org":
        print("--- MAILGUN SIMULATION MODE ACTIVE ---")
        print(f"Simulation: Email 'sent' to {recipient_email} with OTP {otp}")
        print("-------------------------------------")
        return

    try:
        response = requests.post(
            f"https://api.mailgun.net/v3/{MAILGUN_DOMAIN}/messages",
            auth=("api", MAILGUN_API_KEY),
            data={
                "from": f"E-Voting System <{SENDER_EMAIL}>",
                "to": [recipient_email],
                "subject": "Your OTP Code",
                "text": f"Your OTP is {otp}. It expires in 5 minutes."
            }
        )
        response.raise_for_status()
        print(f"Email sent, Mailgun status {response.status_code}")
    except Exception as e:
        print(f"Failed to send email via Mailgun: {e}")

@router.post("/request-otp", tags=["Auth"])
async def request_otp(request: OTPRequest):
    aadhaar = request.aadhaar_number
    user = get_user_by_aadhaar(aadhaar)
    if not user:
        raise HTTPException(status_code=404, detail="Aadhaar not registered")

    otp_code = generate_otp()
    expiry = time.time() + OTP_EXPIRY_SECONDS
    OTP_STORE[aadhaar] = {"otp": otp_code, "expiry": expiry}

    send_otp_email(user["email"], otp_code)

    return {"message": f"OTP sent to {user['email']}", "dev_otp": otp_code}  # Remove dev_otp in prod

@router.post("/verify-otp", response_model=VoterData, tags=["Auth"])
async def verify_otp(request: OTPVerify):
    aadhaar = request.aadhaar_number
    otp_submitted = request.otp

    if aadhaar not in OTP_STORE:
        raise HTTPException(status_code=400, detail="No OTP requested for this Aadhaar")

    otp_info = OTP_STORE[aadhaar]
    if time.time() > otp_info["expiry"]:
        del OTP_STORE[aadhaar]
        raise HTTPException(status_code=400, detail="OTP expired, please request again")

    if otp_submitted != otp_info["otp"]:
        raise HTTPException(status_code=401, detail="Invalid OTP")

    del OTP_STORE[aadhaar]

    user = get_user_by_aadhaar(aadhaar)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return VoterData(
        name=user["name"],
        email=user["email"],
        voting_status=user["voting_status"]
    )
