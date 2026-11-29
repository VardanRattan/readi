import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.database import get_session
from app.routers.auth import require_auth
from app.models import (
    Analysis,
    Profile,
    JobDescription,
    AnalysisCreate,
    AnalysisOut,
    AnalysisSummary,
    SimulatorPatch,
    SimulatorOut,
    PillarScores,
    SkillBreakdown,
    RoadmapStep,
    ResourceItem,
)
from app.services.analyzer import run_analysis
from app.services.embedding_engine import get_embedding_engine
from app.services.jd_parser import parse_job_description

router = APIRouter(
    prefix="/api/analyses",
    tags=["analyses"],
    dependencies=[Depends(require_auth)],
)


def build_analysis_out(
    analysis: Analysis, profile: Profile, jd: JobDescription
) -> AnalysisOut:
    raw_roadmap = analysis.roadmap or []
    formatted_roadmap = [
        RoadmapStep(
            id=s["id"],
            skill=s["skill"],
            current_status=s["current_status"],
            priority_tier=s["priority_tier"],
            estimated_hours=s["estimated_hours"],
            prerequisites=s.get("prerequisites", []),
            why_it_matters=s.get("why_it_matters", ""),
            proof_project=s.get("proof_project", ""),
            resources=[ResourceItem(**r) for r in s.get("resources", [])],
        )
        for s in raw_roadmap
    ]

    p_scores = PillarScores(**(analysis.pillar_scores or {}))
    sim_p_scores = PillarScores(**(analysis.simulated_pillar_scores or {}))
    breakdown = SkillBreakdown(**(analysis.skill_breakdown or {}))

    return AnalysisOut(
        id=analysis.id,
        profile_id=analysis.profile_id,
        jd_id=analysis.jd_id,
        profile_name=profile.full_name if profile else "Unknown Profile",
        jd_title=jd.title if jd else "Target Role",
        jd_company=jd.company if jd else "Target Company",
        jd_compatibility_score=analysis.jd_compatibility_score,
        job_readiness_score=analysis.job_readiness_score,
        simulated_jd_compatibility_score=analysis.simulated_jd_compatibility_score,
        simulated_job_readiness_score=analysis.simulated_job_readiness_score,
        decision_verdict=analysis.decision_verdict,
        simulated_decision_verdict=analysis.simulated_decision_verdict,
        next_best_action=analysis.next_best_action,
        pillar_scores=p_scores,
        simulated_pillar_scores=sim_p_scores,
        skill_breakdown=breakdown,
        roadmap=formatted_roadmap,
        completed_roadmap_ids=analysis.completed_roadmap_ids or [],
        summary_text=analysis.summary_text or "",
        coaching_status=analysis.coaching_status or "disabled",
        engine_mode=analysis.engine_mode or "fastembed_cpu",
        created_at=analysis.created_at,
    )


@router.post("", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
def create_analysis(data: AnalysisCreate, session: Session = Depends(get_session)):
    # Mutual exclusivity check
    if data.jd_id and data.jd_input:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must provide either jd_id or jd_input, not both.",
        )
    if not data.jd_id and not data.jd_input:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must provide either jd_id or jd_input.",
        )

    # Validate Profile
    profile = session.get(Profile, data.profile_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found"
        )

    # Handle JD
    if data.jd_input:
        parsed_jd = parse_job_description(
            raw_text=data.jd_input.raw_text,
            title=data.jd_input.title,
            company=data.jd_input.company or "Target Company",
            level=data.jd_input.level,
        )
        jd = JobDescription(
            id=str(uuid.uuid4()),
            title=parsed_jd["title"],
            company=parsed_jd["company"],
            level=parsed_jd["level"],
            raw_text=parsed_jd["raw_text"],
            required_skills=parsed_jd["required_skills"],
            preferred_skills=parsed_jd["preferred_skills"],
            soft_skills=parsed_jd["soft_skills"],
            min_experience_months=parsed_jd["min_experience_months"],
            education_requirement=parsed_jd["education_requirement"],
            is_preset=False,
        )
        session.add(jd)
        session.commit()
        session.refresh(jd)
    else:
        jd = session.get(JobDescription, data.jd_id)
        if not jd:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job Description not found",
            )

    # Run deterministic analysis
    engine = get_embedding_engine()
    results = run_analysis(profile, jd, completed_roadmap_ids=[], engine=engine)

    # Convert complex objects to JSON dicts for persistence
    p_scores_dict = results["pillar_scores"].model_dump()
    breakdown_dict = results["skill_breakdown"].model_dump()
    roadmap_list = [s.model_dump() for s in results["roadmap"]]

    analysis = Analysis(
        id=str(uuid.uuid4()),
        profile_id=profile.id,
        jd_id=jd.id,
        jd_compatibility_score=results["jd_compatibility_score"],
        job_readiness_score=results["job_readiness_score"],
        pillar_scores=p_scores_dict,
        skill_breakdown=breakdown_dict,
        roadmap=roadmap_list,
        completed_roadmap_ids=[],
        simulated_jd_compatibility_score=results["jd_compatibility_score"],
        simulated_job_readiness_score=results["job_readiness_score"],
        simulated_pillar_scores=p_scores_dict,
        decision_verdict=results["decision_verdict"],
        simulated_decision_verdict=results["decision_verdict"],
        next_best_action=results["next_best_action"],
        summary_text=results["summary_text"],
        coaching_status="disabled",
        engine_mode=engine.engine_mode,
    )

    session.add(analysis)
    session.commit()
    session.refresh(analysis)

    return build_analysis_out(analysis, profile, jd)


