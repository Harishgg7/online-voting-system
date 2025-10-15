from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes.dashboard import router as dashboard_router
from backend.routes.parties import router as parties_router
from backend.routes.auth import router as auth_router
from backend.routes.votes import router as votes_router

app = FastAPI(title="E-Voting Service")  # Create the FastAPI app first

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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
