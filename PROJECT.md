# Readi — Technical Architecture & Implementation Blueprint

> **Document Status:** Canonical Technical Source of Truth (All Levels Implemented & Verified)  
> **Track:** YE-02 — AI Employability and Skill-Gap Analyzer  
> **Last Updated:** 2026-11-28  
> **Status Legend:**
>
> - `APPROVED` — Explicitly agreed upon during collaborative planning.
> - `PROPOSED` — Detailed architectural design derived from approved decisions.
> - `IMPLEMENTED` — Verified, tested code passing 100% of test suites and E2E audits.

---

## 1. Problem Statement (`APPROVED`)

Students and young job seekers often acquire skills through coursework, personal/academic projects, certifications, internships, and self-learning, yet lack clear visibility into how well their current profile matches target job roles. Existing tools either focus purely on literal keyword matching or fail to tell candidates which skills are missing, which listed skills lack practical proof, and what concrete steps to take before applying.

**Goal:** Build **Readi**, an AI-assisted employability and skill-gap analysis platform that evaluates a candidate's **technical skills, soft skills, projects, certifications, education, and experience** against a target Job Description (JD), produces both a **JD Compatibility Score** and an **Overall Job Readiness Score**, classifies skills into **Strong (Proven)**, **Weak / Unverified**, and **Missing**, and generates a **personalized skill-development roadmap**.

---

## 2. Problem Analysis (`APPROVED`)

### 2.1 Root Causes & Market Gaps

1. **The Keyword-Stuffing Fallacy:** Conventional ATS scanners (e.g., Jobscan) treat listing `"Docker"` in a skills bar identically to building and deploying a containerized project. Students chase percentage scores by stuffing keywords without building real readiness.
2. **Literal Matching Blindness:** Simple string matchers penalize valid synonyms and applied descriptions (e.g., `"built FastAPI microservices with PostgreSQL"` vs. JD requirement `"REST API development and relational databases"`).
3. **Weak vs. Missing Confusion:** Most prototypes only output `Present` vs. `Missing`. They miss the critical middle state: **Weak / Insufficient skills** (e.g., listed in coursework or a skills section with zero project/internship evidence, or partial match).
4. **Action Vacuum:** Reporting `"52% match — missing CI/CD"` leaves students stuck. Early-career candidates need prioritized, prerequisite-aware **proof-building steps** (what mini-project to build and why), not just generic course links.

### 2.2 Constraints & Hackathon Realities

- **24-Hour Timeline / Solo Dev + 2 PPT + 1 QA/Demo Teammate:** Architecture must minimize setup friction, avoid cloud DB/auth boilerplate, and deliver a complete end-to-end MVP early.
- **Avoid Paid LLM Credits:** Cannot depend on OpenAI/Gemini API calls for core analysis. Intelligence must run **locally** with zero API cost and zero rate-limit risk during live judging.
- **Local Machine Hardware & Runtime Constraints (Verified):**
  - OS: Linux (`x86_64`), `/home/vr/dev/readi` has ~20 GB free disk and ~4.6 GB available system RAM (11 GiB total).
  - GPU: NVIDIA GeForce RTX 3050 (6 GiB VRAM, ~5.1 GiB free, CUDA driver 13.4).
  - JS Runtime: **`bun 1.3.14`** installed (`node`/`npm` are **not** installed; Next.js must run via `bun --bun`).
  - Python Runtime: System `python3` is `3.14.8` (bleeding-edge wheel risk); **`Python 3.12.13`** is installed via `uv` and **must** be pinned for the backend virtual environment.
- **Multi-Session CLI Development:** Backend and frontend will be worked on across separate CLI sessions; directory boundaries and API contracts must prevent concurrent edit collisions.

---

## 3. Product Overview (`APPROVED`)

**Readi** is a local-first, mobile-responsive web application where students and early-career job seekers:

1. Create/edit a structured 6-pillar profile or upload a PDF/text resume (with an editable verification step).
2. Paste any target Job Description or select from pre-seeded role JDs.
3. Receive an evidence-weighted **JD Compatibility Score**, a holistic **Job Readiness Score**, and a three-tier diagnosis (**Strong**, **Weak/Unverified**, **Missing**) backed by explainable evidence links.
4. Follow a **Personalized Skill-Development Roadmap** featuring concrete proof-projects, and test projected score gains live in an interactive **"What-If" Score Simulator**.

---

## 4. Target Users (`APPROVED`)

1. **Primary — College Students & Recent Graduates:** Have scattered coursework, hackathon projects, certifications, and internships; need an honest readiness check and a concrete pre-application action plan.
2. **Secondary — Early-Career Self-Taught Job Seekers / Career Switchers:** Need to translate non-traditional projects and self-learning into role-specific compatibility evidence.
3. **Demo / Judging Personas (QA & Evaluators):** Need instant pre-seeded profiles (e.g., _Over-listed Resume with Weak Proof_, _Strong Builder Missing Niche Tools_, _Career Switcher_) and preset JDs to test the entire pipeline in under 3 minutes.

---

## 5. Proposed Solution (`APPROVED`)

Readi uses a **Deterministic-First Hybrid Local AI + Evidence-Weighted Scoring Architecture**:

1. **Deterministic Ground-Truth Engine (Level 1 Core — Works With Ollama Stopped):**
   - A focused, high-precision JSON taxonomy (~50 canonical technical & soft skills for Level 1 MVP, expandable to ~150+ in Level 2) with aliases, categories, prerequisites, and proof-project templates handles exact and alias extraction.
   - Local ONNX embeddings via **`fastembed` (CPU)** (`sentence-transformers/all-MiniLM-L6-v2`, ~90 MB, **0 MB VRAM**) match resume bullet points and JD phrases semantically by meaning in ~50ms.
   - A pure-Python **TF-IDF + fuzzy/alias fallback** activates automatically if the ONNX model cannot load offline.
   - All parsing (`parse-text` & `jd_parser`), classification, dual scoring, application decision verdict, and roadmap ordering run **100% deterministically with zero LLM dependency**.
