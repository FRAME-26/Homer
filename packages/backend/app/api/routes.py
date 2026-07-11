"""
Core Infrastructure: FastAPI router with REST endpoints and WebSocket signalling.

Endpoints:
    POST   /api/session/create              – Create a new production session
    GET    /api/session/{room_id}            – Get session info
    GET    /api/session/{room_id}/cameras    – List cameras in a session
    POST   /api/session/{room_id}/decision   – Record an AI director decision
    GET    /api/session/{room_id}/decisions  – List decision history
    WS     /ws/{room_id}                     – WebSocket signalling endpoint
"""

import json
import logging
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.database import get_db
from app.models.schemas import Camera, DirectorDecision, Session
from app.services.director import DirectorEngine
from app.websocket.handler import ConnectionManager

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Router & shared instances
# ---------------------------------------------------------------------------

router = APIRouter()
manager = ConnectionManager()
director_engine = DirectorEngine()


# ---------------------------------------------------------------------------
# Pydantic request / response schemas
# ---------------------------------------------------------------------------

class CreateSessionResponse(BaseModel):
    room_id: str
    session_id: int


class DecisionRequest(BaseModel):
    """Incoming AI decision payload."""
    camera_id: int | None = Field(None, description="Target camera ID (null for other events)")
    event_type: str = Field(..., description="Type of event, e.g. switch_program, cut, dissolve")
    reason: str = Field(..., description="Human-readable explanation for the decision")


class DecisionResponse(BaseModel):
    id: int
    camera_id: int | None
    event_type: str
    reason: str
    timestamp: str


# ---------------------------------------------------------------------------
# REST endpoints
# ---------------------------------------------------------------------------

@router.post("/api/session/create", response_model=CreateSessionResponse)
async def create_session(db: AsyncSession = Depends(get_db)):
    """
    Create a new production session.

    Generates a unique room_id (UUID v4 hex) and persists a Session row.
    Returns the room_id and the auto-generated session_id.
    """
    room_id = uuid.uuid4().hex
    session = Session(room_id=room_id, is_active=True)
    db.add(session)
    await db.flush()  # populate session.id

    logger.info("Created session: room_id=%s, session_id=%d", room_id, session.id)
    return CreateSessionResponse(room_id=room_id, session_id=session.id)


@router.get("/api/session/{room_id}")
async def get_session(room_id: str, db: AsyncSession = Depends(get_db)):
    """Return information about a session identified by its room_id."""
    result = await db.execute(select(Session).where(Session.room_id == room_id))
    session: Session | None = result.scalars().first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "id": session.id,
        "room_id": session.room_id,
        "created_at": session.created_at.isoformat(),
        "is_active": session.is_active,
    }


@router.get("/api/session/{room_id}/cameras")
async def get_cameras(room_id: str, db: AsyncSession = Depends(get_db)):
    """Return all cameras registered in the given session."""
    # Resolve session first
    result = await db.execute(select(Session).where(Session.room_id == room_id))
    session: Session | None = result.scalars().first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    cam_result = await db.execute(
        select(Camera).where(Camera.session_id == session.id)
    )
    cameras = cam_result.scalars().all()

    return [
        {
            "id": c.id,
            "camera_label": c.camera_label,
            "stream_url": c.stream_url,
            "connected_at": c.connected_at.isoformat(),
            "is_active": c.is_active,
        }
        for c in cameras
    ]


@router.post("/api/session/{room_id}/decision", response_model=DecisionResponse)
async def create_decision(
    room_id: str,
    payload: DecisionRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Accept an AI director decision, validate it through the rule engine,
    persist it, and broadcast the decision via WebSocket.

    MVP Placeholder: Validation is limited to the debounce rule.
    """
    try:
        decision = await director_engine.process_decision(
            db=db,
            room_id=room_id,
            camera_id=payload.camera_id,
            event_type=payload.event_type,
            reason=payload.reason,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=429, detail=str(exc))  # Too Many Requests

    # Broadcast the decision to all WebSocket clients in the room
    broadcast_msg = {
        "type": "switch_program",
        "camera_id": payload.camera_id,
        "event_type": payload.event_type,
        "reason": payload.reason,
        "timestamp": decision.timestamp.isoformat(),
    }
    await manager.broadcast(room_id, broadcast_msg)

    return DecisionResponse(
        id=decision.id,
        camera_id=decision.camera_id,
        event_type=decision.event_type,
        reason=decision.reason,
        timestamp=decision.timestamp.isoformat(),
    )


@router.get("/api/session/{room_id}/decisions")
async def get_decisions(room_id: str, db: AsyncSession = Depends(get_db)):
    """Return the decision history for a session, ordered by timestamp."""
    result = await db.execute(select(Session).where(Session.room_id == room_id))
    session: Session | None = result.scalars().first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    dec_result = await db.execute(
        select(DirectorDecision)
        .where(DirectorDecision.session_id == session.id)
        .order_by(DirectorDecision.timestamp.desc())
    )
    decisions = dec_result.scalars().all()

    return [
        {
            "id": d.id,
            "camera_id": d.camera_id,
            "event_type": d.event_type,
            "reason": d.reason,
            "timestamp": d.timestamp.isoformat(),
        }
        for d in decisions
    ]


# ---------------------------------------------------------------------------
# WebSocket endpoint
# ---------------------------------------------------------------------------

@router.websocket("/ws/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    """
    WebSocket signalling endpoint for a production room.

    On connect the client is added to the room. Incoming text messages are
    parsed as JSON and routed through the ConnectionManager.handle_signal
    method for relaying or broadcasting.

    Supported message types:
        register, offer, answer, ice_candidate,
        camera_connected, camera_disconnected, switch_program
    """
    await manager.connect(websocket, room_id)
    try:
        while True:
            raw = await websocket.receive_text()
            try:
                data: dict[str, Any] = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json(
                    {"type": "error", "message": "Invalid JSON"}
                )
                continue

            await manager.handle_signal(websocket, room_id, data)
    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)
    except Exception:
        manager.disconnect(websocket, room_id)
        raise