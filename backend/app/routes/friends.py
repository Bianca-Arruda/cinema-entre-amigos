
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.security import require_host_access
from app.models.friend import Friend
from app.schemas.friend import (
    FriendCreate,
    FriendUpdate,
    FriendResponse,
)


router = APIRouter(
    prefix="/friends",
    tags=["Amigos"],
)


@router.post(
    "/",
    response_model=FriendResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_friend(
    data: FriendCreate,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    friend = Friend(
        name=data.name.strip(),
        phone=data.phone.strip(),
    )

    db.add(friend)
    db.commit()
    db.refresh(friend)

    return friend


@router.get(
    "/",
    response_model=list[FriendResponse],
)
def list_friends(
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    return db.query(Friend).order_by(Friend.name).all()


@router.get(
    "/{friend_id}",
    response_model=FriendResponse,
)
def get_friend(
    friend_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    friend = (
        db.query(Friend)
        .filter(Friend.id == friend_id)
        .first()
    )

    if not friend:
        raise HTTPException(
            status_code=404,
            detail="Amigo não encontrado.",
        )

    return friend


@router.put(
    "/{friend_id}",
    response_model=FriendResponse,
)
def update_friend(
    friend_id: int,
    data: FriendUpdate,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    friend = (
        db.query(Friend)
        .filter(Friend.id == friend_id)
        .first()
    )

    if not friend:
        raise HTTPException(
            status_code=404,
            detail="Amigo não encontrado.",
        )

    friend.name = data.name.strip()
    friend.phone = data.phone.strip()

    db.commit()
    db.refresh(friend)

    return friend


@router.delete(
    "/{friend_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_friend(
    friend_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    friend = (
        db.query(Friend)
        .filter(Friend.id == friend_id)
        .first()
    )

    if not friend:
        raise HTTPException(
            status_code=404,
            detail="Amigo não encontrado.",
        )

    db.delete(friend)
    db.commit()

    return None
