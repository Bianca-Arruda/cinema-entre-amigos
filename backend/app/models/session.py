
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    func,
)
from sqlalchemy.orm import relationship

from app.database.connection import Base


class CinemaSession(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)

    room_id = Column(
        Integer,
        ForeignKey("rooms.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    room_title = Column(String(120), nullable=False)
    room_code = Column(String(32), nullable=False)
    room_type = Column(String(20), nullable=False)

    status = Column(
        String(20),
        nullable=False,
        default="active",
    )

    started_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    finished_at = Column(
        DateTime(timezone=True),
        nullable=True,
    )

    participants = relationship(
        "SessionParticipant",
        back_populates="session",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class SessionParticipant(Base):
    __tablename__ = "session_participants"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(
        Integer,
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    friend_name = Column(String(120), nullable=False)

    session = relationship(
        "CinemaSession",
        back_populates="participants",
    )
