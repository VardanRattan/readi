import uuid
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field as PydanticField
from sqlmodel import SQLModel, Field, JSON, Column


def utc_now():
    return datetime.now(timezone.utc)


# --- Sub-models for structured JSON items ---


class ProjectItem(BaseModel):
    title: str
    description: str
    tech_stack: List[str] = []
    url: Optional[str] = ""


class CertItem(BaseModel):
    name: str
    issuer: str
    year: Optional[str] = ""


class EduItem(BaseModel):
    degree: str
    institution: str
    field: str
    graduation_year: Optional[str] = ""
    gpa: Optional[str] = ""


class ExpItem(BaseModel):
    role: str
    company: str
    duration_months: int = 0
    highlights: List[str] = []


class PillarScores(BaseModel):
    technical_skills: float = 0.0
    projects_proof: float = 0.0
    experience: float = 0.0
    soft_skills: float = 0.0
    certifications: float = 0.0
    education: float = 0.0


class SkillMatch(BaseModel):
    skill: str
    tier: str  # "required" | "preferred" | "soft"
    match_type: str  # "exact" | "alias" | "semantic"
    confidence: float
    evidence_source: str
    evidence_snippet: str


class SkillGap(BaseModel):
    skill: str
    tier: str  # "required" | "preferred" | "soft"
    reason: str


class SkillBreakdown(BaseModel):
    strong: List[SkillMatch] = []
    weak: List[SkillMatch] = []
    missing: List[SkillGap] = []


class ResourceItem(BaseModel):
    title: str
    url: str


class RoadmapStep(BaseModel):
    id: str
    skill: str
    current_status: str  # "weak" | "missing"
    priority_tier: (
        int  # 1 (Missing Req), 2 (Weak Req), 3 (Missing Pref/Soft), 4 (Weak Pref/Soft)
    )
    estimated_hours: int
    prerequisites: List[str] = []
    why_it_matters: str
    proof_project: str
    resources: List[ResourceItem] = []


# --- SQLModel Database Tables ---


class Profile(SQLModel, table=True):
    __tablename__ = "profiles"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    full_name: str
    headline: str = ""
    email: Optional[str] = None
    is_preset: bool = False
    technical_skills: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    soft_skills: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    projects: List[Dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    certifications: List[Dict[str, Any]] = Field(
        default_factory=list, sa_column=Column(JSON)
    )
    education: List[Dict[str, Any]] = Field(
        default_factory=list, sa_column=Column(JSON)
    )
    experience: List[Dict[str, Any]] = Field(
        default_factory=list, sa_column=Column(JSON)
    )
    raw_resume_text: Optional[str] = None
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)


class JobDescription(SQLModel, table=True):
    __tablename__ = "job_descriptions"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    title: str
    company: str = "Target Company"
    level: str = "entry"  # "intern" | "entry" | "junior"
    raw_text: str
    required_skills: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    preferred_skills: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    soft_skills: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    min_experience_months: int = 0
    education_requirement: str = ""
    is_preset: bool = False
    created_at: datetime = Field(default_factory=utc_now)


