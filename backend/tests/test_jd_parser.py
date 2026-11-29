import pytest
from app.services.jd_parser import parse_job_description, extract_experience_months

SAMPLE_JD = """
Backend Software Engineer Intern
NovaPay

Required Qualifications:
- Proficiency with Python and FastAPI
- Familiarity with PostgreSQL databases
- Docker containerization and Git version control

Preferred Skills:
- Redis caching
- Automated testing with Pytest

Other Requirements:
- Strong communication and problem solving skills
- Minimum 2 months relevant experience
- Degree in Computer Science or related
"""


def test_parse_jd():
    parsed = parse_job_description(
        SAMPLE_JD, title="Backend Intern", company="NovaPay", level="intern"
    )
    assert parsed["title"] == "Backend Intern"
    assert parsed["company"] == "NovaPay"
    assert "python" in parsed["required_skills"]
    assert "fastapi" in parsed["required_skills"]
    assert "docker" in parsed["required_skills"]
    assert "redis" in parsed["preferred_skills"]
    assert "communication" in parsed["soft_skills"]
    assert parsed["min_experience_months"] == 2


def test_extract_experience():
    assert extract_experience_months("Requires 6 months internship experience") == 6
    assert extract_experience_months("Requires 2 years experience") == 24
    assert extract_experience_months("No prior experience required") == 0


def test_parse_jd_intro_prose_and_dot_js_boundary():
    jd = """We are hiring a Python and PostgreSQL Engineer.

Preferred:
- Docker, Next.js, Node.js

Requirements:
- Strong communication skills
- 2 months experience
"""
    parsed = parse_job_description(jd, title="Backend Engineer")
    assert parsed["required_skills"] == ["python", "postgresql"]
    assert parsed["preferred_skills"] == ["docker", "nextjs", "nodejs"]
    assert "javascript" not in parsed["required_skills"]
    assert "javascript" not in parsed["preferred_skills"]
    assert "communication" in parsed["soft_skills"]
