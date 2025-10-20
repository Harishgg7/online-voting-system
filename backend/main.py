from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
# Import initialization function and the global controller variable from the service file
from .blockchain_service import initialize_blockchain_controller, blockchain_controller 

from backend.routes.dashboard import router as dashboard_router
from backend.routes.parties import router as parties_router
from backend.routes.auth import router as auth_router
from backend.routes.votes import router as votes_router


# 1. Initialize the controller before the application starts up
# This establishes the connection to Ganache
initialize_blockchain_controller()


app = FastAPI(title="E-Voting Service") 

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update for your frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers (MUST be after app = FastAPI(...))
app.include_router(dashboard_router)
app.include_router(parties_router)
app.include_router(auth_router)
app.include_router(votes_router)


# Example of a health check endpoint
@app.get("/")
def read_root():
    # Use the global controller imported from the service module
    blockchain_status = "Connected" if blockchain_controller else "Disconnected"
    return {"message": "E-Voting Service is running", "blockchain_status": blockchain_status}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
