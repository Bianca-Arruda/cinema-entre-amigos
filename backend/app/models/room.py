import secrets

from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    Table,
    func,
)
from sqlalchemy.orm import relationship

from app.database.connection import Base


room_participants = Table(
    "room_participants",
    Base.metadata,
    Column(
        "room_id",
        Integer,
        ForeignKey("rooms.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "friend_id",
        Integer,
        ForeignKey("friends.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)


class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(120), nullable=False)

    room_code = Column(
        String(32),
        unique=True,
        index=True,
        nullable=False,
        default=lambda: secrets.token_urlsafe(12),
    )

    room_type = Column(String(20), nullable=False)

    status = Column(
        String(20),
        nullable=False,
        default="waiting",
    )

    scheduled_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    started_at = Column(DateTime(timezone=True), nullable=True)

    finished_at = Column(DateTime(timezone=True), nullable=True)

    participants = relationship(
        "Friend",
        secondary=room_participants,
        lazy="selectin",
    )