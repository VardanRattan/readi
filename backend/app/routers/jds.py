import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.database import get_session
from app.routers.auth import require_auth
from app.models import JobDescription, JobDescriptionCreate, JobDescriptionOut
from app.services.jd_parser import parse_job_description
from app.services.seed import PRESET_JD_ORDER

router = APIRouter(
    prefix="/api/jds", tags=["job_descriptions"], dependencies=[Depends(require_auth)]
)


@router.get("", response_model=List[JobDescriptionOut])
def list_jds(session: Session = Depends(get_session)):
    # Presets first in canonical seed order, then user-created newest-first
    jds = list(session.exec(select(JobDescription)).all())
    jds.sort(
        key=lambda j: (
            0 if j.is_preset else 1,
            PRESET_JD_ORDER.get(j.id, 999)
            if j.is_preset
            else -(j.created_at.timestamp() if j.created_at else 0.0),
        )
    )
    return jds


@router.get("/{jd_id}", response_model=JobDescriptionOut)
def get_jd(jd_id: str, session: Session = Depends(get_session)):
    jd = session.get(JobDescription, jd_id)
    if not jd:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Job Description not found"
        )
    return jd


@router.post("", response_model=JobDescriptionOut, status_code=status.HTTP_201_CREATED)
def create_jd(jd_in: JobDescriptionCreate, session: Session = Depends(get_session)):
    parsed = parse_job_description(
        raw_text=jd_in.raw_text,
        title=jd_in.title,
        company=jd_in.company or "Target Company",
        level=jd_in.level,
    )

    jd = JobDescription(
        id=str(uuid.uuid4()),
        title=parsed["title"],
        company=parsed["company"],
        level=parsed["level"],
        raw_text=parsed["raw_text"],
        required_skills=parsed["required_skills"],
        preferred_skills=parsed["preferred_skills"],
        soft_skills=parsed["soft_skills"],
        min_experience_months=parsed["min_experience_months"],
        education_requirement=parsed["education_requirement"],
        is_preset=False,
    )
    session.add(jd)
    session.commit()
    session.refresh(jd)
    return jd
