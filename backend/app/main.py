from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.connection import Base, engine
from app.database.migrations import migrate_room_history

from app.models.friend import Friend
from app.models.room import Room

from app.routes.friends import router as friends_router
from app.routes.rooms import router as rooms_router

from app.models.session import CinemaSession, SessionParticipant
from app.routes.sessions import router as sessions_router
from app.routes.signaling import router as signaling_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    migrate_room_history()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="API do sistema Cinema entre Amigos.",
    version="1.0.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(friends_router, prefix="/api")
app.include_router(rooms_router, prefix="/api")
app.include_router(sessions_router, prefix="/api")
app.include_router(signaling_router)


@app.get("/")
def home():
    return {
        "message": "Cinema entre Amigos API",
        "status": "online",
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
    }