from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.database.connection import get_db
from app.core.security import require_host_access
from app.models.friend import Friend
from app.models.room import Room
from app.schemas.room import (
    RoomCreate,
    RoomUpdate,
    RoomResponse,
    PublicRoomResponse,
)


router = APIRouter(
    prefix="/rooms",
    tags=["Salas"],
)


def get_room_or_404(room_id: int, db: Session) -> Room:
    room = (
        db.query(Room)
        .options(selectinload(Room.participants))
        .filter(Room.id == room_id)
        .first()
    )

    if not room:
        raise HTTPException(
            status_code=404,
            detail="Sala não encontrada.",
        )

    return room


def validate_participants(friend_ids: list[int], db: Session):
    unique_ids = list(dict.fromkeys(friend_ids))

    if len(unique_ids) != len(friend_ids):
        raise HTTPException(
            status_code=400,
            detail="A lista contém amigos duplicados.",
        )

    if not unique_ids:
        return []

    friends = (
        db.query(Friend)
        .filter(Friend.id.in_(unique_ids))
        .all()
    )

    if len(friends) != len(unique_ids):
        raise HTTPException(
            status_code=400,
            detail="Um ou mais amigos selecionados não existem.",
        )

    return friends


def validate_schedule(room_type: str, scheduled_at):
    if room_type == "instant" and scheduled_at is not None:
        raise HTTPException(
            status_code=400,
            detail="Uma sala instantânea não deve possuir agendamento.",
        )

    if room_type == "scheduled":
        if scheduled_at is None:
            raise HTTPException(
                status_code=400,
                detail="Informe a data e o horário da sala.",
            )

        if scheduled_at.tzinfo is None:
            raise HTTPException(
                status_code=400,
                detail="A data e o horário precisam incluir o fuso horário.",
            )

        if scheduled_at <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=400,
                detail="O agendamento precisa ser no futuro.",
            )


@router.post(
    "/",
    response_model=RoomResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_room(
    data: RoomCreate,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    validate_schedule(data.room_type, data.scheduled_at)

    participants = validate_participants(data.friend_ids, db)

    room = Room(
        title=data.title.strip(),
        room_type=data.room_type,
        status=(
            "waiting"
            if data.room_type == "instant"
            else "scheduled"
        ),
        scheduled_at=data.scheduled_at,
        participants=participants,
    )

    db.add(room)
    db.commit()
    db.refresh(room)

    return get_room_or_404(room.id, db)


@router.get(
    "/history",
    response_model=list[RoomResponse],
)
def list_history(
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    return (
        db.query(Room)
        .options(selectinload(Room.participants))
        .filter(Room.status == "finished")
        .order_by(Room.finished_at.desc(), Room.id.desc())
        .all()
    )


@router.delete(
    "/history",
    status_code=status.HTTP_200_OK,
)
def clear_history(
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    finished_rooms = (
        db.query(Room)
        .filter(Room.status == "finished")
        .all()
    )

    deleted_count = len(finished_rooms)

    for room in finished_rooms:
        db.delete(room)

    db.commit()

    return {
        "message": "Histórico apagado com sucesso.",
        "deleted_count": deleted_count,
    }


@router.get(
    "/",
    response_model=list[RoomResponse],
)
def list_rooms(
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    return (
        db.query(Room)
        .options(selectinload(Room.participants))
        .order_by(Room.created_at.desc())
        .all()
    )

@router.get(
    "/code/{room_code}",
    response_model=PublicRoomResponse,
)
def get_room_by_code(
    room_code: str,
    db: Session = Depends(get_db),
):
    room = (
        db.query(Room)
        .options(selectinload(Room.participants))
        .filter(Room.room_code == room_code)
        .first()
    )

    if not room:
        raise HTTPException(
            status_code=404,
            detail="Sala não encontrada.",
        )

    return room


@router.post(
    "/{room_id}/start",
    response_model=RoomResponse,
)
def start_room(
    room_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    room = get_room_or_404(room_id, db)

    if room.status == "finished":
        raise HTTPException(
            status_code=400,
            detail="Esta sessão já foi encerrada.",
        )

    if room.status == "active":
        return room

    room.status = "active"
    room.started_at = datetime.now(timezone.utc)
    room.finished_at = None

    db.commit()
    db.refresh(room)

    return get_room_or_404(room.id, db)


@router.post(
    "/{room_id}/finish",
    response_model=RoomResponse,
)
def finish_room(
    room_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    room = get_room_or_404(room_id, db)

    if room.status == "finished":
        return room

    if room.status != "active":
        raise HTTPException(
            status_code=400,
            detail="Só é possível encerrar uma sessão em andamento.",
        )

    room.status = "finished"
    room.finished_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(room)

    return get_room_or_404(room.id, db)


@router.get(
    "/{room_id}",
    response_model=RoomResponse,
)
def get_room(
    room_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    return get_room_or_404(room_id, db)


@router.put(
    "/{room_id}",
    response_model=RoomResponse,
)
def update_room(
    room_id: int,
    data: RoomUpdate,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    room = get_room_or_404(room_id, db)

    if room.status in ("active", "finished"):
        raise HTTPException(
            status_code=400,
            detail="Não é possível editar uma sala em andamento ou encerrada.",
        )

    validate_schedule(data.room_type, data.scheduled_at)

    participants = validate_participants(data.friend_ids, db)

    room.title = data.title.strip()
    room.room_type = data.room_type
    room.scheduled_at = data.scheduled_at
    room.participants = participants

    if data.room_type == "instant":
        room.status = "waiting"
    else:
        room.status = "scheduled"

    db.commit()
    db.refresh(room)

    return get_room_or_404(room.id, db)


@router.delete(
    "/{room_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_room(
    room_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    room = get_room_or_404(room_id, db)

    if room.status == "active":
        raise HTTPException(
            status_code=400,
            detail="Encerre a sessão antes de excluir a sala.",
        )

    db.delete(room)
    db.commit()

    return None