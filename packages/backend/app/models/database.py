"""
Core Infrastructure: SQLite database configuration with SQLAlchemy async engine.

Uses aiosqlite for asynchronous database access. The database file is stored
at ./data/production.db and the data directory is created automatically.
"""

import os
from pathlib import Path
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

# ---------------------------------------------------------------------------
# Database file path
# ---------------------------------------------------------------------------
DB_DIR = Path(__file__).resolve().parent.parent.parent / "data"
DB_PATH = DB_DIR / "production.db"

# Ensure the data directory exists
DB_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Async engine & session factory
# ---------------------------------------------------------------------------
DATABASE_URL = f"sqlite+aiosqlite:///{DB_PATH.as_posix()}"

engine = create_async_engine(
    DATABASE_URL,
    echo=False,  # set to True for SQL debugging
    future=True,
)

async_session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


# ---------------------------------------------------------------------------
# Declarative base
# ---------------------------------------------------------------------------
class Base(DeclarativeBase):
    """Base class for all ORM models."""
    pass


# ---------------------------------------------------------------------------
# Dependency
# ---------------------------------------------------------------------------
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Async context manager that yields a database session.

    Usage:
        async with get_db() as session:
            ...
    """
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db() -> None:
    """
    Create all tables defined in the ORM models.

    Called once at application startup.
    """
    from app.models.schemas import (  # noqa: F401 – ensure models are registered
        Camera,
        DirectorDecision,
        Session,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)