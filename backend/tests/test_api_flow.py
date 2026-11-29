import pytest
from app.main import app


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert data["engine_mode"] == "fastembed_cpu"
    assert data["taxonomy_skills"] >= 30


def test_taxonomy_skills(client):
    r = client.get("/api/taxonomy/skills")
    assert r.status_code == 200
    skills = r.json()["skills"]
    assert len(skills) >= 30
    assert any(s["id"] == "python" for s in skills)


def test_profiles_crud_and_presets(client):
    # List profiles (presets should be present)
    r = client.get("/api/profiles")
    assert r.status_code == 200
    profiles = r.json()
    assert len(profiles) >= 2
    aarav = next(p for p in profiles if p["id"] == "preset-aarav-sharma")
    assert aarav["is_preset"] is True

    # Attempt to edit preset directly -> 400
    r = client.put(f"/api/profiles/{aarav['id']}", json={"full_name": "New Name"})
    assert r.status_code == 400

    # Attempt to delete preset directly -> 400
    r = client.delete(f"/api/profiles/{aarav['id']}")
    assert r.status_code == 400

    # Clone preset -> 201
    r = client.post(f"/api/profiles/{aarav['id']}/clone")
    assert r.status_code == 201
    cloned = r.json()
    assert cloned["is_preset"] is False
    assert "Copy" in cloned["full_name"]

    # Delete cloned profile -> 200
    r = client.delete(f"/api/profiles/{cloned['id']}")
    assert r.status_code == 200


def test_analyses_mutual_exclusivity(client):
    # Both jd_id and jd_input -> 400
    r = client.post(
        "/api/analyses",
        json={
            "profile_id": "preset-aarav-sharma",
            "jd_id": "preset-jd-backend-intern",
            "jd_input": {
                "title": "Backend",
                "raw_text": "Required skills: Python, FastAPI" * 5,
            },
        },
    )
    assert r.status_code == 400

    # Neither jd_id nor jd_input -> 400
    r = client.post("/api/analyses", json={"profile_id": "preset-aarav-sharma"})
    assert r.status_code == 400

    # Unknown profile_id -> 404
    r = client.post(
        "/api/analyses",
        json={
            "profile_id": "unknown-profile-uuid",
            "jd_id": "preset-jd-backend-intern",
        },
    )
    assert r.status_code == 404


def test_analysis_and_simulator_flow(client):
    # Run analysis for Aarav against preset JD 1
    r = client.post(
        "/api/analyses",
        json={"profile_id": "preset-aarav-sharma", "jd_id": "preset-jd-backend-intern"},
    )
    assert r.status_code == 201
    analysis = r.json()
    analysis_id = analysis["id"]
    assert analysis["jd_compatibility_score"] == 42.2
    assert analysis["job_readiness_score"] == 44.0
    assert analysis["decision_verdict"] == "Build Proof First"

    # Simulator with invalid step ID -> 400
    r = client.patch(
        f"/api/analyses/{analysis_id}/simulator",
        json={"completed_roadmap_ids": ["invalid-step-uuid"]},
    )
    assert r.status_code == 400

    # Simulator with valid step IDs -> 200
    r = client.patch(
        f"/api/analyses/{analysis_id}/simulator",
        json={"completed_roadmap_ids": ["step-docker", "step-postgresql"]},
    )
    assert r.status_code == 200
    sim = r.json()
    assert sim["simulated_jd_compatibility_score"] == 55.4
    assert sim["simulated_job_readiness_score"] == 51.7

    # Verify persistent state on subsequent GET
    r = client.get(f"/api/analyses/{analysis_id}")
    assert r.status_code == 200
    refreshed = r.json()
    assert refreshed["simulated_jd_compatibility_score"] == 55.4
    assert refreshed["completed_roadmap_ids"] == ["step-docker", "step-postgresql"]


def test_resume_upload_file_endpoint(client):
    # Upload text file
    content = b"Candidate Name\nSoftware Engineer\nTechnical Skills: Python, FastAPI, Docker\nProjects: API Service\n"
    r = client.post(
        "/api/resume/parse", files={"file": ("resume.txt", content, "text/plain")}
    )
    assert r.status_code == 200
    data = r.json()
    assert "Python" in data["extracted_profile"]["technical_skills"]

    # Unsupported format -> 400
    r = client.post(
        "/api/resume/parse", files={"file": ("resume.png", b"image-data", "image/png")}
    )
    assert r.status_code == 400


def test_analysis_with_jd_input(client):
    r = client.post(
        "/api/analyses",
        json={
            "profile_id": "preset-meera-nair",
            "jd_input": {
                "title": "Full-Stack Engineer",
                "company": "CloudCorp",
                "level": "entry",
                "raw_text": (
                    "CloudCorp is hiring a Full-Stack Engineer.\n\n"
                    "Required Skills:\n- Python and FastAPI\n- React and TypeScript\n- PostgreSQL\n\n"
                    "Preferred:\n- Docker\n\nRequirements:\n- 3 months experience\n- Strong communication"
                ),
            },
        },
    )
    assert r.status_code == 201
    analysis = r.json()
    assert analysis["jd_title"] == "Full-Stack Engineer"
    assert analysis["jd_company"] == "CloudCorp"
    assert analysis["jd_compatibility_score"] > 0
    assert analysis["job_readiness_score"] > 0


def test_list_analyses_filter_and_compare(client):
    r = client.get("/api/analyses?profile_id=preset-aarav-sharma")
    assert r.status_code == 200
    analyses = r.json()
    assert len(analyses) >= 1
    assert all(a["profile_id"] == "preset-aarav-sharma" for a in analyses)
    assert all(isinstance(a["top_required_gaps"], list) for a in analyses)
    assert all(isinstance(a["top_required_strengths"], list) for a in analyses)


def test_coach_endpoint(client):
    # Run analysis first
    r = client.post(
        "/api/analyses",
        json={"profile_id": "preset-aarav-sharma", "jd_id": "preset-jd-backend-intern"},
    )
    analysis_id = r.json()["id"]

    r = client.post(f"/api/analyses/{analysis_id}/coach")
    assert r.status_code == 200
    assert r.json()["coaching_status"] in ["fallback", "enhanced", "disabled"]


def test_reset_presets_endpoint(client):
    r = client.post("/api/profiles/reset-presets")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_canonical_preset_ordering(client):
    p_res = client.get("/api/profiles")
    assert p_res.status_code == 200
    preset_ids = [p["id"] for p in p_res.json() if p["is_preset"]]
    assert preset_ids[:3] == [
        "preset-aarav-sharma",
        "preset-meera-nair",
        "preset-priya-patel",
    ]

    j_res = client.get("/api/jds")
    assert j_res.status_code == 200
    jd_ids = [j["id"] for j in j_res.json() if j["is_preset"]]
    assert jd_ids == [
        "preset-jd-backend-intern",
        "preset-jd-fullstack-dev",
        "preset-jd-data-analyst",
        "preset-jd-cloud-devops",
    ]
