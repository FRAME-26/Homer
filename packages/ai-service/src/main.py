"""
MVP Placeholder: AI Service entry point for Autonomous AI Production Director.

Core Infrastructure: This FastAPI service exposes REST endpoints for the
AI director's decision-making pipeline. During the MVP phase, it returns
simulated predictions. In production, it will orchestrate ONNX model inference
across multiple camera feeds in real-time.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

from .predictor import DirectorPredictor

# ---------------------------------------------------------------------------
# Core Infrastructure: Request and response schemas
# ---------------------------------------------------------------------------


class PredictRequest(BaseModel):
    """
    MVP Placeholder: Request schema for the /predict endpoint.

    In the full implementation, this will include frame data (e.g., base64-encoded
    images or tensor buffers) for each camera feed.
    """

    cameras: List[int]
    session_id: Optional[str] = None


class PredictResponse(BaseModel):
    """
    MVP Placeholder: Response schema for the /predict endpoint.

    Contains the selected camera ID, a human-readable reason, and a confidence
    score indicating the model's certainty in its decision.
    """

    camera_id: int
    reason: str
    confidence: float
    session_id: Optional[str] = None


# ---------------------------------------------------------------------------
# Core Infrastructure: FastAPI application setup
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Autonomous AI Production Director — MVP Placeholder",
    version="0.1.0",
    description="MVP Placeholder: AI service that simulates real-time camera selection decisions.",
)

# MVP Placeholder: Allow all origins for development convenience.
# In production, restrict to specific origins and use HTTPS.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MVP Placeholder: Global predictor instance
predictor = DirectorPredictor()


# ---------------------------------------------------------------------------
# Core Infrastructure: Endpoints
# ---------------------------------------------------------------------------


@app.get("/health")
async def health_check():
    """
    MVP Placeholder: Health check endpoint.

    Returns a simple status indicator so orchestrators (Docker, Kubernetes)
    can verify the service is alive.

    Returns:
        dict: Status and service name.
    """
    return {
        "status": "ok",
        "service": "ai-service",
        "version": "0.1.0",
        "message": "MVP Placeholder: AI Service is running",
    }


@app.post("/predict", response_model=PredictResponse)
async def predict(request: PredictRequest):
    """
    MVP Placeholder: Make a simulated director decision.

    Accepts a list of available camera IDs and an optional session identifier,
    then delegates to DirectorPredictor for the simulated AI decision.

    Args:
        request: PredictRequest containing camera list and session_id.

    Returns:
        PredictResponse: The simulated camera selection.
    """
    result = predictor.predict(request.cameras)
    return PredictResponse(
        camera_id=result["camera_id"],
        reason=result["reason"],
        confidence=result["confidence"],
        session_id=request.session_id,
    )


# ---------------------------------------------------------------------------
# Core Infrastructure: Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    print("MVP Placeholder: AI Service running with simulated decisions")
    uvicorn.run(app, host="0.0.0.0", port=8001)