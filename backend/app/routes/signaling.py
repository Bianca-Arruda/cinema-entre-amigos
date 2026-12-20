
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.room import Room
from app.models.session import CinemaSession, SessionParticipant
from app.core.security import validate_host_password


router = APIRouter(tags=["Transmissão"])


class RoomConnections:
    def __init__(self):
        self.hosts: dict[str, WebSocket] = {}
        self.viewers: dict[str, dict[str, WebSocket]] = {}
        self.chats: dict[str, list[dict]] = {}

    async def register_host(
        self,
        room_code: str,
        websocket: WebSocket,
    ):
        if room_code in self.hosts:
            return False

        self.hosts[room_code] = websocket
        self.viewers.setdefault(room_code, {})
        self.chats.setdefault(room_code, [])

        return True

    async def register_viewer(
        self,
        room_code: str,
        viewer_id: str,
        websocket: WebSocket,
    ):
        self.viewers.setdefault(room_code, {})
        self.viewers[room_code][viewer_id] = websocket
        self.chats.setdefault(room_code, [])

    async def send_to_host(self, room_code: str, message: dict):
        host = self.hosts.get(room_code)

        if host:
            await host.send_json(message)

    async def send_to_viewer(
        self,
        room_code: str,
        viewer_id: str,
        message: dict,
    ):
        viewer = self.viewers.get(room_code, {}).get(viewer_id)

        if viewer:
            await viewer.send_json(message)

    async def send_chat_history(
        self,
        websocket: WebSocket,
        room_code: str,
    ):
        await websocket.send_json({
            "type": "chat-history",
            "messages": self.chats.get(room_code, []),
        })

    async def broadcast_chat(
        self,
        room_code: str,
        sender_role: str,
        content: str,
    ):
        message = {
            "id": f"{datetime.now(timezone.utc).timestamp()}",
            "type": "chat-message",
            "sender": sender_role,
            "sender_name": (
                "Anfitrião"
                if sender_role == "host"
                else "Participante"
            ),
            "content": content,
            "sent_at": datetime.now(timezone.utc).isoformat(),
        }

        history = self.chats.setdefault(room_code, [])
        history.append(message)

        if len(history) > 100:
            del history[:-100]

        host = self.hosts.get(room_code)

        if host:
            try:
                await host.send_json(message)
            except Exception:
                pass

        viewers = self.viewers.get(room_code, {})

        for websocket in list(viewers.values()):
            try:
                await websocket.send_json(message)
            except Exception:
                pass

    async def notify_viewers(self, room_code: str, message: dict):
        viewers = self.viewers.get(room_code, {})

        for websocket in list(viewers.values()):
            try:
                await websocket.send_json(message)
            except Exception:
                pass

    async def remove_host(self, room_code: str):
        self.hosts.pop(room_code, None)

        await self.notify_viewers(
            room_code,
            {"type": "host-left"},
        )

        self.chats.pop(room_code, None)

    async def remove_viewer(
        self,
        room_code: str,
        viewer_id: str,
    ):
        viewers = self.viewers.get(room_code, {})
        viewers.pop(viewer_id, None)

        if room_code in self.hosts:
            try:
                await self.send_to_host(
                    room_code,
                    {
                        "type": "viewer-left",
                        "viewer_id": viewer_id,
                    },
                )
            except Exception:
                pass

        if not viewers and room_code not in self.hosts:
            self.viewers.pop(room_code, None)
            self.chats.pop(room_code, None)


connections = RoomConnections()


def start_room_session(room_code: str):
    db: Session = SessionLocal()

    try:
        room = (
            db.query(Room)
            .filter(Room.room_code == room_code)
            .first()
        )

        if not room:
            return

        existing_session = (
            db.query(CinemaSession)
            .filter(
                CinemaSession.room_id == room.id,
                CinemaSession.status == "active",
            )
            .first()
        )

        if existing_session:
            return

        session = CinemaSession(
            room_id=room.id,
            room_title=room.title,
            room_code=room.room_code,
            room_type=room.room_type,
            status="active",
            started_at=datetime.now(timezone.utc),
        )

        room.status = "active"

        db.add(session)
        db.flush()

        for friend in room.participants:
            participant = SessionParticipant(
                session_id=session.id,
                friend_name=friend.name,
            )

            db.add(participant)

        db.commit()

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


