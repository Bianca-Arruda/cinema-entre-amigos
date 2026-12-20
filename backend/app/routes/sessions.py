from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session, selectinload

from app.database.connection import get_db
from app.core.security import require_host_access
from app.models.session import CinemaSession
from app.schemas.session import SessionResponse


router = APIRouter(
    prefix="/sessions",
    tags=["Histórico de sessões"],
)


@router.get("/", response_model=list[SessionResponse])
def list_sessions(
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    return (
        db.query(CinemaSession)
        .options(selectinload(CinemaSession.participants))
        .order_by(CinemaSession.started_at.desc())
        .all()
    )


@router.get("/{session_id}", response_model=SessionResponse)
def get_session(
    session_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    session = (
        db.query(CinemaSession)
        .options(selectinload(CinemaSession.participants))
        .filter(CinemaSession.id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Sessão não encontrada.",
        )

    return session


@router.delete("/{session_id}", status_code=204)
def delete_session(
    session_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    session = (
        db.query(CinemaSession)
        .filter(CinemaSession.id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Sessão não encontrada.",
        )

    if session.status == "active":
        raise HTTPException(
            status_code=400,
            detail="Não é possível excluir uma sessão em andamento.",
        )

    db.delete(session)
    db.commit()

    return Response(status_code=204)


@router.delete("/", status_code=204)
def clear_history(
    db: Session = Depends(get_db),
    _: None = Depends(require_host_access),
):
    sessions = (
        db.query(CinemaSession)
        .filter(CinemaSession.status != "active")
        .all()
    )

    for session in sessions:
        db.delete(session)

    db.commit()

    return Response(status_code=204)