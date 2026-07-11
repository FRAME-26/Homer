"""
Core Infrastructure: Director rule engine.

Provides the DirectorEngine class which enforces production rules such as
switch debouncing (minimum 2.5 seconds between camera switches, as per
section 6.3 timing rules) before persisting an AI decision to the database.

MVP Placeholder: This is a minimal implementation. Future iterations should
add scene-change detection, shot-type rules, and multi-camera heuristics.
"""

import datetime
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.schemas import DirectorDecision


class DirectorEngine:
    """
    Rule engine that validates and processes AI director decisions.

    MVP Placeholder: Currently only enforces the switch debounce rule.
    """

    def __init__(self) -> None:
        # Track the last switch time per room_id for debounce logic
        self._last_switch_time: dict[str, datetime.datetime] = {}

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def can_switch(self, room_id: str, now: Optional[datetime.datetime] = None) -> bool:
        """
        Check whether a camera switch is allowed for *room_id*.

        Returns True if at least 2.5 seconds have elapsed since the last
        switch (or if no switch has been recorded yet).

        MVP Placeholder: 2.5 s threshold is a hard-coded constant.
        """
        now = now or datetime.datetime.utcnow()
        last = self._last_switch_time.get(room_id)

        if last is None:
            return True

        elapsed = (now - last).total_seconds()
        return elapsed >= 2.5

    async def process_decision(
        self,
        db: AsyncSession,
        room_id: str,
        camera_id: Optional[int],
        event_type: str,
        reason: str,
    ) -> DirectorDecision:
        """
        Validate and persist an AI director decision.

        Steps:
            1. Resolve the session via *room_id*.
            2. Check the debounce rule via *can_switch*.
            3. Persist the decision to the database.
            4. Update the internal *last_switch_time* clock.

        Returns the newly created DirectorDecision ORM instance.

        MVP Placeholder: No advanced scene-graph or shot-type analysis yet.
        """
        from app.models.schemas import Session

        now = datetime.datetime.utcnow()

        # --- resolve session -------------------------------------------------
        result = await db.execute(select(Session).where(Session.room_id == room_id))
        session: Optional[Session] = result.scalars().first()
        if session is None:
            raise ValueError(f"Session with room_id '{room_id}' not found")

        # --- debounce check --------------------------------------------------
        if not self.can_switch(room_id, now):
            raise RuntimeError(
                f"Switch denied for room '{room_id}': last switch was less than "
                f"2.5 seconds ago (debounce)"
            )

        # --- persist ---------------------------------------------------------
        decision = DirectorDecision(
            session_id=session.id,
            camera_id=camera_id,
            event_type=event_type,
            reason=reason,
            timestamp=now,
        )
        db.add(decision)
        await db.flush()  # get the generated id without committing

        # --- update clock ----------------------------------------------------
        self._last_switch_time[room_id] = now

        return decision