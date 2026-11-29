from sqlmodel import Session, select
from app.models import Profile, JobDescription

PRESET_PROFILES = [
    {
        "id": "preset-aarav-sharma",
        "full_name": "Aarav Sharma",
        "headline": "Final-Year Computer Science Student",
        "email": "aarav.sharma@example.edu",
        "is_preset": True,
        "technical_skills": [
            "Python",
            "FastAPI",
            "Docker",
            "PostgreSQL",
            "Git",
            "React",
            "TypeScript",
            "Linux",
        ],
        "soft_skills": ["Communication", "Teamwork"],
        "projects": [
            {
                "title": "Expense Tracker API",
                "description": "Built REST APIs with Python and FastAPI for personal finance logging.",
                "tech_stack": ["Python", "FastAPI"],
                "url": "https://github.com/aarav/expense-tracker",
            }
        ],
        "certifications": [
            {"name": "Foundations of Python", "issuer": "Coursera", "year": "2023"}
        ],
        "education": [
            {
                "degree": "B.Tech Computer Science",
                "institution": "State University",
                "field": "Computer Science",
                "graduation_year": "2025",
                "gpa": "3.6",
            }
        ],
        "experience": [],
        "raw_resume_text": "Aarav Sharma\nFinal-Year CS Student\nSkills: Python, FastAPI, Docker, PostgreSQL, Git, React, TypeScript, Linux\nProjects: Expense Tracker API (Built REST APIs with Python and FastAPI)",
    },
    {
        "id": "preset-meera-nair",
        "full_name": "Meera Nair",
        "headline": "Full-Stack Developer & Open Source Contributor",
        "email": "meera.nair@example.com",
        "is_preset": True,
        "technical_skills": [
            "Python",
            "FastAPI",
            "PostgreSQL",
            "Git",
            "Pytest",
            "React",
            "TypeScript",
            "SQL",
        ],
        "soft_skills": ["Communication", "Problem Solving", "Teamwork"],
        "projects": [
            {
                "title": "Campus Event Hub",
                "description": "Engineered event management platform backend using Python, FastAPI, PostgreSQL, and Git with active team communication.",
                "tech_stack": ["Python", "FastAPI", "PostgreSQL", "Git"],
                "url": "https://github.com/meera/event-hub",
            },
            {
                "title": "API Test Harness",
                "description": "Automated testing framework developed with Python and Pytest with systematic problem solving.",
                "tech_stack": ["Python", "Pytest"],
                "url": "https://github.com/meera/api-test-harness",
            },
            {
                "title": "Course Planner UI",
                "description": "Interactive schedule manager built with React and TypeScript.",
                "tech_stack": ["React", "TypeScript"],
                "url": "https://github.com/meera/course-planner",
            },
        ],
        "certifications": [
            {"name": "FastAPI Microservices", "issuer": "Udemy", "year": "2023"},
            {
                "name": "PostgreSQL Performance Tuning",
                "issuer": "Coursera",
                "year": "2024",
            },
        ],
        "education": [
            {
                "degree": "B.Tech Computer Science",
                "institution": "National Institute of Technology",
                "field": "Computer Science",
                "graduation_year": "2024",
                "gpa": "3.8",
            }
        ],
        "experience": [
            {
                "role": "Backend Intern",
                "company": "Fintech Labs",
                "duration_months": 3,
                "highlights": [
                    "Maintained Python and PostgreSQL payment microservices",
                    "Led weekly problem solving syncs and stakeholder communication",
                ],
            }
        ],
        "raw_resume_text": "Meera Nair\nFull-Stack Developer\nExperience: Backend Intern (3 mos) with Python & PostgreSQL\nProjects: Campus Event Hub (FastAPI, PostgreSQL, Git), API Test Harness (Pytest), Course Planner UI (React, TypeScript)",
    },
    {
        "id": "preset-priya-patel",
        "full_name": "Priya Patel",
        "headline": "Data Science & Machine Learning Student",
        "email": "priya.patel@example.edu",
        "is_preset": True,
        "technical_skills": [
            "Python",
            "SQL",
            "Pandas",
            "Scikit-Learn",
            "PyTorch",
            "Docker",
            "Git",
            "FastAPI",
        ],
        "soft_skills": ["Problem Solving", "Analytical Thinking"],
        "projects": [
            {
                "title": "Customer Churn Predictor",
                "description": "Developed predictive classification pipeline using Python, Pandas, Scikit-Learn, and SQL with rigorous cross-validation and analytical thinking.",
                "tech_stack": ["Python", "Pandas", "Scikit-Learn", "SQL"],
                "url": "https://github.com/priya/churn-predictor",
            },
            {
                "title": "Deep Learning Vision Classifier",
                "description": "Trained custom convolutional neural network for image recognition using Python, PyTorch, and Git version control.",
                "tech_stack": ["Python", "PyTorch", "Git"],
                "url": "https://github.com/priya/vision-classifier",
            },
        ],
        "certifications": [
            {
                "name": "Applied Data Science with Python",
                "issuer": "Coursera",
                "year": "2024",
            }
        ],
        "education": [
            {
                "degree": "B.S. in Data Science & AI",
                "institution": "Tech Institute of Science",
                "field": "Data Science",
                "graduation_year": "2025",
                "gpa": "3.9",
            }
        ],
        "experience": [],
        "raw_resume_text": "Priya Patel\nData Science & ML Student\nSkills: Python, SQL, Pandas, Scikit-Learn, PyTorch, Docker, Git, FastAPI\nProjects: Customer Churn Predictor (Pandas, Scikit-Learn, SQL), Deep Learning Vision Classifier (PyTorch, Git)",
    },
]

