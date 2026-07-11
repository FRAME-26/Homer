"""
Core Infrastructure: SQLAlchemy ORM models for the Production Director.

Defines the three core tables:
    - Session: a production session / room
    - Camera: a camera registered in a session
    - DirectorDecision: an AI director decision event
"""

import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.database import Base


class Session(Base):
    """A production session (room)."""

    __tablename__ = "session"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    room_id: Mapped[str] = mapped_column(
        String(64), unique=True, index=True, nullable=False
    )
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime, default=datetime.datetime.utcnow, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    cameras: Mapped[list["Camera"]] = relationship(
        "Camera", back_populates="session", cascade="all, delete-orphan"
    )
    decisions: Mapped[list["DirectorDecision"]] = relationship(
        "DirectorDecision", back_populates="session", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Session(id={self.id}, room_id='{self.room_id}', active={self.is_active})>"


class Camera(Base):
    """A camera registered in a production session."""

    __tablename__ = "camera"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("session.id"), nullable=False
    )
    camera_label: Mapped[str] = mapped_column(String(128), nullable=False)
    stream_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    connected_at: Mapped[datetime.datetime] = mapped_column(
        DateTime, default=datetime.datetime.utcnow, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    session: Mapped["Session"] = relationship("Session", back_populates="cameras")

    def __repr__(self) -> str:
        return (
            f"<Camera(id={self.id}, label='{self.camera_label}', "
            f"active={self.is_active})>"
        )


class DirectorDecision(Base):
    """An AI director's decision event during a production."""

    __tablename__ = "director_decision"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("session.id"), nullable=False
    )
    camera_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("camera.id"), nullable=True)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    timestamp: Mapped[datetime.datetime] = mapped_column(
        DateTime, default=datetime.datetime.utcnow, nullable=False
    )

    # Relationships
    session: Mapped["Session"] = relationship("Session", back_populates="decisions")

    def __repr__(self) -> str:
        return (
            f"<DirectorDecision(id={self.id}, event='{self.event_type}', "
            f"camera_id={self.camera_id})>"
        )