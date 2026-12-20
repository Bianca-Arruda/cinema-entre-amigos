
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class FriendCreate(BaseModel):
    name: str = Field(
        min_length=2,
        max_length=100
    )

    phone: str = Field(
        min_length=8,
        max_length=20
    )


class FriendUpdate(BaseModel):
    name: str = Field(
        min_length=2,
        max_length=100
    )

    phone: str = Field(
        min_length=8,
        max_length=20
    )


class FriendResponse(BaseModel):
    id: int
    name: str
    phone: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