2. **Optional RTX 3050 GPU Presentation Polish (Level 2 — Strictly Post-Analysis):**
   - `Ollama` (`qwen2.5:3b` Q4_K_M, `num_ctx=4096`) runs _only_ via `POST /api/analyses/{id}/coach` after deterministic scores and roadmap are already saved and displayed.
   - Treated strictly as presentation polish (tailoring wording to reference the student's existing project names); **never** alters scores, skill classifications, or parsing truth. Controlled via `ENABLE_OLLAMA_COACH` config flag.
3. **Evidence-Depth Engine:** Evaluates _where_ a skill appears (Projects & Work Experience = full proof; Skills list / Coursework / Certifications only = weak/unverified; absent = missing).
4. **Separated Dual Scoring + Application Decision:** Distinctly computes **JD Compatibility** (role fit), **Job Readiness** (6-pillar employability), and a clear **Decision Verdict** (`"Ready to Apply"`, `"Build Proof First"`, or `"Close Core Gaps First"`) plus `"Next Best Action"`.
5. **Proof-Project Roadmap + Backend-Authoritative Simulator (Level 2):** Prioritizes gaps by JD impact tier and cycle-safe prerequisite order, pairing each gap with a concrete mini-project; Level 2 adds backend-recalculated What-If simulation.

---

## 6. Core User Journeys (`APPROVED`)

### Journey A: 3-Minute Judge Demo Flow (Primary Fast Path — Level 1)

1. User lands on `/` and sees the 2 seeded contrasting personas (_Aarav — Weak Proof_ vs. _Meera — Strong Builder_) and preset JDs.
2. User clicks **"Test Demo Persona vs. Preset JD"** (or selects persona + preset JD on `/analyze`) and clicks **"Analyze Readiness"**.
3. User immediately lands on `/analysis/[id]` and sees:
   - **Application Decision Verdict** (`"Build Proof First"` vs. `"Ready to Apply"` vs. `"Close Core Gaps First"`) + **Next Best Action**.
   - **JD Compatibility Score** vs. **Job Readiness Score** side-by-side + **6-Pillar Breakdown**.
   - **Strong / Weak / Missing** skill diagnosis with **inline evidence snippets** right on every row (no modal required in MVP).
   - **Static Prioritized Roadmap** (Level 1) showing the concrete proof-projects to close gaps.

### Journey B: Custom Profile / Pasted Resume Entry (Secondary Path — Level 1; PDF Upload = Level 2)

1. On `/profile`, user creates/edits a custom 6-pillar profile (cloning safely if starting from a preset) or pastes resume text into `POST /api/resume/parse-text` for editable review (and in Level 2, uploads a `.pdf`/`.txt` via `POST /api/resume/parse`).
2. User saves the profile and tests it against a custom pasted JD on `/analyze`.

### Journey C: Simulator & Multi-Role Comparison (Level 2)

1. On `/analysis/[id]`, user checks roadmap steps in the **Backend-Authoritative What-If Simulator** to watch `Meera` or their profile recalculate via `PATCH /api/analyses/{id}/simulator` and cross into `"Ready to Apply"`.
2. On `/compare`, user compares one profile across multiple saved JDs side-by-side.

---

## 7. Functional Requirements (`APPROVED`)

| ID     | Requirement                                                                                                                                                        | Priority | Status        |
| :----- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------- | :------------ |
| FR-01  | Create, view, clone-edit, and switch candidate profiles across all 6 pillars (Technical Skills, Soft Skills, Projects, Certifications, Education, Experience).     | MVP      | `IMPLEMENTED` |
| FR-02a | Paste plain-text resume into editable 6-pillar preview (`POST /api/resume/parse-text`) before saving.                                                              | MVP      | `IMPLEMENTED` |
| FR-02b | Upload `.pdf` / `.txt` resume (`POST /api/resume/parse`) via `PyMuPDF` into editable 6-pillar preview before saving.                                               | Winning  | `IMPLEMENTED` |
| FR-03  | Accept custom pasted JD text or allow selection of controlled preset role JDs, extracting deduplicated required, preferred, and soft skills.                       | MVP      | `IMPLEMENTED` |
| FR-04  | Extract and normalize candidate & JD skills deterministically using curated taxonomy + local semantic embedding similarity (zero LLM dependency).                  | MVP      | `IMPLEMENTED` |
| FR-05  | Classify JD skills into **Strong (Proven)**, **Weak / Unverified**, and **Missing** with **inline evidence attribution** on every row.                             | MVP      | `IMPLEMENTED` |
| FR-06  | Compute distinct **JD Compatibility Score (0–100)**, **Job Readiness Score (0–100)**, **6 Pillar Scores**, and **Decision Verdict + Next Best Action**.            | MVP      | `IMPLEMENTED` |
| FR-07  | Generate a static, prioritized **Skill-Development Roadmap** with effort estimates, cycle-safe prerequisite ordering, concrete proof-project tasks, and resources. | MVP      | `IMPLEMENTED` |
| FR-08  | Persist profiles, JDs, and analyses in local SQLite database with controlled seeded demo data and safe preset reset/cloning.                                       | MVP      | `IMPLEMENTED` |
| FR-09  | Backend-authoritative **"What-If" Score Simulator** (`PATCH /api/analyses/{id}/simulator`) persisting `completed_roadmap_ids` and exact recalculated scores.       | Winning  | `IMPLEMENTED` |
| FR-10  | Evidence Explainability `<dialog>` modal showing full snippet, match method, and confidence details.                                                               | Winning  | `IMPLEMENTED` |
| FR-11  | Analysis History & Multi-JD Comparison view (`/compare`) for a candidate profile.                                                                                  | Winning  | `IMPLEMENTED` |
| FR-12  | Optional `@media print` browser stylesheet on `/analysis/[id]` (no backend document export service).                                                               | Winning  | `IMPLEMENTED` |
| FR-13  | Optional post-analysis Ollama `qwen2.5:3b` presentation coaching polish (`POST /api/analyses/{id}/coach`), strictly non-authoritative.                             | Winning  | `IMPLEMENTED` |

> **Retired / Out of Scope for Hackathon:** Best-Fit JD Auto-Recommender and STAR Bullet Rewrite Hints are explicitly retired from MVP and demo narrative.

---

## 8. Non-Functional Requirements (`APPROVED`)

- **Zero Paid API Dependency & Zero Core LLM Dependency:** Core parsing (`parse-text`, `jd_parser`), matching, scoring, and roadmap generation run **100% deterministically with Ollama completely stopped**.
- **Latency:** `parse-text` `< 0.5s`; PDF parse (Level 2) `< 1.5s`; deterministic semantic analysis `< 1.0s`; optional progressive GPU coaching enhancement (Level 2) `<= 8.0s` hard timeout (target `2–4s` warm on RTX 3050).
- **Reliability:** Graceful degradation to TF-IDF + alias matcher if ONNX model cache is unavailable offline; coaching fallback to taxonomy templates if Ollama is stopped or times out.
- **Disk, RAM & VRAM Budget:** Level 1 MVP requires only ~150 MB (`fastembed` CPU ~90 MB + Python/Bun packages); adding Level 2 optional `qwen2.5:3b` stays ~2.5 GB total within 20 GB free disk (`num_ctx=4096`, ~3.5–4.0 GB VRAM within ~5.1 GB free on RTX 3050).
- **Responsive UX:** Mobile-friendly and desktop-ready layouts across all core routes (`375px` mobile up to `1440px` desktop).
- **Concurrency Safety (Dev Workflow):** Strict separation of `backend/` and `frontend/` directories with frozen JSON contracts so independent CLI agents never edit the same files simultaneously.

---

## 9. Scope Control: MVP, Winning Layer & Stretch (`APPROVED`)

### Level 1: Core MVP _(Strict Freeze — All Level 2 Work Is Blocked Until Level 1 Passes Full E2E + `pytest`)_

- Focused, high-precision skill taxonomy (~50 canonical technical & soft skills + proof projects) in `backend/app/data/skills_taxonomy.json`.
- SQLite DB + controlled seed data: **2 contrasting demo personas** (`Aarav Sharma` Weak-Proof vs. `Meera Nair` Strong Builder) + **2 highly controlled preset JDs** (_Backend Software Engineer Intern_, _Full-Stack Developer_), each with verified expected scores.
- Manual 6-pillar profile entry/cloning + pasted resume text parser (`POST /api/resume/parse-text`) + custom pasted JD flow.
- FastAPI deterministic analyzer (`fastembed` CPU + TF-IDF fallback + Strong/Weak/Missing with inline evidence + Dual Scores + Decision Verdict + **Static** prioritized roadmap).
- Core routes: `/`, `/profile`, `/analyze`, `/analysis/[id]`.

### Level 2: Winning Layer _(Starts ONLY After Level 1 Passes All `pytest` & 3-Minute Demo Acceptance Checks)_

1. **PDF / TXT Upload (`POST /api/resume/parse`)** via `PyMuPDF` into editable profile review.
2. **Backend-Authoritative "What-If" Score Simulator** (`PATCH /api/analyses/{id}/simulator`) on `/analysis/[id]`.
3. **Evidence Explainability `<dialog>` Modal** for expanded snippet/confidence inspection.
4. **`/compare` Multi-JD Comparison** + expansion to 3 contrasting personas (`Aarav`, `Meera`, `Priya`) and 4 industry preset JDs + 42 taxonomy skills.
5. **Interactive Proof-Project Blueprint Drawer** with step-by-step milestones, recommended stacks, and ready-to-use STAR resume bullets.
6. **3-Minute Hackathon Judge Demo Tour** on the landing page with 1-click diagnostic shortcuts.
7. **Optional Ollama `qwen2.5:3b` Coaching Polish** (`POST /api/analyses/{id}/coach`, presentation polish only).
8. **Optional Print CSS** (`@media print` on `/analysis/[id]`).

### Level 3: Out of Scope / Post-Hackathon _(Explicitly Excluded From Demo)_

- Best-Fit JD Auto-Recommender and STAR resume bullet rewriter (retired to protect Level 1 & Level 2 quality).

---

## 10. Technology Stack & Justifications (`APPROVED`)

| Layer                         | Choice                                                                          | Justification                                                                                                                                 |
| :---------------------------- | :------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend Framework**        | Next.js 15/16 (App Router), TypeScript, Tailwind CSS                            | Fast UI iteration, clean file-based routing, responsive utility styling, strong TypeScript contract safety.                                   |
| **JS Runtime / Pkg Manager**  | **Bun (`bun 1.3.14`)** via `bun --bun`                                          | System has Bun installed and no Node binary; `bun --bun next dev/build` runs Next.js cleanly with fast installs.                              |
| **Backend Framework**         | **FastAPI** (Python **3.12.13** via `uv`)                                       | Fast async APIs, strict Pydantic v2 validation, auto-generated OpenAPI/Swagger docs, native Python ML/NLP integration.                        |
| **Database & ORM**            | **SQLite** + **SQLModel**                                                       | Local live demo requires zero cloud setup; single-file `readi.db` is persistent, fast, and trivially resettable/seedable.                     |
| **PDF Extraction**            | **PyMuPDF (`fitz`)**                                                            | Fast C-backed PDF extraction with `get_text("blocks", sort=True)` to preserve multi-column resume reading order; Python 3.12 wheels verified. |
| **Local Semantic Embeddings** | **`fastembed` (CPU ONNX)** (`sentence-transformers/all-MiniLM-L6-v2`)           | Deterministic ~50ms embeddings using ~90 MB disk and **0 MB VRAM**, avoiding PyTorch bloat and leaving all GPU VRAM for `qwen2.5:3b`.         |
| **Local Generative AI (GPU)** | **`Ollama`** (`qwen2.5:3b` Q4_K_M, `num_ctx=4096`)                              | Level 2 optional presentation polish (`POST /api/analyses/{id}/coach` only) via RTX 3050 GPU; zero dependency on core analysis/parsing path.  |
| **Fallback NLP / Fuzzy**      | `scikit-learn` (TF-IDF cosine) + `rapidfuzz`                                    | Lightweight (<50 MB), guarantees analysis still works deterministically if ONNX model cache is unavailable.                                   |
| **Charts / Icons**            | `lucide-react` + minimal SVG gauges + CSS horizontal bars (`recharts` excluded) | Minimal bundle bloat; zero Bun/SSR chart incompatibilities; exact `tabular-nums` alignment.                                                   |

---

## 11. System Architecture (`APPROVED`)

```text
+-------------------------------------------------------------------+
|  Browser (Desktop / Mobile) — http://localhost:3000               |
|  Next.js App Router (Bun Runtime: bun --bun next dev)             |
|   - / (Workspace & Personas)   - /profile (6-Pillar + PDF Review) |
|   - /analyze (JD Input)        - /analysis/[id] (Dashboard & Sim) |
+---------------------------------+---------------------------------+
                                  | HTTP JSON / Multipart FormData
                                  | (NEXT_PUBLIC_API_URL=http://localhost:8000)
                                  v
+-------------------------------------------------------------------+
|  FastAPI Backend — http://localhost:8000 (uv Python 3.12)         |
|                                                                   |
|  +------------------+  +-------------------+  +----------------+  |
|  | Resume Parser    |  | JD Parser         |  | AI Analyzer    |  |
|  | (parse-text MVP; |  | (Deterministic    |  | (Taxonomy +    |  |
|  |  PyMuPDF L2)     |  |  section/skills)  |  |  fastembed CPU |  |
|  +--------+---------+  +---------+---------+  |  scoring +     |  |
|           |                      |            |  roadmap)      |  |
|           +----------+-----------+            +-------+--------+  |
|                      |                                |           |
|                      v                                |           |
|  +-----------------------------------------+          |           |
|  | Skill Taxonomy & Proof Knowledge Base   |          |           |
|  | (backend/app/data/skills_taxonomy.json) |          |           |
|  +-----------------------------------------+          |           |
|                                  |                    |           |
|                                  v                    v           |
|  +-------------------------------------------------------------+  |
|  | SQLite Database (backend/readi.db via SQLModel)             |  |
|  | Tables: profiles | job_descriptions | analyses              |  |
|  +-------------------------------------------------------------+  |
|                                                       |           |
|                        (Level 2 optional /coach only) v           |
|  +-------------------------------------------------------------+  |
|  | Ollama Local LLM (http://127.0.0.1:11434 — qwen2.5:3b GPU)  |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+
```

---

## 12. Frontend Architecture (`PROPOSED`)

- **App Router Structure:** Server-safe shell layouts with Client Components (`"use client"`) for interactive forms, file upload, live score simulator, and tabs.
- **State & Active Persona:** Persist the active `selectedProfileId` in `localStorage` (and URL params where appropriate) so switching personas on `/` carries seamlessly into `/profile`, `/analyze`, and `/compare`.
- **Typed API Client (`frontend/src/lib/api.ts`):** Centralizes all `fetch` calls to `NEXT_PUBLIC_API_URL` (`http://localhost:8000`) with strict TypeScript interfaces mirroring Pydantic schemas in Section 15.
- **UI Data Visuals:**
  - Dual score display for **JD Compatibility** vs. **Job Readiness** plus **Decision Verdict Banner** (`Ready to Apply` / `Build Proof First` / `Close Core Gaps First`).
  - 6-Pillar horizontal CSS score bars (Technical, Projects, Experience, Soft Skills, Certs, Education).
  - Filterable Skill Diagnosis tabs (`Strong`, `Weak / Unverified`, `Missing`) with **inline evidence snippets** on every row in MVP (plus optional `EvidenceDialog` modal in Level 2).
  - Static Prioritized Roadmap in Level 1 MVP; upgraded in Level 2 with interactive checkboxes that call `PATCH /api/analyses/{id}/simulator` (backend-authoritative recalculation, zero frontend score math).

---

## 13. Backend Architecture (`PROPOSED`)

- **Startup Lifecycle (`lifespan`):**
  1. Initialize SQLite tables (`SQLModel.metadata.create_all`).
  2. Run idempotent seed script if DB is empty (inserts 2 controlled contrasting personas + 2 controlled JDs for MVP).
  3. Load `skills_taxonomy.json` and pre-compute canonical skill embeddings using `fastembed` (`sentence-transformers/all-MiniLM-L6-v2` on `CPUExecutionProvider`) once into memory (falling back cleanly to `tfidf_fallback` if model loading fails).
  4. When `ENABLE_OLLAMA_COACH=true` (Level 2), probe local Ollama server (`http://127.0.0.1:11434/api/tags`) non-blockingly—never blocking startup or core analysis if Ollama is stopped.
- **Pure-Service Separation:** Keep HTTP routers thin (`app/routers/`), business/ML logic isolated (`app/services/`), and DB models clean (`app/models/`), enabling thorough `pytest` unit tests without spinning up HTTP servers or Ollama.

---

## 14. Database Schema & Relationships (`PROPOSED`)

All structured nested lists are stored cleanly as JSON columns in SQLite via `SQLModel` / SQLAlchemy `JSON` type (simple, zero join-explosion, ideal for 24h scope).

### Table: `profiles`

| Column             | Type                         | Constraints / Notes                                              |
| :----------------- | :--------------------------- | :--------------------------------------------------------------- |
| `id`               | `TEXT` (UUID str)            | Primary Key                                                      |
| `full_name`        | `TEXT`                       | Not Null                                                         |
| `headline`         | `TEXT`                       | Default `""` (e.g., `"Final-Year CS Student"`)                   |
| `email`            | `TEXT`                       | Nullable                                                         |
| `is_preset`        | `BOOLEAN`                    | Default `False`; `True` for seeded demo personas                 |
| `technical_skills` | `JSON` (`list[str]`)         | Default `[]`                                                     |
| `soft_skills`      | `JSON` (`list[str]`)         | Default `[]`                                                     |
| `projects`         | `JSON` (`list[ProjectItem]`) | `{title, description, tech_stack: list[str], url?: str}`         |
| `certifications`   | `JSON` (`list[CertItem]`)    | `{name, issuer, year?: str}`                                     |
| `education`        | `JSON` (`list[EduItem]`)     | `{degree, institution, field, graduation_year?: str, gpa?: str}` |
| `experience`       | `JSON` (`list[ExpItem]`)     | `{role, company, duration_months: int, highlights: list[str]}`   |
| `raw_resume_text`  | `TEXT`                       | Nullable                                                         |
| `created_at`       | `DATETIME`                   | UTC timestamp                                                    |
| `updated_at`       | `DATETIME`                   | UTC timestamp                                                    |

### Table: `job_descriptions`

| Column                  | Type                 | Constraints / Notes                                   |
| :---------------------- | :------------------- | :---------------------------------------------------- |
| `id`                    | `TEXT` (UUID str)    | Primary Key                                           |
| `title`                 | `TEXT`               | Not Null (e.g., `"Backend Software Engineer Intern"`) |
| `company`               | `TEXT`               | Default `"Target Company"`                            |
| `level`                 | `TEXT`               | `"intern" \| "entry" \| "junior"`                     |
| `raw_text`              | `TEXT`               | Not Null                                              |
| `required_skills`       | `JSON` (`list[str]`) | Canonical extracted must-have skills                  |
| `preferred_skills`      | `JSON` (`list[str]`) | Canonical extracted nice-to-have skills               |
| `soft_skills`           | `JSON` (`list[str]`) | Extracted soft skills                                 |
| `min_experience_months` | `INTEGER`            | Default `0`                                           |
| `education_requirement` | `TEXT`               | Default `""` (e.g., `"Bachelor's in CS or related"`)  |
| `is_preset`             | `BOOLEAN`            | Default `False`                                       |
| `created_at`            | `DATETIME`           | UTC timestamp                                         |

### Table: `analyses`

| Column                             | Type                         | Constraints / Notes                                                                      |
| :--------------------------------- | :--------------------------- | :--------------------------------------------------------------------------------------- |
| `id`                               | `TEXT` (UUID str)            | Primary Key                                                                              |
| `profile_id`                       | `TEXT`                       | Foreign Key → `profiles.id` (`ON DELETE CASCADE`), Indexed                               |
| `jd_id`                            | `TEXT`                       | Foreign Key → `job_descriptions.id` (`ON DELETE CASCADE`), Indexed                       |
| `jd_compatibility_score`           | `FLOAT`                      | `0.0` – `100.0`                                                                          |
| `job_readiness_score`              | `FLOAT`                      | `0.0` – `100.0`                                                                          |
| `pillar_scores`                    | `JSON` (`PillarScores`)      | `{technical_skills, projects_proof, experience, soft_skills, certifications, education}` |
| `skill_breakdown`                  | `JSON` (`SkillBreakdown`)    | `{strong: list[SkillMatch], weak: list[SkillMatch], missing: list[SkillGap]}`            |
| `roadmap`                          | `JSON` (`list[RoadmapStep]`) | Ordered action steps with proof projects & score gains                                   |
| `completed_roadmap_ids`            | `JSON` (`list[str]`)         | Step IDs toggled in What-If Simulator                                                    |
| `simulated_jd_compatibility_score` | `FLOAT`                      | Backend-recalculated compatibility score (rounded 1dp)                                   |
| `simulated_job_readiness_score`    | `FLOAT`                      | Backend-recalculated readiness score (rounded 1dp)                                       |
| `simulated_pillar_scores`          | `JSON` (`PillarScores`)      | Backend-recalculated 6-pillar scores under simulation                                    |
| `decision_verdict`                 | `TEXT`                       | `"Ready to Apply" \| "Build Proof First" \| "Close Core Gaps First"`                     |
| `simulated_decision_verdict`       | `TEXT`                       | Recalculated verdict under `completed_roadmap_ids`                                       |
| `next_best_action`                 | `TEXT`                       | Top-priority concrete action string                                                      |
| `summary_text`                     | `TEXT`                       | Deterministic or optional GPU-polished diagnostic summary                                |
| `coaching_status`                  | `TEXT`                       | `"disabled" \| "pending" \| "enhanced" \| "fallback"`                                    |
| `engine_mode`                      | `TEXT`                       | `"fastembed_cpu" \| "tfidf_fallback"` (plus optional `+ollama_3b` when coached)          |
| `created_at`                       | `DATETIME`                   | UTC timestamp                                                                            |

**Relationships:**

- One `Profile` → Many `Analyses` (`1:N`)
- One `JobDescription` → Many `Analyses` (`1:N`)

---

## 15. API Contracts & Integrations (`PROPOSED`)

Base URL: `http://localhost:8000` (CORS enabled for `http://localhost:3000` and `http://127.0.0.1:3000`).

### Health & Metadata

- **`GET /api/health`**
  - **200:** `{ "status": "ok", "engine_mode": "fastembed_cpu", "embedding_model": "sentence-transformers/all-MiniLM-L6-v2", "ollama_enabled": false, "ollama_ready": false, "ollama_model": "qwen2.5:3b", "taxonomy_skills": 50 }`
- **`GET /api/taxonomy/skills`**
  - **200:** `{ "skills": [{ "id": "docker", "name": "Docker", "category": "technical", "aliases": ["containers", "dockerfile"] }] }`

### Resume Parsing (Stateless Preview — Explicit Split Contracts)

- **`POST /api/resume/parse-text`** _(Level 1 MVP)_
  - **Request (`application/json`):** `{ "raw_text": "string" }` (`min_length=30`, `max_length=30000`).
  - **200:** `ResumeParseOut` (same shape below).
  - **422:** Invalid JSON or `raw_text` `< 30` or `> 30,000` chars.
- **`POST /api/resume/parse`** _(Level 2 — Multipart File Upload)_
  - **Request (`multipart/form-data`):** `file: UploadFile` (`.pdf` or `.txt`, max `5 MB`).
  - **400:** Unsupported file extension (not `.pdf`/`.txt`), empty file (`0` bytes), exceeds `5 MB`, or corrupt unreadable PDF.
  - **422:** Missing `file` form part.
  - **200:** `ResumeParseOut`:
    ```json
    {
      "raw_text": "string",
      "extracted_profile": {
        "full_name": "string",
        "headline": "string",
        "technical_skills": ["Python", "FastAPI"],
        "soft_skills": ["Teamwork"],
        "projects": [
          {
            "title": "...",
            "description": "...",
            "tech_stack": ["..."],
            "url": ""
          }
        ],
        "certifications": [{ "name": "...", "issuer": "...", "year": "" }],
        "education": [
          {
            "degree": "...",
            "institution": "...",
            "field": "...",
            "graduation_year": "",
            "gpa": ""
          }
        ],
        "experience": [
          {
            "role": "...",
            "company": "...",
            "duration_months": 3,
            "highlights": ["..."]
          }
        ]
      },
      "parser_warnings": ["string"]
    }
    ```

### Profiles CRUD

- **`GET /api/profiles`** → **200:** `list[ProfileOut]` (presets first, then user-created newest-first)
- **`GET /api/profiles/{profile_id}`** → **200:** `ProfileOut` | **404**
- **`POST /api/profiles`** → **Body:** `ProfileCreate` → **201:** `ProfileOut`
- **`POST /api/profiles/{profile_id}/clone`** → **201:** Clones any profile (typically a preset) into a new editable `is_preset=false` profile.
- **`POST /api/profiles/reset-presets`** → **200:** Restores built-in preset profiles to canonical seed state without deleting user-created profiles.
- **`PUT /api/profiles/{profile_id}`** → **Body:** `ProfileUpdate` → **200:** `ProfileOut` | **400** if `is_preset=true` _(presets are immutable in place; UI clones via `/clone` instead of mutating seed baseline)_
- **`DELETE /api/profiles/{profile_id}`** → **200:** `{ "deleted": true }` | **400** if `is_preset=true` | **404** if missing

### Job Descriptions

- **`GET /api/jds`** → **200:** `list[JobDescriptionOut]`
- **`GET /api/jds/{jd_id}`** → **200:** `JobDescriptionOut` | **404**
- **`POST /api/jds`**
  - **Body:** `{ "title": "string", "company": "string?", "level": "intern|entry|junior", "raw_text": "string" }`
  - **201:** `JobDescriptionOut` (automatically populates `required_skills`, `preferred_skills`, `soft_skills`, `min_experience_months`)

### Employability Analysis & Simulator

- **`POST /api/analyses`**
  - **Body:**
    ```json
    {
      "profile_id": "uuid",
      "jd_id": "uuid-optional",
      "jd_input": {
        "title": "Backend Intern",
        "company": "Acme",
        "level": "intern",
        "raw_text": "..."
      }
    }
    ```
    _(Must provide **mutually exclusive** `jd_id` OR `jd_input`: supplying both or neither returns `400 Bad Request`; unknown `profile_id` or `jd_id` returns `404 Not Found`. When `jd_input` is provided, backend parses & saves the JD first, then runs analysis.)_
  - **201:** `AnalysisOut`:
    ```json
    {
      "id": "uuid",
      "profile_id": "uuid",
      "jd_id": "uuid",
      "profile_name": "Aarav Sharma",
      "jd_title": "Backend Software Engineer Intern",
      "jd_company": "NovaPay",
      "jd_compatibility_score": 42.2,
      "job_readiness_score": 44.0,
      "simulated_jd_compatibility_score": 42.2,
      "simulated_job_readiness_score": 44.0,
      "decision_verdict": "Build Proof First",
      "simulated_decision_verdict": "Build Proof First",
      "next_best_action": "Build a proof project for PostgreSQL (Required skill currently unverified).",
      "pillar_scores": {
        "technical_skills": 66.1,
        "projects_proof": 30.2,
        "experience": 0.0,
        "soft_skills": 30.8,
        "certifications": 50.0,
        "education": 85.0
      },
      "simulated_pillar_scores": {
        "technical_skills": 66.1,
        "projects_proof": 30.2,
        "experience": 0.0,
        "soft_skills": 30.8,
        "certifications": 50.0,
        "education": 85.0
      },
      "skill_breakdown": {
        "strong": [
          {
            "skill": "Python",
            "tier": "required",
            "match_type": "exact",
            "confidence": 0.96,
            "evidence_source": "project: Expense Tracker API",
            "evidence_snippet": "Built REST APIs with Python and FastAPI..."
          }
        ],
        "weak": [
          {
            "skill": "Docker",
            "tier": "required",
            "match_type": "exact",
            "confidence": 1.0,
            "evidence_source": "skills_list",
            "evidence_snippet": "Listed in Technical Skills, but no project or internship proof found."
          }
        ],
        "missing": [
          {
            "skill": "PostgreSQL",
            "tier": "required",
            "reason": "Required by JD; no direct or semantic evidence found in profile."
          }
        ]
      },
      "roadmap": [
        {
          "id": "step-docker",
          "skill": "Docker",
          "current_status": "weak",
          "priority_tier": 2,
          "estimated_hours": 6,
          "prerequisites": ["Linux CLI"],
          "why_it_matters": "Required by JD; currently listed without practical project proof.",
          "proof_project": "Containerize an existing backend service with a multi-stage Dockerfile and docker-compose.",
          "resources": [
            {
              "title": "Docker Official Get Started",
              "url": "https://docs.docker.com/get-started/"
            }
          ]
        }
      ],
      "completed_roadmap_ids": [],
      "summary_text": "Strong foundation in Python and FastAPI, but 3 required skills (PostgreSQL, Docker, Git) lack practical project proof.",
      "coaching_status": "disabled",
      "engine_mode": "fastembed_cpu",
      "created_at": "2026-11-28T16:30:00Z"
    }
    ```
- **`POST /api/analyses/{analysis_id}/coach`** _(Level 2 Optional RTX 3050 GPU Presentation Polish)_
  - Uses `Ollama qwen2.5:3b` (JSON mode, `num_ctx=4096`) **strictly for presentation polish** of `summary_text` and each roadmap step's `why_it_matters` / `proof_project` wording—**never** altering scores, verdicts, or skill classifications. Falls back gracefully (`coaching_status: "fallback"`) if disabled (`ENABLE_OLLAMA_COACH=false`), unavailable, or exceeds timeout (`<= 8s`).
  - **200:** Updated `AnalysisOut` (`coaching_status: "enhanced" | "fallback" | "disabled"`)
- **`GET /api/analyses`** (`?profile_id=...` optional) → **200:** `list[AnalysisSummary]`
- **`GET /api/analyses/{analysis_id}`** → **200:** `AnalysisOut` | **404**
- **`PATCH /api/analyses/{analysis_id}/simulator`** _(Level 2 Backend-Authoritative Simulator)_
  - **Body:** `{ "completed_roadmap_ids": ["step-docker", "step-postgresql"] }`
  - **Behavior:** Backend upgrades the canonical skill(s) for valid `completed_roadmap_ids` on this analysis to `evidence_weight = 1.0` (`Strong`), runs the exact Section 20.1 formulas to recalculate `simulated_jd_compatibility_score`, `simulated_job_readiness_score`, `simulated_pillar_scores`, and `simulated_decision_verdict`, and persists `completed_roadmap_ids` as simulation checkpoints on the `Analysis` row (leaving the underlying `Profile` untouched). Unknown step IDs return `400`.
  - **200:** `{ "analysis_id": "uuid", "completed_roadmap_ids": [...], "simulated_jd_compatibility_score": 84.0, "simulated_job_readiness_score": 73.5, "simulated_pillar_scores": {...}, "simulated_decision_verdict": "Ready to Apply" }`

---

## 16. Authentication & Authorization (`APPROVED`)

- **Strategy:** No password login, no OAuth, no JWT gate.
- **Rationale:** Zero authentication friction maximizes live demo speed (judges see results in seconds) and prevents spending hackathon hours on account management.
- **Preset Immutability & Cloning Rule:** Built-in demo presets (`is_preset=true`) are **read-only in place** (`PUT` and `DELETE` return `400`). Attempting to edit a preset in the UI triggers `"Clone & Edit as New Profile"` (`POST /api/profiles/{id}/clone`), and `POST /api/profiles/reset-presets` restores the seed baseline cleanly so repeated demos never corrupt judge-facing presets.

---

## 17. Application Routes & Purposes (`PROPOSED`)

| Route            | Purpose                                                                                                                                                                         | Scope Level                       |
| :--------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------- |
| `/`              | Workspace home: immediate 3-minute demo launcher (`Persona + Preset JD → Analyze`), contrasting seeded personas, recent analyses, quick CTA to Edit/Create Profile.             | MVP                               |
| `/profile`       | 6-Pillar Profile Manager: clone-edit presets or create custom profiles, pasted text extraction (`parse-text` in MVP; PDF upload in Level 2) with editable review.               | MVP (`parse` PDF = Level 2)       |
| `/analyze`       | Analysis Launcher: confirm selected profile, pick controlled preset JD or paste custom JD, trigger deterministic analysis.                                                      | MVP                               |
| `/analysis/[id]` | Primary Result Dashboard: Application Decision Verdict, Dual Score display, 6-Pillar bars, Strong/Weak/Missing tabs with inline evidence, Static Roadmap (L1) / Simulator (L2). | MVP (Simulator/Dialog/Print = L2) |
| `/compare`       | History & Multi-JD Comparison: compare a candidate's compatibility and readiness across multiple target roles side-by-side.                                                     | Winning (Level 2)                 |

---

## 18. Important Component & Module Responsibilities (`PROPOSED`)

### Backend Modules (`backend/app/`)

- `main.py`: FastAPI app initialization, CORS middleware, lifespan hook (DB init, seed, embedding engine warm-up).
- `database.py`: SQLite engine creation (`check_same_thread=False`), session dependency.
- `models.py`: SQLModel table definitions (`Profile`, `JobDescription`, `Analysis`) + Pydantic request/response schemas.
- `services/resume_parser.py`: Deterministic regex/heading section splitter into `ProfileDraft` for `POST /api/resume/parse-text` (Level 1), plus `PyMuPDF` block-sorted `.pdf`/`.txt` reader for `POST /api/resume/parse` (Level 2) + parser warnings.
- `services/jd_parser.py`: Deterministic section & skill extractor splitting JD into deduplicated `required_skills`, `preferred_skills`, `soft_skills`, and `min_experience_months` (no LLM on core path).
- `services/embedding_engine.py`: Singleton wrapper around `fastembed` (`all-MiniLM-L6-v2` on `CPUExecutionProvider`) with pre-computed taxonomy vectors and `scikit-learn` TF-IDF fallback.
- `services/ollama_client.py` _(Level 2)_: Optional async `httpx` client calling local Ollama (`http://127.0.0.1:11434`) with `qwen2.5:3b` (`num_ctx=4096`, `format="json"`, `<= 8s` timeout) **solely** for post-analysis presentation polish via `/coach`.
- `services/analyzer.py`: Core deterministic evidence-matching engine (`Strong` vs `Weak` vs `Missing`), exact Dual Score & 6-pillar formulas, Decision Verdict rules, cycle-safe topological roadmap sort, and backend-authoritative simulator recalculation.
- `services/seed.py`: Idempotent loader + preset-reset helper for 2 contrasting demo personas (`Aarav`, `Meera`) and 2 controlled preset JDs.
- `data/skills_taxonomy.json`: Curated canonical skill graph (~50 core skills in Level 1, expandable in Level 2) with aliases, category, prerequisites, effort hours, proof-project template, and learning resource URLs.

### Frontend Modules (`frontend/src/`)

- `lib/types.ts`: TypeScript interfaces matching Section 15 API contracts exactly.
- `lib/api.ts`: Typed fetch client with error normalization and timeout handling.
- `context/WorkspaceContext.tsx`: Holds `activeProfileId`, profile list, and toast/status helpers.
- `components/Navbar.tsx`: Responsive nav + active persona badge/quick-switcher.
- `components/ui/*`: Shared `Card`, `Badge`, `Button`, `StatusBanner`, `Tabs` primitives.
- `components/Navbar.tsx`: Responsive nav + active persona badge/quick-switcher (with stale-ID recovery).
- `components/ProfileForm.tsx`: 6-pillar structured editor + preset clone guard + `localStorage` draft preservation.
- `components/ResumeImport.tsx`: Pasted text extraction (`parse-text` in MVP) + `.pdf`/`.txt` upload (`parse` in Level 2).
- `components/DecisionBanner.tsx`: Top Application Verdict (`Ready to Apply` / `Build Proof First` / `Close Core Gaps First`) + Next Best Action.
- `components/ScoreDisplay.tsx`: Side-by-side JD Compatibility vs. Job Readiness display (with Level 2 backend-authoritative Simulator deltas).
- `components/PillarChart.tsx`: 6-pillar CSS horizontal progress bars (`Technical`, `Projects`, `Experience`, `Soft Skills`, `Certifications`, `Education`).
- `components/SkillDiagnosisTabs.tsx`: Strong / Weak / Missing tabs with inline evidence lines (MVP) + Level 2 `EvidenceDialog`.
- `components/RoadmapPanel.tsx`: Static prioritized step cards (MVP) + Level 2 What-If simulation checkboxes (`PATCH .../simulator`) & optional `/coach` polish.

---

## 19. Proposed Project Directory & File Structure (`PROPOSED`)

Strict separation between `backend/` and `frontend/` ensures concurrent CLI agent sessions do not edit the same files.

```text
/home/vr/dev/readi/
├── PROJECT.md                          # Canonical technical source of truth
├── submission.txt                      # Initial hackathon description submission
├── backend/                            # [CLI Session 1 Ownership]
│   ├── pyproject.toml                  # uv project pinned to Python 3.12
│   ├── readi.db                        # Local SQLite database (gitignored)
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── data/
│   │   │   └── skills_taxonomy.json
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── health.py
│   │   │   ├── profiles.py
│   │   │   ├── resume.py
│   │   │   ├── jds.py
│   │   │   └── analyses.py
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── embedding_engine.py
│   │       ├── ollama_client.py
│   │       ├── resume_parser.py
│   │       ├── jd_parser.py
│   │       ├── analyzer.py
│   │       └── seed.py
│   └── tests/
│       ├── test_resume_parser.py
│       ├── test_analyzer.py
│       └── test_api_flow.py
└── frontend/                           # [CLI Session 2 Ownership]
    ├── package.json                    # Uses bun --bun next dev/build/start
    ├── next.config.ts
    ├── tsconfig.json
    ├── src/
    │   ├── app/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx
    │   │   ├── profile/page.tsx
    │   │   ├── analyze/page.tsx
    │   │   ├── analysis/[id]/page.tsx
    │   │   └── compare/page.tsx
    │   ├── context/
    │   │   └── WorkspaceContext.tsx
    │   ├── lib/
    │   │   ├── types.ts
    │   │   └── api.ts
    │   └── components/
    │       ├── ui/
    │       ├── Navbar.tsx
    │       ├── ProfileForm.tsx
    │       ├── ResumeImport.tsx
    │       ├── DecisionBanner.tsx
    │       ├── ScoreDisplay.tsx
    │       ├── PillarChart.tsx
    │       ├── SkillDiagnosisTabs.tsx
    │       ├── EvidenceDialog.tsx
    │       └── RoadmapPanel.tsx
```

---

## 20. Data Flow for Important Operations (`PROPOSED`)

### 20.1 Scoring & Evidence-Matching Algorithm (`analyzer.py`)

1. **Extract & Deduplicate JD Targets:**
   - `jd_parser` normalizes all extracted skills to canonical taxonomy IDs and deduplicates preserving first-seen order.
   - Precedence rule: if a skill appears in both `required_skills` and `preferred_skills`, **`required_skills` wins** and it is removed from `preferred_skills`.
   - Candidate `technical_skills` and `soft_skills` are likewise canonicalized and deduplicated case-insensitively (`unique_profile_tech`, `unique_profile_soft`).
2. **Split Candidate Corpus into Evidence Buckets:**
   - **High-Evidence Corpus (`projects` + `experience`):** Every project (`title + description + tech_stack`) and every experience entry (`role + highlights`) becomes an embedded text chunk.
   - **Surface-Evidence Corpus (`technical_skills`, `soft_skills`, `certifications`, `education`):** Canonical skill + alias set.
3. **Classify Each JD Skill (`s`):**
   - Check High-Evidence Corpus:
     - Exact/alias match in project/experience text or project `tech_stack`, **OR** semantic cosine similarity `>= 0.72` against a project/experience chunk → **`Strong (Proven)`** (`evidence_weight = 1.0`).
     - Semantic similarity `0.55 <= sim < 0.72` in project/experience text → **`Weak (Partial Proof)`** (`evidence_weight = 0.50`).
   - Else check Surface-Evidence Corpus:
     - Exact/alias match in `technical_skills` / `soft_skills` / `certifications` / `education` → **`Weak (Unverified — no project/work proof)`** (`evidence_weight = 0.45`).
   - Else → **`Missing`** (`evidence_weight = 0.0`).
   - _(Note: Every `Strong` and `Weak` entry stores a short 1-line `evidence_snippet` and `evidence_source` for inline MVP rendering.)_
4. **Compute JD Compatibility Score (`0.0`–`100.0`, rounded via Decimal half-up `ROUND_HALF_UP` to 1 decimal place; frontend displays backend floats with `.toFixed(1)`):**
   - Let `all_tech = unique(required_skills ∪ preferred_skills)`.
   - `req_score = mean(evidence_weight for s in required_skills)` (or `1.0` if `required_skills` is empty).
   - `pref_score = mean(evidence_weight for s in preferred_skills)` (only when `preferred_skills` is non-empty).
   - `jd_soft_coverage = mean(evidence_weight for s in soft_skills)` when `jd.soft_skills` is non-empty; else `min(1.0, len(unique_profile_soft) / 3.0)`.
   - `total_exp_months = sum(exp.duration_months for exp in profile.experience)`.
   - `exp_fit = 1.0` if `min_experience_months == 0` else `min(1.0, total_exp_months / min_experience_months)`.
   - `soft_exp_score = 0.6 * jd_soft_coverage + 0.4 * exp_fit`.
   - Formula branches:
     - `required` non-empty AND `preferred` non-empty: `100 * (0.60 * req_score + 0.25 * pref_score + 0.15 * soft_exp_score)`
     - `required` non-empty AND `preferred` empty: `100 * (0.78 * req_score + 0.22 * soft_exp_score)`
     - `required` empty AND `preferred` non-empty: `100 * (0.70 * pref_score + 0.30 * soft_exp_score)`
     - Both `required` and `preferred` empty: `100 * soft_exp_score` (attach warning `"No explicit technical skills detected in JD; compatibility reflects soft skills and experience only."`).
   - Clamp to `[0.0, 100.0]` and quantize with `Decimal(str(val)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)`.
5. **Compute Overall Job Readiness Score (`0.0`–`100.0`, Decimal `ROUND_HALF_UP` to 1 decimal place) across 6 Pillars:**
   - Let `jd_tech_coverage = mean(evidence_weight for s in all_tech)` when `all_tech` is non-empty; else `min(1.0, len(unique_profile_tech) / 6.0)`.
   - Let `proven_jd_skill_ratio = count(Strong skills in all_tech) / len(all_tech)` when `all_tech` is non-empty; else `min(1.0, len(projects) / 3.0)`.
   - Compute, clamp to `[0.0, 100.0]`, and round each pillar via Decimal `ROUND_HALF_UP` to `0.1` **before** taking the weighted sum:
     - `technical_skills` (30%): `100 * (0.65 * jd_tech_coverage + 0.35 * min(1.0, len(unique_profile_tech) / 8))`
     - `projects_proof` (25%): `100 * (0.65 * proven_jd_skill_ratio + 0.35 * min(1.0, len(projects) / 3))`
     - `experience` (15%): `100 * min(1.0, (total_exp_months / max(3, min_experience_months)) * 0.7 + (0.3 if len(experience) > 0 else 0.0))`
     - `soft_skills` (10%): `100 * (0.70 * jd_soft_coverage + 0.30 * min(1.0, len(unique_profile_soft) / 4))`
     - `certifications` (10%): `100 * min(1.0, len(certifications) / 2)`
     - `education` (10%): `85.0` if any entry contains CS/STEM degree/field keywords (`cs`, `computer`, `software`, `engineering`, `it`, `data`, `math`, `b.tech`, `b.e`, `b.s`, `m.s`, `bca`, `mca`), `60.0` if general/self-taught education entry exists, `0.0` if `education` is empty.
   - `job_readiness_score = round_half_up_1dp(0.30*tech + 0.25*projects + 0.15*experience + 0.10*soft + 0.10*certs + 0.10*education)`.
   - Minimum bound: a completely blank profile scores `0.0` Compatibility (when `exp_fit` = 0 or `min_experience_months > 0`) and `0.0` Readiness.
6. **Compute Application Decision Verdict & Next Best Action:**
   - `"Ready to Apply"`: `jd_compatibility_score >= 75.0` AND `job_readiness_score >= 70.0` AND `missing_required_count == 0`
   - `"Build Proof First"`: not Ready, AND (`jd_compatibility_score >= 50.0` OR (`weak_required_count > 0` AND `missing_required_count <= 2`))
   - `"Close Core Gaps First"`: otherwise
   - `next_best_action`: description of roadmap step `[0]`, or `"Apply now — all core JD requirements have verified proof."` if roadmap is empty.
7. **Build Cycle-Safe Roadmap & Backend-Authoritative Simulator:**
   - Collect all `Missing` and `Weak` skills from `required_skills`, `preferred_skills`, and `soft_skills` (deduplicated; required tier takes precedence).
   - Assign `priority_tier`: `1` = Missing Required, `2` = Weak Required, `3` = Missing Preferred/Soft, `4` = Weak Preferred/Soft.
   - Order using **Kahn's topological sort** restricted to skills present in the gap set (ignoring prerequisites not in the gap set, ignoring self-loops): at each step, pick the available zero-indegree node with smallest `(priority_tier ASC, skill_name ASC)`. If a dependency cycle remains among remaining nodes, break ties deterministically by picking the remaining node with smallest `(priority_tier ASC, skill_name ASC)` and continue until empty.
   - **Simulator (`PATCH /api/analyses/{id}/simulator`):** Upgrades the canonical skill(s) corresponding to valid `completed_roadmap_ids` to `evidence_weight = 1.0` (`Strong`) and re-runs Steps 4–6 identically on the backend. Guarantees monotonicity and zero overlap double-counting.

### 20.2 Golden Sample Fixtures (Python-Verified Exact Values for `pytest`)

All intermediate values and final rounded outputs below are exact under the Section 20.1 formulas (Decimal `ROUND_HALF_UP` to `0.1` per pillar before weighted Readiness sum).

#### Controlled Preset JD 1 (`Backend Software Engineer Intern` — `NovaPay`)

`required_skills = ["python", "fastapi", "postgresql", "docker", "git"]` (`5`) | `preferred_skills = ["redis", "pytest"]` (`2`) | `soft_skills = ["communication", "problem-solving"]` (`2`) | `min_experience_months = 2`

#### Controlled Preset JD 2 (`Full-Stack Developer` — `LaunchGrid`)

`required_skills = ["react", "typescript", "python", "fastapi", "postgresql"]` (`5`) | `preferred_skills = ["docker", "tailwind"]` (`2`) | `soft_skills = ["communication", "teamwork"]` (`2`) | `min_experience_months = 3`

#### Candidate Profiles

- **Persona 1 — `Aarav Sharma` (Weak-Proof / Keyword-Heavy):**
  `technical_skills` (8): `["Python", "FastAPI", "Docker", "PostgreSQL", "Git", "React", "TypeScript", "Linux"]` | `soft_skills` (2): `["Communication", "Teamwork"]` | `projects` (1): `Expense Tracker API` (`tech_stack: ["Python", "FastAPI"]`, desc mentions Python & FastAPI) | `experience`: `[]` (`0` mo) | `certifications`: `1` | `education`: B.Tech Computer Science (`85.0`).
- **Persona 2 — `Meera Nair` (Strong Builder Missing Cloud Tools):**
  `technical_skills` (8): `["Python", "FastAPI", "PostgreSQL", "Git", "Pytest", "React", "TypeScript", "SQL"]` | `soft_skills` (3): `["Communication", "Problem Solving", "Teamwork"]` | `projects` (3): `Campus Event Hub` (`Python, FastAPI, PostgreSQL, Git` + team communication), `API Test Harness` (`Python, Pytest` + problem solving), `Course Planner UI` (`React, TypeScript`) | `experience` (1): `Backend Intern` (`3` mo, highlights mention `Python, PostgreSQL, communication, problem solving`) | `certifications`: `2` | `education`: B.Tech Computer Science (`85.0`).

#### Exact Golden Expectations (`pytest` Matrix)

1. **`Aarav` vs. JD1 (`Backend Software Engineer Intern`):**
   - Strong (`2`): `Python, FastAPI` | Weak (`4`, `0.45`): `PostgreSQL, Docker, Git, Communication` | Missing (`3`, `0.0`): `Redis, Pytest, Problem Solving`.
   - Intermediates: `req_score = 3.35/5 = 0.6700`, `pref_score = 0.0`, `jd_soft_coverage = 0.45/2 = 0.2250`, `exp_fit = 0/2 = 0.0`, `jd_tech_coverage = 3.35/7 = 0.4786`, `proven_jd_skill_ratio = 2/7 = 0.2857`.
   - Pillars: `tech = 66.1`, `projects = 30.2`, `experience = 0.0`, `soft = 30.8`, `certs = 50.0`, `edu = 85.0`.
   - **`jd_compatibility_score = 42.2`** | **`job_readiness_score = 44.0`** | Verdict: **`"Build Proof First"`**.
   - **Simulator (2 steps: `step-docker` + `step-postgresql`):** `req_score = 4.45/5 = 0.8900`, `jd_tech_coverage = 4.45/7 = 0.6357`, `proven_jd_skill_ratio = 4/7 = 0.5714` → Pillars: `tech = 76.3`, `projects = 48.8` → **`simulated_jd_compatibility_score = 55.4`**, **`simulated_job_readiness_score = 51.7`**, Verdict: **`"Build Proof First"`** (resetting to `[]` restores `42.2` / `44.0`).

2. **`Meera` vs. JD1 (`Backend Software Engineer Intern`):**
   - Strong (`7`): `Python, FastAPI, PostgreSQL, Git, Pytest, Communication, Problem Solving` | Weak (`0`): `[]` | Missing (`2`): `Docker (required), Redis (preferred)`.
   - Intermediates: `req_score = 4/5 = 0.8000`, `pref_score = 1/2 = 0.5000`, `jd_soft_coverage = 2/2 = 1.0000`, `exp_fit = min(1, 3/2) = 1.0`, `jd_tech_coverage = 5/7 = 0.7143`, `proven_jd_skill_ratio = 5/7 = 0.7143`, `unique_soft = 3/4 = 0.75`.
   - Pillars: `tech = 81.4`, `projects = 81.4`, `experience = 100.0`, `soft = 92.5`, `certs = 100.0`, `edu = 85.0`.
   - **`jd_compatibility_score = 75.5`** | **`job_readiness_score = 87.5`** | Verdict: **`"Build Proof First"`** (`missing_required_count = 1`).
   - **Simulator (`["step-docker"]`):** `req_score = 5/5 = 1.0000`, `jd_tech_coverage = 6/7 = 0.8571`, `proven_jd_skill_ratio = 6/7 = 0.8571` → Pillars: `tech = 90.7`, `projects = 90.7` → **`simulated_jd_compatibility_score = 87.5`**, **`simulated_job_readiness_score = 92.6`**, Verdict: **`"Ready to Apply"`**!

3. **`Aarav` vs. JD2 (`Full-Stack Developer`):**
   - Strong (`2`): `Python, FastAPI` | Weak (`6`, `0.45`): `React, TypeScript, PostgreSQL, Docker, Communication, Teamwork` (3 req + 1 pref + 2 soft) | Missing (`1`): `Tailwind` (`preferred`).
   - Intermediates: `req_score = 3.35/5 = 0.6700`, `pref_score = 0.45/2 = 0.2250`, `jd_soft_coverage = 0.90/2 = 0.4500`, `exp_fit = 0.0`, `jd_tech_coverage = 3.80/7 = 0.5429`, `proven_jd_skill_ratio = 2/7 = 0.2857`.
   - Pillars: `tech = 70.3`, `projects = 30.2`, `experience = 0.0`, `soft = 46.5`, `certs = 50.0`, `edu = 85.0`.
   - **`jd_compatibility_score = 49.9`** | **`job_readiness_score = 46.8`** | Verdict: **`"Build Proof First"`**.

4. **`Meera` vs. JD2 (`Full-Stack Developer`):**
   - Strong (`6`): `React, TypeScript, Python, FastAPI, PostgreSQL, Communication` | Weak (`1`, `0.45`): `Teamwork` | Missing (`2`): `Docker (preferred), Tailwind (preferred)`.
   - Intermediates: `req_score = 5/5 = 1.0000`, `pref_score = 0.0`, `jd_soft_coverage = 1.45/2 = 0.7250`, `exp_fit = 1.0`, `jd_tech_coverage = 5/7 = 0.7143`, `proven_jd_skill_ratio = 5/7 = 0.7143`.
   - Pillars: `tech = 81.4`, `projects = 81.4`, `experience = 100.0`, `soft = 73.3`, `certs = 100.0`, `edu = 85.0`.
   - **`jd_compatibility_score = 72.5`** | **`job_readiness_score = 85.6`** | Verdict: **`"Build Proof First"`** (`compat < 75.0`).

5. **Partial Semantic Proof Fixture (`test_analyzer.py` boundary unit test):**
   - Profile: `1` tech skill (`Kubernetes`), `1` project (`"Container orchestration cluster"` without literal `"Docker"`), `0` soft/exp/certs/edu (`education = 0.0`), against a JD with `required_skills = ["docker"]` (`preferred = []`, `soft = []`, `min_exp = 0`).
   - With embedding similarity `sim = 0.64` (`0.55 <= sim < 0.72`): `docker` classifies as **`Weak (Partial Proof)`** (`evidence_weight = 0.50`).
   - Intermediates: `req_score = 0.5000`, `jd_tech_coverage = 0.5000`, `proven_jd_skill_ratio = 0.0`, `exp_fit = 1.0`, `jd_soft_coverage = 0.0` → Pillars: `tech = 36.9`, `projects = 11.7`, others `0.0` → **`jd_compatibility_score = 47.8`**, **`job_readiness_score = 14.0`**, Verdict: **`"Build Proof First"`**.

---

## 21. Error Handling & Fallback Strategies (`PROPOSED`)

- **PDF Extraction Failures:**
  - Scanned/image-only PDF (`len(raw_text.strip()) < 50`) → return `200` with `parser_warnings: ["Scanned or image-based PDF detected; please paste resume text or fill fields manually."]` instead of crashing with `500`.
  - Unsupported file extension or >5 MB upload → clean `400 Bad Request` with clear message.
- **AI Engine Fallback:**
  - All Level 1 parsing (`parse-text`, `jd_parser`), matching, scoring, and roadmap generation run deterministically with `Ollama` completely stopped (`ENABLE_OLLAMA_COACH=false` or server offline).
  - In Level 2, if `Ollama` (`http://127.0.0.1:11434`) is stopped, `qwen2.5:3b` is missing, or `/coach` exceeds timeout (`<= 8s`), fall back transparently to deterministic taxonomy proof-project templates (`coaching_status: "fallback"`).
  - If HuggingFace Hub download fails (offline venue Wi-Fi), automatically activate `tfidf_fallback` using `scikit-learn` TF-IDF + `rapidfuzz` aliases, reporting `engine_mode: "tfidf_fallback"` in `/api/health` and analysis responses.
- **Frontend Stale-State & Duplicate Request Protection:** Disable submit buttons while `POST`/`PATCH` requests are pending; preserve form drafts in `localStorage` on transient errors; auto-recover from stale `selectedProfileId` by falling back to the first seeded persona; display a clean `404` recovery card on stale `/analysis/[id]`.

---

## 22. Security Considerations (`PROPOSED`)

- **Input Validation:** Strict Pydantic v2 field validation (`max_length` bounds on resume text/JD text, sanitized filenames, 5 MB file upload cap).
- **In-Memory PDF Parsing:** Parse uploaded PDF bytes via `fitz.open(stream=bytes, filetype="pdf")` in memory without writing untrusted user files to disk.
- **SQL Injection Prevention:** Parameterized queries strictly via SQLModel / SQLAlchemy ORM.
- **CORS Scoping:** Restricted to local dev origins (`http://localhost:3000`, `http://127.0.0.1:3000`).
- **Privacy:** All resume text and embeddings stay strictly on the local machine—no third-party LLM API transmission.

---

## 23. Deployment Architecture (`APPROVED`)

Local live-demo execution on the presenter's laptop:

- **Ollama GPU Service:** `ollama serve` running locally with `qwen2.5:3b` pre-pulled (`ollama pull qwen2.5:3b`) on RTX 3050 GPU.
- **Backend Process:** `cd backend && uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload` (using pinned Python 3.12 venv).
- **Frontend Process:** `cd frontend && bun --bun next dev --port 3000` (or production build `bun --bun next build && bun --bun next start` before final judging for maximum speed).
- **Model Pre-Warming:** Pre-download/cache both `fastembed` (`all-MiniLM-L6-v2`) and `ollama pull qwen2.5:3b` once during setup so live judging runs completely offline-safe.

---

## 24. Testing & Acceptance Criteria (`PROPOSED`)

### Automated Backend Tests (`pytest`)

1. `test_resume_parser.py`:
   - Plain-text `POST /api/resume/parse-text` extraction into `ProfileDraft` and `422` validation on short/invalid input.
   - Multi-column PDF & `.txt` upload (`POST /api/resume/parse`, Level 2) plus `400` on invalid extension / empty / >5 MB / corrupt PDF, `422` on missing file, and `parser_warnings` + empty-field handling on image-only/scanned PDFs (`< 50` chars).
2. `test_jd_parser.py`:
   - Correctly separates `required_skills`, `preferred_skills`, `soft_skills`, and `min_experience_months`.
   - Deduplicates skills across sections (`required` wins over `preferred`) and handles JDs with no preferred skills or no technical skills gracefully.
3. `test_analyzer.py`:
   - Exact golden fixture verification for all 4 seeded pairs (`Aarav × JD1` `42.2/44.0`, `Meera × JD1` `75.5/87.5`, `Aarav × JD2` `49.9/46.8`, `Meera × JD2` `72.5/85.6`) + exact reconciliation of displayed pillar scores with weighted `job_readiness_score`.
   - Exact, alias, semantic partial (`0.55 <= sim < 0.72` → `0.50` weight & `Weak` in `Partial Semantic Proof` fixture: `47.8/14.0`), and no-match classification tests.
   - Holistic readiness volume check: verifies extraneous unrelated skills/projects increase `job_readiness_score` without altering `jd_compatibility_score`.
   - Simulator suite: resetting to `[]`, completing two steps (`Aarav`: `step-docker` + `step-postgresql` → `55.4/51.7`), `Meera` crossing to `Ready to Apply` (`87.5/92.6`), completing prerequisites before dependents, unknown step IDs (`400`), overlapping skills without exceeding `100.0`, and monotonic score guarantees.
   - Cycle-safe Kahn topological sort resolves cyclic prerequisites without hanging; empty roadmap returns cleanly when 0 gaps exist.
   - Deterministic operation verified both with Ollama disabled AND with `tfidf_fallback` active (`embedding_engine` unavailable).
4. `test_api_flow.py`:
   - Full CRUD + `/clone` + `/reset-presets` + `400` on preset `PUT`/`DELETE` + `404` on missing IDs + CORS headers for `localhost:3000`.
   - `POST /api/analyses` rejects supplying both `jd_id` and `jd_input` (`400`), rejects neither (`400`), and returns `404` on unknown `profile_id` or `jd_id`.
   - Backend-authoritative `PATCH /api/analyses/{id}/simulator` persistence verified across subsequent `GET /api/analyses/{id}` refresh.

### Manual QA / Demo Acceptance Checklist (QA Teammate) — `ALL VERIFIED`

- [x] **Fresh-Start 3-Minute Demo Script:** Clean DB start → `/` shows `Aarav`, `Meera`, & `Priya` + 4 preset JDs → 1-click analyze in `< 3s` → Verdict Banner + Dual Scores + inline proof visible immediately (`<= 3` clicks).
- [x] **Preset Safety & Cache Reset:** Editing a preset clones to a new profile; `reset-presets` restores original seed baseline and frontend reloads profile list + clears/replaces stale `localStorage` active-profile IDs.
- [x] **Deterministic Reliability:** Full flow passes end-to-end with `ollama serve` completely stopped.
- [x] **Simulator & Refresh (Level 2):** Checking roadmap items boosts scores monotonically via backend and persists identically after browser refresh.
- [x] **Frontend Production Build & Mobile:** `bun --bun next build` passes cleanly (0 errors, 0 warnings); `375px` mobile viewport has `0px` horizontal overflow; keyboard Tab/Enter/Escape and `prefers-reduced-motion` verified.

---

## 25. Implementation Milestones & Priorities (`PROPOSED`)

| Phase                           | Target Window | Deliverables                                                                                                                                                                                    | Owner                  |
| :------------------------------ | :------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------- |
| **M1: Scaffolding & Data**      | Hours 0–2     | `uv` Python 3.12 backend + Bun Next.js frontend skeleton; `skills_taxonomy.json` (~50 core skills + proof projects); SQLite models + 2 seeded personas & 2 JDs; `/api/health`.                  | Backend + Frontend CLI |
| **M2: Core AI & API (Level 1)** | Hours 2–6     | `resume_parser` (`parse-text`), `jd_parser`, `fastembed` CPU + TF-IDF fallback, `analyzer.py` (golden fixtures verified), CRUD + `/clone` + `/reset-presets` + `pytest`.                        | Backend CLI            |
| **M3: Core MVP UI (Level 1)**   | Hours 4–8     | Workspace home (3-min demo launcher), 6-pillar Profile Builder + pasted text review, JD launcher, Analysis Dashboard (Verdict Banner, Dual Scores, 6 Pillars, Inline Proof, Static Roadmap).    | Frontend CLI           |
| **M4: MVP Freeze & QA Gate**    | Hours 8–10    | **HARD STOP GATE:** End-to-end test (`localhost:3000` ↔ `localhost:8000` with Ollama OFF), all Level 1 `pytest` + 3-min demo script pass before ANY Level 2 work begins.                        | All                    |
| **M5: Winning Layer (Level 2)** | Hours 10–15   | 1st: PDF upload (`/api/resume/parse` via PyMuPDF); 2nd: Backend-authoritative What-If Simulator; 3rd: Evidence `<dialog>` + `/compare`; 4th: Optional Ollama `qwen2.5:3b` `/coach` + Print CSS. | Backend + Frontend     |
| **M6: Demo Polish & Rehearsal** | Hours 15–20   | Pre-warm ONNX & optional `qwen2.5:3b` caches, verify `bun --bun next build && next start`, finalize demo script + PPT screenshots with QA/PPT teammates.                                        | All                    |

---

## 26. Known Risks & Mitigations (`PROPOSED`)

| Risk                                                | Impact | Mitigation                                                                                                                                                          |
| :-------------------------------------------------- | :----- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Venue Wi-Fi fails during demo or model download** | High   | Pre-download & verify `fastembed` ONNX model and `ollama pull qwen2.5:3b` before demo; keep automatic regex/TF-IDF fallback.                                        |
| **Messy / Canva two-column PDF scrambles text**     | Medium | Level 2 PDF parser uses PyMuPDF `blocks` sort + mandatory **editable review step** before saving profile; Level 1 plain-text paste (`parse-text`) always available. |
| **Ollama process stopped or slow on cold load**     | Medium | Level 1 runs 100% deterministically without Ollama; Level 2 `/coach` uses `<= 8s` timeout with instant template fallback and never touches scores.                  |
| **Bun + Next.js compatibility quirk**               | Medium | Always invoke Next via `bun --bun next dev/build`; verify clean `bun run build` early in M1/M3.                                                                     |
| **Scope creep into auth/chat/scraping**             | High   | Enforce Level 1 MVP freeze at Hour 10 before touching Level 2/3 items.                                                                                              |

---

## 27. Decisions Made, Alternatives Rejected & Reasons (`APPROVED`)

1. **Deterministic-First `fastembed` CPU + Optional Level 2 `Ollama qwen2.5:3b` over Paid LLM APIs or LLM Core Parsing:** Zero API credit consumption, deterministic reproducible parsing/scoring with Ollama stopped, while optionally leveraging RTX 3050 GPU (`~3.8 GB` VRAM) solely for post-analysis presentation polish in Level 2.
2. **`fastembed` CPU + `Ollama` over `fastembed-gpu` / PyTorch:** Host lacks system CUDA toolkit (`libcudart`/`cudnn`), whereas Ollama bundles its own CUDA runner natively. Keeping `fastembed` on CPU (`~90 MB`, `0 MB` VRAM) avoids gigabytes of CUDA pip bloat on a 20 GB disk and leaves full VRAM for `qwen2.5:3b`.
3. **Python 3.12 (`uv`) over System Python 3.14:** Guarantees prebuilt binary wheels for `onnxruntime`, `pymupdf`, and `scikit-learn`.
4. **Bun (`bun --bun`) over installing Node:** Bun 1.3.14 is already installed and natively executes Next.js without adding extra Node toolchains.
5. **SQLite over Postgres/Supabase:** Local live demo runs on one laptop; single-file SQLite requires zero cloud setup or network dependency.
6. **Editable PDF Review + Pre-Seeded Personas over Auth + Black-Box Parsing:** Eliminates demo friction and prevents weird PDF layouts from breaking live judging.

---

## 28. Open Questions & Unresolved Assumptions (`RESOLVED & VERIFIED`)

- **UNRESOLVED-01 (`RESOLVED & VERIFIED`):** `qwen2.5:3b` (1.9 GB) is pulled and verified on the local Ollama daemon (`http://127.0.0.1:11434`) utilizing the RTX 3050 Laptop GPU. Enforces `<= 8.0s` hard timeout (`6.5s` generate budget); warm inference completes in ~2–6s. Deterministic core scoring and parsing operate 100% offline with zero dependency on Ollama, and `POST /api/analyses/{id}/coach` gracefully falls back to template summaries if Ollama is unreachable or cold-start exceeds timeout.
- **UNRESOLVED-02 (`RESOLVED & VERIFIED`):** 3 contrasting personas (`Aarav Sharma` Weak-Proof, `Meera Nair` Proven Full-Stack, and `Priya Patel` Data/AI Specialist) along with 4 industry preset JDs (`NovaPay Backend Intern`, `LaunchGrid Full-Stack Developer`, `DataMind AI & Data Science Intern`, and `CloudScale Junior DevOps & Cloud Engineer`) are seeded, tested, and verified with 22/22 passing automated pytest tests. Realistic sample resume PDFs are generated in `demo_assets/`.
- **UNRESOLVED-03 (`RESOLVED & VERIFIED`):** Confirmed in `UI_SPEC.md` and verified in production frontend — pure accessible SVG circular gauges and CSS horizontal bars implemented without external charting libraries (`recharts` excluded), eliminating SSR hydration bugs and keeping bundle sizes minimal.