@router.get("", response_model=List[AnalysisSummary])
def list_analyses(
    profile_id: Optional[str] = None, session: Session = Depends(get_session)
):
    query = select(Analysis).order_by(Analysis.created_at.desc())
    if profile_id:
        query = query.where(Analysis.profile_id == profile_id)
    analyses = session.exec(query).all()

    summaries = []
    for a in analyses:
        profile = session.get(Profile, a.profile_id)
        jd = session.get(JobDescription, a.jd_id)
        breakdown = a.skill_breakdown or {}
        missing_count = len(breakdown.get("missing", []))
        weak_count = len(breakdown.get("weak", []))
        strong_count = len(breakdown.get("strong", []))
        required_gaps = [
            f"{item['skill']} ({label})"
            for label, category in (("missing", "missing"), ("limited", "weak"))
            for item in breakdown.get(category, [])
            if item.get("tier") == "required"
        ][:3]
        required_strengths = list(
            dict.fromkeys(
                item["skill"]
                for item in breakdown.get("strong", [])
                if item.get("tier") == "required"
            )
        )[:3]

        summaries.append(
            AnalysisSummary(
                id=a.id,
                profile_id=a.profile_id,
                profile_name=profile.full_name if profile else "Unknown Profile",
                jd_id=a.jd_id,
                jd_title=jd.title if jd else "Target Role",
                jd_company=jd.company if jd else "Target Company",
                jd_level=jd.level if jd else "entry",
                jd_compatibility_score=a.jd_compatibility_score,
                job_readiness_score=a.job_readiness_score,
                decision_verdict=a.decision_verdict,
                missing_count=missing_count,
                weak_count=weak_count,
                strong_count=strong_count,
                top_required_gaps=required_gaps,
                top_required_strengths=required_strengths,
                created_at=a.created_at,
            )
        )

    return summaries


@router.get("/{analysis_id}", response_model=AnalysisOut)
def get_analysis(analysis_id: str, session: Session = Depends(get_session)):
    analysis = session.get(Analysis, analysis_id)
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found"
        )

    profile = session.get(Profile, analysis.profile_id)
    jd = session.get(JobDescription, analysis.jd_id)

    return build_analysis_out(analysis, profile, jd)


@router.patch("/{analysis_id}/simulator", response_model=SimulatorOut)
def patch_simulator(
    analysis_id: str,
    patch_data: SimulatorPatch,
    session: Session = Depends(get_session),
):
    analysis = session.get(Analysis, analysis_id)
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found"
        )

    profile = session.get(Profile, analysis.profile_id)
    jd = session.get(JobDescription, analysis.jd_id)
    if not profile or not jd:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated profile or job description missing",
        )

    # Validate that every step ID in completed_roadmap_ids exists in the roadmap
    valid_step_ids = {s["id"] for s in (analysis.roadmap or [])}
    for sid in patch_data.completed_roadmap_ids:
        if sid not in valid_step_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid roadmap step ID: '{sid}'",
            )

    engine = get_embedding_engine()
    results = run_analysis(
        profile,
        jd,
        completed_roadmap_ids=patch_data.completed_roadmap_ids,
        engine=engine,
    )

    # Persist simulation checkpoint on Analysis record
    analysis.completed_roadmap_ids = patch_data.completed_roadmap_ids
    analysis.simulated_jd_compatibility_score = results["jd_compatibility_score"]
    analysis.simulated_job_readiness_score = results["job_readiness_score"]
    analysis.simulated_pillar_scores = results["pillar_scores"].model_dump()
    analysis.simulated_decision_verdict = results["decision_verdict"]

    session.add(analysis)
    session.commit()
    session.refresh(analysis)

    return SimulatorOut(
        analysis_id=analysis.id,
        completed_roadmap_ids=analysis.completed_roadmap_ids,
        simulated_jd_compatibility_score=analysis.simulated_jd_compatibility_score,
        simulated_job_readiness_score=analysis.simulated_job_readiness_score,
        simulated_pillar_scores=PillarScores(**analysis.simulated_pillar_scores),
        simulated_decision_verdict=analysis.simulated_decision_verdict,
    )


@router.post("/{analysis_id}/coach", response_model=AnalysisOut)
async def coach_analysis(analysis_id: str, session: Session = Depends(get_session)):
    analysis = session.get(Analysis, analysis_id)
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found"
        )

    profile = session.get(Profile, analysis.profile_id)
    jd = session.get(JobDescription, analysis.jd_id)

    from app.services.ollama_client import polish_analysis_with_ollama

    project_titles = (
        [
            (p.get("title", "") if isinstance(p, dict) else getattr(p, "title", ""))
            for p in (profile.projects or [])
        ]
        if profile
        else []
    )

    polished = await polish_analysis_with_ollama(
        profile_name=profile.full_name if profile else "Candidate",
        project_titles=project_titles,
        jd_title=jd.title if jd else "Target Role",
        jd_company=jd.company if jd else "Target Company",
        summary_text=analysis.summary_text or "",
        roadmap_steps=analysis.roadmap or [],
    )

    analysis.coaching_status = polished["coaching_status"]
    analysis.summary_text = polished["summary_text"]
    analysis.roadmap = polished["roadmap"]
    session.add(analysis)
    session.commit()
    session.refresh(analysis)

    return build_analysis_out(analysis, profile, jd)