class Analysis(SQLModel, table=True):
    __tablename__ = "analyses"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    profile_id: str = Field(foreign_key="profiles.id", index=True)
    jd_id: str = Field(foreign_key="job_descriptions.id", index=True)
    jd_compatibility_score: float
    job_readiness_score: float
    pillar_scores: Dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    skill_breakdown: Dict[str, Any] = Field(
        default_factory=dict, sa_column=Column(JSON)
    )
    roadmap: List[Dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    completed_roadmap_ids: List[str] = Field(
        default_factory=list, sa_column=Column(JSON)
    )
    simulated_jd_compatibility_score: float
    simulated_job_readiness_score: float
    simulated_pillar_scores: Dict[str, Any] = Field(
        default_factory=dict, sa_column=Column(JSON)
    )
    decision_verdict: (
        str  # "Ready to Apply" | "Build Proof First" | "Close Core Gaps First"
    )
    simulated_decision_verdict: str
    next_best_action: str
    summary_text: str = ""
    coaching_status: str = (
        "disabled"  # "disabled" | "pending" | "enhanced" | "fallback"
    )
    engine_mode: str = "fastembed_cpu"  # "fastembed_cpu" | "tfidf_fallback"
    created_at: datetime = Field(default_factory=utc_now)


class AuthUser(SQLModel, table=True):
    __tablename__ = "auth_users"

    email: str = Field(primary_key=True)
    created_at: int


class AuthOtpChallenge(SQLModel, table=True):
    __tablename__ = "auth_otp_challenges"

    email: str = Field(primary_key=True)
    code_hash: str
    salt: str
    expires_at: int
    last_sent_at: int
    window_started_at: int
    sent_count: int = 1
    attempts: int = 0


class AuthSession(SQLModel, table=True):
    __tablename__ = "auth_sessions"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    user_email: str = Field(index=True)
    token_hash: str = Field(index=True, unique=True)
    expires_at: int


# --- API Request and Response Schemas ---


class ProfileCreate(BaseModel):
    full_name: str
    headline: Optional[str] = ""
    email: Optional[str] = None
    is_preset: bool = False
    technical_skills: List[str] = []
    soft_skills: List[str] = []
    projects: List[ProjectItem] = []
    certifications: List[CertItem] = []
    education: List[EduItem] = []
    experience: List[ExpItem] = []
    raw_resume_text: Optional[str] = None


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    headline: Optional[str] = None
    email: Optional[str] = None
    technical_skills: Optional[List[str]] = None
    soft_skills: Optional[List[str]] = None
    projects: Optional[List[ProjectItem]] = None
    certifications: Optional[List[CertItem]] = None
    education: Optional[List[EduItem]] = None
    experience: Optional[List[ExpItem]] = None
    raw_resume_text: Optional[str] = None


class ProfileOut(BaseModel):
    id: str
    full_name: str
    headline: str
    email: Optional[str]
    is_preset: bool
    technical_skills: List[str]
    soft_skills: List[str]
    projects: List[ProjectItem]
    certifications: List[CertItem]
    education: List[EduItem]
    experience: List[ExpItem]
    raw_resume_text: Optional[str]
    created_at: datetime
    updated_at: datetime


class ProfileDraft(BaseModel):
    full_name: str = ""
    headline: str = ""
    email: Optional[str] = None
    technical_skills: List[str] = []
    soft_skills: List[str] = []
    projects: List[ProjectItem] = []
    certifications: List[CertItem] = []
    education: List[EduItem] = []
    experience: List[ExpItem] = []


class ResumeParseTextIn(BaseModel):
    raw_text: str = PydanticField(..., min_length=30, max_length=30000)


class ResumeParseOut(BaseModel):
    raw_text: str
    extracted_profile: ProfileDraft
    parser_warnings: List[str] = []


class JobDescriptionCreate(BaseModel):
    title: str = PydanticField(..., min_length=2, max_length=120)
    company: Optional[str] = "Target Company"
    level: str = "entry"  # "intern" | "entry" | "junior"
    raw_text: str = PydanticField(..., min_length=50, max_length=15000)


class JobDescriptionOut(BaseModel):
    id: str
    title: str
    company: str
    level: str
    raw_text: str
    required_skills: List[str]
    preferred_skills: List[str]
    soft_skills: List[str]
    min_experience_months: int
    education_requirement: str
    is_preset: bool
    created_at: datetime


class AnalysisCreate(BaseModel):
    profile_id: str
    jd_id: Optional[str] = None
    jd_input: Optional[JobDescriptionCreate] = None


class AnalysisOut(BaseModel):
    id: str
    profile_id: str
    jd_id: str
    profile_name: str
    jd_title: str
    jd_company: str
    jd_compatibility_score: float
    job_readiness_score: float
    simulated_jd_compatibility_score: float
    simulated_job_readiness_score: float
    decision_verdict: str
    simulated_decision_verdict: str
    next_best_action: str
    pillar_scores: PillarScores
    simulated_pillar_scores: PillarScores
    skill_breakdown: SkillBreakdown
    roadmap: List[RoadmapStep]
    completed_roadmap_ids: List[str]
    summary_text: str
    coaching_status: str
    engine_mode: str
    created_at: datetime


class AnalysisSummary(BaseModel):
    id: str
    profile_id: str
    profile_name: str
    jd_id: str
    jd_title: str
    jd_company: str
    jd_level: str
    jd_compatibility_score: float
    job_readiness_score: float
    decision_verdict: str
    missing_count: int
    weak_count: int
    strong_count: int
    top_required_gaps: List[str] = []
    top_required_strengths: List[str] = []
    created_at: datetime


class SimulatorPatch(BaseModel):
    completed_roadmap_ids: List[str]


class SimulatorOut(BaseModel):
    analysis_id: str
    completed_roadmap_ids: List[str]
    simulated_jd_compatibility_score: float
    simulated_job_readiness_score: float
    simulated_pillar_scores: PillarScores
    simulated_decision_verdict: str


class HealthResponse(BaseModel):
    status: str
    engine_mode: str
    embedding_model: str
    ollama_enabled: bool
    ollama_ready: bool
    ollama_model: str
    taxonomy_skills: int


class TaxonomySkill(BaseModel):
    id: str
    name: str
    category: str
    aliases: List[str] = []


class TaxonomyResponse(BaseModel):
    skills: List[TaxonomySkill]
