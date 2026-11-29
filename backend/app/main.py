from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session
from app.config import settings
from app.database import init_db, engine
from app.services.seed import seed_database
from app.services.embedding_engine import get_embedding_engine
from app.routers import auth, health, profiles, resume, jds, analyses


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize tables, seed presets, warm local embedding model
    init_db()
    with Session(engine) as session:
        seed_database(session, reset_presets=False)
    # Warm FastEmbed ONNX model into memory
    get_embedding_engine()
    yield
    # Shutdown


app = FastAPI(
    title="Readi API",
    description="Deterministic Employability and Skill-Gap Analyzer API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS setup for frontend development and team network presentations
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(health.router)
app.include_router(profiles.router)
app.include_router(resume.router)
app.include_router(jds.router)
app.include_router(analyses.router)
