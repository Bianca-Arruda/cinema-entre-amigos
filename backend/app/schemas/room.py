
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict

class RoomCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    room_type: Literal["instant", "scheduled"]
    scheduled_at: datetime | None = None
    friend_ids: list[int] = Field(default_factory=list)


class RoomUpdate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    room_type: Literal["instant", "scheduled"]
    scheduled_at: datetime | None = None
    friend_ids: list[int] = Field(default_factory=list)

class RoomParticipantResponse(BaseModel):
    id: int
    name: str
    phone: str

    model_config = ConfigDict(from_attributes=True)

class RoomResponse(BaseModel):
    id: int
    title: str
    room_code: str
    room_type: str
    status: str
    scheduled_at: datetime | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None
    participants: list[RoomParticipantResponse]

    model_config = ConfigDict(from_attributes=True)

class PublicRoomParticipantResponse(BaseModel):
    id: int
    name: str

    model_config = ConfigDict(from_attributes=True)


class PublicRoomResponse(BaseModel):
    id: int
    title: str
    room_code: str
    room_type: str
    status: str
    scheduled_at: datetime | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None
    participants: list[PublicRoomParticipantResponse]

    model_config = ConfigDict(from_attributes=True)
