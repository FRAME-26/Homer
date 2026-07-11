"""
Core Infrastructure: WebSocket connection manager for room-based signalling.

Manages WebSocket connections per room, supports signalling messages for
WebRTC peer-to-peer camera streaming, and broadcasts director decisions
to all clients in a room.

Supported signal types:
    register, offer, answer, ice_candidate,
    camera_connected, camera_disconnected, switch_program
"""

import json
import logging
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """
    Manages WebSocket connections grouped by room.

    Each room maintains a set of connected WebSocket instances.
    """

    def __init__(self) -> None:
        # room_id -> set of WebSocket connections
        self._rooms: dict[str, set[WebSocket]] = {}

    # ------------------------------------------------------------------
    # Connection lifecycle
    # ------------------------------------------------------------------

    async def connect(self, websocket: WebSocket, room_id: str) -> None:
        """Accept the WebSocket and join the specified room."""
        await websocket.accept()
        self._rooms.setdefault(room_id, set()).add(websocket)
        logger.info(
            "WebSocket connected: room=%s, client=%s",
            room_id,
            id(websocket),
        )

    def disconnect(self, websocket: WebSocket, room_id: str) -> None:
        """Remove the WebSocket from the room and clean up empty rooms."""
        room = self._rooms.get(room_id)
        if room is not None:
            room.discard(websocket)
            if not room:
                del self._rooms[room_id]
        logger.info(
            "WebSocket disconnected: room=%s, client=%s",
            room_id,
            id(websocket),
        )

    # ------------------------------------------------------------------
    # Messaging
    # ------------------------------------------------------------------

    async def broadcast(self, room_id: str, message: dict[str, Any]) -> None:
        """Send a JSON-encoded message to every client in the room."""
        room = self._rooms.get(room_id)
        if room is None:
            return

        payload = json.dumps(message, default=str)
        stale: list[WebSocket] = []

        for ws in room:
            try:
                await ws.send_text(payload)
            except Exception:
                stale.append(ws)

        # Clean up any websockets that failed during send
        for ws in stale:
            self.disconnect(ws, room_id)

    # ------------------------------------------------------------------
    # Signal handling
    # ------------------------------------------------------------------

    async def handle_signal(
        self,
        websocket: WebSocket,
        room_id: str,
        data: dict[str, Any],
    ) -> None:
        """
        Route an incoming signal message based on its *type* field.

        Supported signal types (MVP Placeholder):
            - register         : Client announces itself (e.g. camera-id or director).
            - offer / answer / ice_candidate : WebRTC signalling relay.
            - camera_connected / camera_disconnected : Camera lifecycle events.
            - switch_program   : Director requests a camera switch.
        """
        signal_type = data.get("type", "")

        if signal_type in ("offer", "answer", "ice_candidate"):
            # Relay WebRTC signalling to the rest of the room (excluding sender)
            await self._relay(websocket, room_id, data)
        elif signal_type == "register":
            await self.broadcast(room_id, {"type": "register_ack", "status": "ok"})
        elif signal_type in ("camera_connected", "camera_disconnected", "switch_program"):
            # Broadcast lifecycle / director events to all clients
            await self.broadcast(room_id, data)
        else:
            logger.warning("Unknown signal type '%s' from room '%s'", signal_type, room_id)
            await websocket.send_json({"type": "error", "message": f"Unknown signal: {signal_type}"})

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    async def _relay(self, sender: WebSocket, room_id: str, data: dict[str, Any]) -> None:
        """Send *data* to every client in the room except the *sender*."""
        room = self._rooms.get(room_id)
        if room is None:
            return

        payload = json.dumps(data, default=str)

        for ws in room:
            if ws is sender:
                continue
            try:
                await ws.send_text(payload)
            except Exception:
                pass