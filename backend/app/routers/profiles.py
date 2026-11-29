import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.database import get_session
from app.routers.auth import require_auth
from app.models import Profile, ProfileCreate, ProfileUpdate, ProfileOut, utc_now
from app.services.seed import seed_database, PRESET_PROFILE_ORDER

router = APIRouter(
    prefix="/api/profiles", tags=["profiles"], dependencies=[Depends(require_auth)]
)


@router.get("", response_model=List[ProfileOut])
def list_profiles(session: Session = Depends(get_session)):
    # Presets first in canonical seed order, then user-created newest-first
    profiles = list(session.exec(select(Profile)).all())
    profiles.sort(
        key=lambda p: (
            0 if p.is_preset else 1,
            PRESET_PROFILE_ORDER.get(p.id, 999)
            if p.is_preset
            else -(p.created_at.timestamp() if p.created_at else 0.0),
        )
    )
    return profiles


@router.get("/{profile_id}", response_model=ProfileOut)
def get_profile(profile_id: str, session: Session = Depends(get_session)):
    profile = session.get(Profile, profile_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found"
        )
    return profile


@router.post("", response_model=ProfileOut, status_code=status.HTTP_201_CREATED)
def create_profile(profile_in: ProfileCreate, session: Session = Depends(get_session)):
    profile = Profile(
        id=str(uuid.uuid4()),
        full_name=profile_in.full_name,
        headline=profile_in.headline or "",
        email=profile_in.email,
        is_preset=False,
        technical_skills=profile_in.technical_skills,
        soft_skills=profile_in.soft_skills,
        projects=[p.model_dump() for p in profile_in.projects],
        certifications=[c.model_dump() for c in profile_in.certifications],
        education=[e.model_dump() for e in profile_in.education],
        experience=[exp.model_dump() for exp in profile_in.experience],
        raw_resume_text=profile_in.raw_resume_text,
    )
    session.add(profile)
    session.commit()
    session.refresh(profile)
    return profile


@router.post(
    "/{profile_id}/clone",
    response_model=ProfileOut,
    status_code=status.HTTP_201_CREATED,
)
def clone_profile(profile_id: str, session: Session = Depends(get_session)):
    source = session.get(Profile, profile_id)
    if not source:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found"
        )

    clone_name = f"{source.full_name} (Copy)"
    new_profile = Profile(
        id=str(uuid.uuid4()),
        full_name=clone_name,
        headline=source.headline,
        email=source.email,
        is_preset=False,
        technical_skills=list(source.technical_skills or []),
        soft_skills=list(source.soft_skills or []),
        projects=list(source.projects or []),
        certifications=list(source.certifications or []),
        education=list(source.education or []),
        experience=list(source.experience or []),
        raw_resume_text=source.raw_resume_text,
    )
    session.add(new_profile)
    session.commit()
    session.refresh(new_profile)
    return new_profile


@router.post("/reset-presets", status_code=status.HTTP_200_OK)
def reset_presets(session: Session = Depends(get_session)):
    seed_database(session, reset_presets=True)
    return {
        "status": "ok",
        "message": "Preset profiles and job descriptions restored to baseline.",
    }


@router.put("/{profile_id}", response_model=ProfileOut)
def update_profile(
    profile_id: str,
    profile_update: ProfileUpdate,
    session: Session = Depends(get_session),
):
    profile = session.get(Profile, profile_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found"
        )
    if profile.is_preset:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Preset profiles cannot be edited in place. Clone the preset to edit.",
        )

    update_data = profile_update.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        if (
            field in ["projects", "certifications", "education", "experience"]
            and val is not None
        ):
            # Convert list of pydantic models to dicts
            setattr(
                profile,
                field,
                [item if isinstance(item, dict) else item.model_dump() for item in val],
            )
        elif val is not None:
            setattr(profile, field, val)

    profile.updated_at = utc_now()
    session.add(profile)
    session.commit()
    session.refresh(profile)
    return profile


@router.delete("/{profile_id}", status_code=status.HTTP_200_OK)
def delete_profile(profile_id: str, session: Session = Depends(get_session)):
    profile = session.get(Profile, profile_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found"
        )
    if profile.is_preset:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Preset profiles cannot be deleted.",
        )

    session.delete(profile)
    session.commit()
    return {"deleted": True}
