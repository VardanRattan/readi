import pytest
from app.services.resume_parser import parse_resume_text, parse_resume_file

SAMPLE_RESUME = """
Aarav Sharma
Final-Year CS Student
aarav@example.com

Technical Skills
Python, FastAPI, Docker, PostgreSQL, Git, React, TypeScript, Linux

Work Experience
Software Engineering Intern at Acme Corp
- Built REST API endpoints with Python and FastAPI
- Maintained PostgreSQL database tables

Projects
Expense Tracker
- Developed personal finance tracking app using Python and FastAPI
- Implemented user authentication and expense categorization

Education
B.Tech in Computer Science
State University, 2025

Certifications
AWS Certified Cloud Practitioner
"""


def test_parse_resume_text():
    draft, warnings = parse_resume_text(SAMPLE_RESUME)
    assert draft.full_name == "Aarav Sharma"
    assert "Python" in draft.technical_skills
    assert "FastAPI" in draft.technical_skills
    assert len(draft.projects) >= 1
    assert len(draft.experience) >= 1
    assert len(draft.education) >= 1
    assert len(draft.certifications) >= 1


def test_parse_empty_resume():
    draft, warnings = parse_resume_text("")
    assert len(warnings) > 0
    assert draft.full_name == ""


def test_parse_txt_file():
    txt_bytes = SAMPLE_RESUME.encode("utf-8")
    draft, raw, warnings = parse_resume_file(txt_bytes, "resume.txt")
    assert draft.full_name == "Aarav Sharma"
    assert "Python" in draft.technical_skills


def test_parse_invalid_file_extension():
    draft, raw, warnings = parse_resume_file(b"data", "resume.png")
    assert any("Unsupported file format" in w for w in warnings)


def test_parse_wrapped_experience_and_metadata():
    text = """Priya Patel
Data Science & Machine Learning Student
Email: priya.patel@example.edu | GitHub: github.com/priya-patel

Experience
Fintech Labs - Data Engineering Intern (3 months)
Built Python and SQL analytics pipelines with high reliability and
collaborated across product engineering teams.

Education
Tech Institute of Science | B.S. in Data Science & Artificial Intelligence (2021 - 2025)
GPA: 3.9 / 4.0

Projects
Customer Churn Predictor (Pandas, Scikit-Learn, SQL):
Developed predictive classification pipeline using Python and Pandas.
"""
    draft, warnings = parse_resume_text(text)
    assert draft.email == "priya.patel@example.edu"
    assert len(draft.experience) == 1
    assert draft.experience[0].role == "Data Engineering Intern"
    assert draft.experience[0].company == "Fintech Labs"
    assert draft.experience[0].duration_months == 3
    assert "Data Science" in draft.education[0].field
    assert draft.education[0].graduation_year == "2025"
    assert draft.education[0].gpa == "3.9"


def test_parse_demo_pdfs_clean():
    import os

    demo_dir = os.path.join(os.path.dirname(__file__), "..", "..", "demo_assets")
    with open(os.path.join(demo_dir, "Meera_Nair_Resume.pdf"), "rb") as f:
        meera, raw_m, _ = parse_resume_file(f.read(), "Meera_Nair_Resume.pdf")
    assert "?" not in raw_m
    assert meera.email == "meera.nair@example.com"
    assert len(meera.experience) == 1
    assert meera.experience[0].duration_months == 3
    assert len(meera.projects) == 3

    with open(os.path.join(demo_dir, "Priya_Patel_Resume.pdf"), "rb") as f:
        priya, raw_p, _ = parse_resume_file(f.read(), "Priya_Patel_Resume.pdf")
    assert "?" not in raw_p
    assert "Data Science" in priya.education[0].field
    assert priya.education[0].gpa == "3.9"
    assert len(priya.projects) == 2


def test_parse_multiple_education_and_dot_js_isolation():
    text = """Jane Doe
Full-Stack Engineer

Technical Skills
Python, Next.js, Node.js

Education
MIT - M.S. in Computer Science (2024)
State University - B.Tech in Computer Science (2022)
"""
    draft, _ = parse_resume_text(text)
    assert "Next.js" in draft.technical_skills
    assert "Node.js" in draft.technical_skills
    assert "JavaScript" not in draft.technical_skills
    assert len(draft.education) == 2
    assert draft.education[0].degree == "M.S"
    assert draft.education[0].institution == "MIT"
    assert draft.education[0].graduation_year == "2024"
    assert draft.education[1].degree == "B.Tech"
    assert draft.education[1].institution == "State University"
    assert draft.education[1].graduation_year == "2022"
