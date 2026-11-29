# Readi (YE-02)

> **Evidence-First AI Employability & Skill-Gap Analyzer**  
> Know if you're job-ready before you apply.

Readi goes beyond basic keyword matching. It analyzes candidate profiles and resumes against target job descriptions, verifies whether claimed skills are backed by real proof (projects, certifications, work experience), generates dual diagnostic scores, and provides a prioritized roadmap with a live "What-If" simulator.

---

## Key Features

- **Profile & Resume Ingestion:** Upload PDF/text resumes with instant extraction or build custom profiles with technical skills, soft skills, projects, certifications, and experience.
- **Evidence-Based Skill Diagnostics:** Classifies skills into **Strong** (validated with proof), **Weak/Unproven** (claimed without sufficient evidence), and **Missing** (demanded by the JD).
- **Dual Scoring Engine:**
  - **JD Compatibility Score:** Semantic relevance against specific job requirements.
  - **Overall Job Readiness Score:** Holistic assessment across 6 career pillars.
- **Personalized Roadmap & Proof Projects:** Actionable mini-projects designed to generate concrete portfolio evidence.
- **Interactive "What-If" Simulator:** Real-time preview of projected score improvements as roadmap milestones are completed.
- **Pre-loaded Personas & Roles:** Instant fast-path scenarios pre-loaded with diverse candidate profiles and job roles.

---

## Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide Icons, Bun
- **Backend:** FastAPI, Python 3.12, SQLModel, SQLite
- **Semantic & Embedding Engine:** `fastembed` (all-MiniLM-L6-v2 ONNX, local CPU inference)
- **Document Processing:** PyMuPDF (`fitz`) for PDF parsing
- **Local AI Guidance:** Ollama (`qwen2.5:3b`) for structured profile extraction and tailored roadmaps (with offline heuristics fallback)

---

## Quickstart

### Prerequisites

- [Bun](https://bun.sh/) (or Node.js 18+)
- Python 3.12+ (or `uv`)
- (Optional) [Ollama](https://ollama.ai/) with `qwen2.5:3b`

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Configure email OTP auth locally; see backend/.env.example.
cp .env.example .env.local
# Generate a random AUTH_SECRET with: python -c 'import secrets; print(secrets.token_urlsafe(32))'

# Start FastAPI backend on port 8002
uvicorn app.main:app --host 127.0.0.1 --port 8002 --env-file .env.local
```

Set `AUTH_ALLOWED_EMAILS` and local SMTP settings in `backend/.env.local`.
Allowlisted addresses share this local workspace. Never commit SMTP credentials.

### 2. Frontend Setup

```bash
cd frontend
bun install

# Start development server on port 3000
bun run dev
# or for production build
bun run build && bun run start
```

Open [http://localhost:3000](http://localhost:3000) to access Readi.

---

## Architecture Overview

```
readi/
├── backend/            # FastAPI REST API & diagnostic engines
│   ├── app/
│   │   ├── api/        # REST endpoints (profiles, jds, analyses, roadmaps)
│   │   ├── core/       # Scoring formulas, evidence checkers, fastembed matcher
│   │   ├── models/     # SQLModel database schemas
│   │   └── services/   # Parser, Ollama integration, roadmap generator
├── frontend/           # Next.js web application
│   ├── src/
│   │   ├── app/        # App router pages (workspace, profile, jd, analysis)
│   │   ├── components/ # Reusable UI components, charts, and preview cards
│   │   └── lib/        # API client and TypeScript definitions
├── demo_assets/        # Sample resumes and job descriptions
└── readi.db            # SQLite database with preset personas & target roles
```

---

## Submission Details

- **Track:** YE-02 (Youth Employability)
- **Repository:** [https://github.com/VardanRattan/readi](https://github.com/VardanRattan/readi)
- **License:** MIT