def finish_room_session(room_code: str):
    db: Session = SessionLocal()

    try:
        room = (
            db.query(Room)
            .filter(Room.room_code == room_code)
            .first()
        )

        if not room:
            return

        session = (
            db.query(CinemaSession)
            .filter(
                CinemaSession.room_id == room.id,
                CinemaSession.status == "active",
            )
            .order_by(CinemaSession.started_at.desc())
            .first()
        )

        if session:
            session.status = "finished"
            session.finished_at = datetime.now(timezone.utc)

        room.status = "finished"

        db.commit()

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@router.websocket("/ws/rooms/{room_code}")
async def room_signaling(
    websocket: WebSocket,
    room_code: str,
):
    await websocket.accept()

    db: Session = SessionLocal()

    try:
        room = (
            db.query(Room)
            .filter(Room.room_code == room_code)
            .first()
        )
        room_exists = room is not None
    finally:
        db.close()

    if not room_exists:
        await websocket.send_json({
            "type": "error",
            "message": "Sala não encontrada.",
        })
        await websocket.close(code=1008)
        return

    role = None
    viewer_id = None
    host_registered = False

    try:
        initial_message = await websocket.receive_json()
        role = initial_message.get("role")

        if role == "host":
            try:
                validate_host_password(
                    initial_message.get("host_password")
                )
            except HTTPException:
                await websocket.send_json({
                    "type": "error",
                    "message": "Senha de anfitrião inválida.",
                })
                await websocket.close(code=1008)
                return

            registered = await connections.register_host(
                room_code,
                websocket,
            )

            if not registered:
                await websocket.send_json({
                    "type": "error",
                    "message": "Esta sala já possui um anfitrião conectado.",
                })
                await websocket.close(code=1008)
                return

            host_registered = True

            start_room_session(room_code)

            await connections.send_chat_history(
                websocket,
                room_code,
            )

            await websocket.send_json({
                "type": "host-ready",
            })

            for current_viewer_id in list(
                connections.viewers.get(room_code, {}).keys()
            ):
                await websocket.send_json({
                    "type": "viewer-joined",
                    "viewer_id": current_viewer_id,
                })

        elif role == "viewer":
            viewer_id = initial_message.get("viewer_id")

            if not viewer_id:
                await websocket.send_json({
                    "type": "error",
                    "message": "Identificação do espectador inválida.",
                })
                await websocket.close(code=1008)
                return

            await connections.register_viewer(
                room_code,
                viewer_id,
                websocket,
            )

            await connections.send_chat_history(
                websocket,
                room_code,
            )

            await websocket.send_json({
                "type": "viewer-ready",
                "viewer_id": viewer_id,
                "host_connected": room_code in connections.hosts,
            })

            await connections.send_to_host(
                room_code,
                {
                    "type": "viewer-joined",
                    "viewer_id": viewer_id,
                },
            )

        else:
            await websocket.send_json({
                "type": "error",
                "message": "Tipo de conexão inválido.",
            })
            await websocket.close(code=1008)
            return

        while True:
            message = await websocket.receive_json()
            message_type = message.get("type")

            if message_type == "chat-message":
                content = message.get("content")

                if not isinstance(content, str):
                    continue

                content = content.strip()

                if not content or len(content) > 1000:
                    continue

                await connections.broadcast_chat(
                    room_code,
                    role,
                    content,
                )

                continue

            if role == "host":
                target_id = message.get("target_id")

                if not target_id:
                    continue

                await connections.send_to_viewer(
                    room_code,
                    target_id,
                    {
                        **message,
                        "sender": "host",
                    },
                )

            elif role == "viewer":
                if message_type not in (
                    "answer",
                    "ice-candidate",
                ):
                    continue

                await connections.send_to_host(
                    room_code,
                    {
                        **message,
                        "viewer_id": viewer_id,
                        "sender": "viewer",
                    },
                )

    except WebSocketDisconnect:
        pass

    except Exception:
        pass

    finally:
        if host_registered:
            await connections.remove_host(room_code)

            try:
                finish_room_session(room_code)
            except Exception:
                pass

        elif role == "viewer" and viewer_id:
            await connections.remove_viewer(
                room_code,
                viewer_id,
            )