PRESET_JDS = [
    {
        "id": "preset-jd-backend-intern",
        "title": "Backend Software Engineer Intern",
        "company": "NovaPay",
        "level": "intern",
        "raw_text": (
            "NovaPay is looking for a Backend Software Engineer Intern to build robust financial services.\n\n"
            "Required Skills:\n"
            "- Strong knowledge of Python and FastAPI\n"
            "- Relational databases including PostgreSQL\n"
            "- Experience with Docker containerization\n"
            "- Version control with Git\n\n"
            "Preferred Skills:\n"
            "- In-memory caching with Redis\n"
            "- Automated testing using Pytest\n\n"
            "Soft Skills & Experience:\n"
            "- Excellent communication and problem-solving abilities\n"
            "- At least 2 months of relevant experience or project equivalent\n"
            "- CS or STEM degree preferred."
        ),
        "required_skills": ["python", "fastapi", "postgresql", "docker", "git"],
        "preferred_skills": ["redis", "pytest"],
        "soft_skills": ["communication", "problem-solving"],
        "min_experience_months": 2,
        "education_requirement": "Bachelor's in CS or related",
        "is_preset": True,
    },
    {
        "id": "preset-jd-fullstack-dev",
        "title": "Full-Stack Developer",
        "company": "LaunchGrid",
        "level": "entry",
        "raw_text": (
            "LaunchGrid is hiring a Full-Stack Developer to create high-velocity web products.\n\n"
            "Required Skills:\n"
            "- Modern web frontend with React and TypeScript\n"
            "- Backend API development with Python and FastAPI\n"
            "- Relational databases with PostgreSQL\n\n"
            "Preferred Skills:\n"
            "- Container deployment with Docker\n"
            "- Styling with Tailwind CSS\n\n"
            "Soft Skills & Requirements:\n"
            "- Strong communication and teamwork skills\n"
            "- Minimum 3 months experience\n"
            "- Degree in Computer Science or equivalent practical experience."
        ),
        "required_skills": ["react", "typescript", "python", "fastapi", "postgresql"],
        "preferred_skills": ["docker", "tailwind"],
        "soft_skills": ["communication", "teamwork"],
        "min_experience_months": 3,
        "education_requirement": "Degree in Computer Science or equivalent practical experience",
        "is_preset": True,
    },
    {
        "id": "preset-jd-data-analyst",
        "title": "AI & Data Science Intern",
        "company": "DataMind Analytics",
        "level": "intern",
        "raw_text": (
            "DataMind Analytics is looking for an AI & Data Science Intern to develop predictive models and analytics pipelines.\n\n"
            "Required Skills:\n"
            "- Python programming for data science\n"
            "- Relational data querying with SQL\n"
            "- Data analysis and wrangling with Pandas\n"
            "- Machine learning modeling with Scikit-Learn\n\n"
            "Preferred Skills:\n"
            "- Deep learning frameworks with PyTorch\n"
            "- Microservices integration with FastAPI\n\n"
            "Soft Skills & Requirements:\n"
            "- Strong analytical thinking and structured problem solving\n"
            "- Degree in Data Science, Computer Science, or quantitative discipline."
        ),
        "required_skills": ["python", "sql", "pandas", "scikit-learn"],
        "preferred_skills": ["pytorch", "fastapi"],
        "soft_skills": ["analytical-thinking", "problem-solving"],
        "min_experience_months": 0,
        "education_requirement": "Degree in Data Science, CS, or quantitative field",
        "is_preset": True,
    },
    {
        "id": "preset-jd-cloud-devops",
        "title": "Junior DevOps & Cloud Engineer",
        "company": "CloudScale Systems",
        "level": "junior",
        "raw_text": (
            "CloudScale Systems is seeking a Junior DevOps & Cloud Engineer to automate deployments and infrastructure.\n\n"
            "Required Skills:\n"
            "- Containerization and Dockerfile creation with Docker\n"
            "- Linux system administration and shell scripting\n"
            "- Version control with Git\n"
            "- Automated CI/CD pipelines\n\n"
            "Preferred Skills:\n"
            "- Scripting with Python\n"
            "- Container orchestration with Kubernetes\n\n"
            "Soft Skills & Requirements:\n"
            "- Collaborative teamwork and proactive problem solving\n"
            "- Minimum 2 months hands-on experience or equivalent project work."
        ),
        "required_skills": ["docker", "linux", "git", "ci-cd"],
        "preferred_skills": ["python", "kubernetes"],
        "soft_skills": ["teamwork", "problem-solving"],
        "min_experience_months": 2,
        "education_requirement": "Degree in Computer Science or technical discipline",
        "is_preset": True,
    },
]


def seed_database(session: Session, reset_presets: bool = False):
    """
    Seeds preset profiles and JDs into the database.
    If reset_presets is True, updates/restores existing preset rows without deleting user profiles.
    """
    for profile_data in PRESET_PROFILES:
        existing = session.exec(
            select(Profile).where(Profile.id == profile_data["id"])
        ).first()
        if existing:
            if reset_presets:
                for k, v in profile_data.items():
                    setattr(existing, k, v)
                session.add(existing)
        else:
            session.add(Profile(**profile_data))

    for jd_data in PRESET_JDS:
        existing_jd = session.exec(
            select(JobDescription).where(JobDescription.id == jd_data["id"])
        ).first()
        if existing_jd:
            if reset_presets:
                for k, v in jd_data.items():
                    setattr(existing_jd, k, v)
                session.add(existing_jd)
        else:
            session.add(JobDescription(**jd_data))

    session.commit()


PRESET_PROFILE_ORDER = {p["id"]: idx for idx, p in enumerate(PRESET_PROFILES)}
PRESET_JD_ORDER = {j["id"]: idx for idx, j in enumerate(PRESET_JDS)}
