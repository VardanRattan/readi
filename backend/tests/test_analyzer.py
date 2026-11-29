import pytest
from app.models import Profile, JobDescription
from app.services.analyzer import match_skill_evidence, run_analysis
from app.services.seed import PRESET_PROFILES, PRESET_JDS
from app.services.embedding_engine import get_embedding_engine


@pytest.fixture
def aarav_profile():
    return Profile(**PRESET_PROFILES[0])


@pytest.fixture
def meera_profile():
    return Profile(**PRESET_PROFILES[1])


@pytest.fixture
def jd1_backend():
    return JobDescription(**PRESET_JDS[0])


@pytest.fixture
def jd2_fullstack():
    return JobDescription(**PRESET_JDS[1])


@pytest.fixture
def engine():
    return get_embedding_engine()


def test_aarav_vs_jd1_golden(aarav_profile, jd1_backend, engine):
    result = run_analysis(aarav_profile, jd1_backend, engine=engine)

    assert result["jd_compatibility_score"] == 42.2
    assert result["job_readiness_score"] == 44.0
    assert result["decision_verdict"] == "Build Proof First"

    pillars = result["pillar_scores"]
    assert pillars.technical_skills == 66.1
    assert pillars.projects_proof == 30.2
    assert pillars.experience == 0.0
    assert pillars.soft_skills == 30.8
    assert pillars.certifications == 50.0
    assert pillars.education == 85.0

    # Test simulator with step-docker and step-postgresql
    sim_result = run_analysis(
        aarav_profile,
        jd1_backend,
        completed_roadmap_ids=["step-docker", "step-postgresql"],
        engine=engine,
    )
    assert sim_result["jd_compatibility_score"] == 55.4
    assert sim_result["job_readiness_score"] == 51.7
    assert sim_result["decision_verdict"] == "Build Proof First"


@pytest.mark.parametrize(
    ("skill", "technical_skills", "certifications", "education", "source", "snippet"),
    [
        ("FastAPI", ["FastAPI"], [], [], "Technical skills", "FastAPI"),
        (
            "Python",
            [],
            [{"name": "Python Certificate", "issuer": "Python Institute"}],
            [],
            "Certifications",
            "Python Certificate - Python Institute",
        ),
        (
            "Computer Science",
            [],
            [],
            [
                {
                    "degree": "BSc",
                    "field": "Computer Science",
                    "institution": "Local University",
                }
            ],
            "Education",
            "BSc in Computer Science Local University",
        ),
    ],
)
def test_surface_matches_return_actual_profile_source(
    skill, technical_skills, certifications, education, source, snippet
):
    status, _, match, gap = match_skill_evidence(
        skill_key=skill,
        tier="required",
        high_evidence=[],
        surface_tech=technical_skills,
        surface_soft=[],
        certs=certifications,
        education=education,
        engine=None,
    )

    assert status == "weak"
    assert match is not None
    assert match.evidence_source == source
    assert match.evidence_snippet == snippet
    assert gap is None


def test_meera_vs_jd1_golden(meera_profile, jd1_backend, engine):
    result = run_analysis(meera_profile, jd1_backend, engine=engine)

    assert result["jd_compatibility_score"] == 75.5
    assert result["job_readiness_score"] == 87.5
    assert result["decision_verdict"] == "Build Proof First"

    pillars = result["pillar_scores"]
    assert pillars.technical_skills == 81.4
    assert pillars.projects_proof == 81.4
    assert pillars.experience == 100.0
    assert pillars.soft_skills == 92.5
    assert pillars.certifications == 100.0
    assert pillars.education == 85.0

    # Test simulator with step-docker (flips to Ready to Apply!)
    sim_result = run_analysis(
        meera_profile, jd1_backend, completed_roadmap_ids=["step-docker"], engine=engine
    )
    assert sim_result["jd_compatibility_score"] == 87.5
    assert sim_result["job_readiness_score"] == 92.6
    assert sim_result["decision_verdict"] == "Ready to Apply"


def test_aarav_vs_jd2_golden(aarav_profile, jd2_fullstack, engine):
    result = run_analysis(aarav_profile, jd2_fullstack, engine=engine)

    assert result["jd_compatibility_score"] == 49.9
    assert result["job_readiness_score"] == 46.8
    assert result["decision_verdict"] == "Build Proof First"

    pillars = result["pillar_scores"]
    assert pillars.technical_skills == 70.3
    assert pillars.projects_proof == 30.2
    assert pillars.experience == 0.0
    assert pillars.soft_skills == 46.5
    assert pillars.certifications == 50.0
    assert pillars.education == 85.0


def test_meera_vs_jd2_golden(meera_profile, jd2_fullstack, engine):
    result = run_analysis(meera_profile, jd2_fullstack, engine=engine)

    assert result["jd_compatibility_score"] == 72.5
    assert result["job_readiness_score"] == 85.6
    assert result["decision_verdict"] == "Build Proof First"

    pillars = result["pillar_scores"]
    assert pillars.technical_skills == 81.4
    assert pillars.projects_proof == 81.4
    assert pillars.experience == 100.0
    assert pillars.soft_skills == 73.3
    assert pillars.certifications == 100.0
    assert pillars.education == 85.0


def test_partial_semantic_proof_fixture(engine):
    profile = Profile(
        full_name="Alex Test",
        technical_skills=["Kubernetes"],
        projects=[
            {
                "title": "Container orchestration cluster",
                "description": "Container orchestration cluster",
                "tech_stack": ["Kubernetes"],
            }
        ],
        education=[],
    )
    jd = JobDescription(
        title="DevOps Engineer",
        raw_text="Required skills: Docker",
        required_skills=["docker"],
        preferred_skills=[],
        soft_skills=[],
        min_experience_months=0,
    )
    result = run_analysis(profile, jd, engine=engine)
    assert result["decision_verdict"] == "Build Proof First"
    assert result["jd_compatibility_score"] == 47.8
    assert result["job_readiness_score"] == 14.0


def test_priya_vs_data_analyst(engine):
    from app.services.seed import PRESET_PROFILES, PRESET_JDS

    priya = Profile(
        **[p for p in PRESET_PROFILES if p["id"] == "preset-priya-patel"][0]
    )
    jd_data = JobDescription(
        **[j for j in PRESET_JDS if j["id"] == "preset-jd-data-analyst"][0]
    )
    result = run_analysis(priya, jd_data, engine=engine)

    assert result["jd_compatibility_score"] == 90.6
    assert result["job_readiness_score"] == 67.7
    assert len(result["skill_breakdown"].strong) == 6
    assert len(result["skill_breakdown"].weak) == 2
    assert len(result["skill_breakdown"].missing) == 0
