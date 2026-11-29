from fastapi import APIRouter
from app.models import HealthResponse, TaxonomyResponse, TaxonomySkill
from app.config import settings
from app.services.embedding_engine import get_embedding_engine
from app.services.resume_parser import TAXONOMY

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def get_health():
    engine = get_embedding_engine()
    ollama_ready = False
    if settings.ENABLE_OLLAMA_COACH:
        try:
            import httpx

            r = httpx.get(
                f"{settings.OLLAMA_BASE_URL}/api/tags", timeout=1.0, trust_env=False
            )
            ollama_ready = r.status_code == 200
        except Exception:
            ollama_ready = False

    return HealthResponse(
        status="ok",
        engine_mode=engine.engine_mode,
        embedding_model=settings.EMBEDDING_MODEL,
        ollama_enabled=settings.ENABLE_OLLAMA_COACH,
        ollama_ready=ollama_ready,
        ollama_model=settings.OLLAMA_MODEL,
        taxonomy_skills=len(TAXONOMY.get("skills", [])),
    )


@router.get("/taxonomy/skills", response_model=TaxonomyResponse)
def get_taxonomy_skills():
    skills = [
        TaxonomySkill(
            id=s["id"],
            name=s["name"],
            category=s.get("category", "technical"),
            aliases=s.get("aliases", []),
        )
        for s in TAXONOMY.get("skills", [])
    ]
    return TaxonomyResponse(skills=skills)
