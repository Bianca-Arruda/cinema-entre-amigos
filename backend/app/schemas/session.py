
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SessionParticipantResponse(BaseModel):
    id: int
    friend_name: str

    model_config = ConfigDict(from_attributes=True)


class SessionResponse(BaseModel):
    id: int
    room_id: int | None
    room_title: str
    room_code: str
    room_type: str
    status: str
    started_at: datetime
    finished_at: datetime | None
    participants: list[SessionParticipantResponse]

    model_config = ConfigDict(from_attributes=True)
