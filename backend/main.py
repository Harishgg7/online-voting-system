from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
# Import initialization function and the global controller variable from the service file
from backend.blockchain_service import initialize_blockchain_controller, blockchain_controller, get_blockchain_status

from backend.routes.dashboard import router as dashboard_router
from backend.routes.parties import router as parties_router
from backend.routes.auth import router as auth_router
from backend.routes.votes import router as votes_router


app = FastAPI(title="E-Voting Service") 


# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update for your frontend origin in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- CRITICAL FIX: Initialize blockchain on startup event ---
@app.on_event("startup")
async def startup_event():
    """Initialize blockchain connection when FastAPI starts"""
    print("\n" + "="*70)
    print("🚀 E-Voting Service Starting...")
    print("="*70)
    
    # Call the initialization function
    success = initialize_blockchain_controller()
    
    if success:
        print("✅ Application startup complete - All systems ready")
        print("   → Blockchain: Connected to Ganache")
    else:
        print("⚠️  WARNING: Application started but blockchain is unavailable!")
        print("   → The /vote endpoint will return 503 errors")
        print("   → Solution: Start Ganache with 'ganache-cli --port 8545'")
        print("   → Then restart this FastAPI server")
    
    print("="*70 + "\n")


# Register routers (MUST be after app = FastAPI(...))
app.include_router(dashboard_router, tags=["Dashboard"])
app.include_router(parties_router, tags=["Parties"])
app.include_router(auth_router, tags=["Authentication"])
app.include_router(votes_router, tags=["Voting"])


# Health check endpoint with detailed status
@app.get("/")
def read_root():
    """Root endpoint with service status"""
    blockchain_status = get_blockchain_status()
    return {
        "message": "E-Voting Service is running",
        "blockchain": blockchain_status
    }


# Dedicated health check endpoint
@app.get("/health")
def health_check():
    """Detailed health check for monitoring"""
    blockchain_status = get_blockchain_status()
    
    return {
        "api": "online",
        "blockchain": blockchain_status,
        "endpoints": {
            "dashboard": "available",
            "parties": "available",
            "auth": "available",
            "votes": "available" if blockchain_status["connected"] else "unavailable (blockchain offline)"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
