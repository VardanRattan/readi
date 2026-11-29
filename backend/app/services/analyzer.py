import os
import json
import re
from decimal import Decimal, ROUND_HALF_UP
from typing import Dict, List, Any, Tuple, Optional, Set
from app.models import (
    Profile,
    JobDescription,
    Analysis,
    PillarScores,
    SkillMatch,
    SkillGap,
    SkillBreakdown,
    RoadmapStep,
    ResourceItem,
)
from app.services.resume_parser import TAXONOMY, normalize_skill, term_matches_text
from app.services.embedding_engine import get_embedding_engine


def round_half_up_1dp(val: float) -> float:
    return float(Decimal(str(val)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


STEM_KEYWORDS = [
    "cs",
    "computer",
    "software",
    "engineering",
    "it",
    "data",
    "math",
    "b.tech",
    "b.e",
    "b.s",
    "m.s",
    "bca",
    "mca",
    "bachelor",
    "master",
]


def get_skill_taxonomy_info(skill_name_or_id: str) -> Dict[str, Any]:
    norm = normalize_skill(skill_name_or_id)
    if norm:
        return norm
    # fallback default
    return {
        "id": skill_name_or_id.lower().replace(" ", "-"),
        "name": skill_name_or_id.title(),
        "category": "technical",
        "aliases": [],
        "prerequisites": [],
        "estimated_hours": 6,
        "why_it_matters": f"Key requirement for role performance: {skill_name_or_id}.",
        "proof_project": f"Build a practical demonstration project showcasing {skill_name_or_id}.",
        "resources": [
            {
                "title": f"{skill_name_or_id.title()} Official Documentation",
                "url": "https://google.com/search?q=" + skill_name_or_id,
            }
        ],
    }


def build_evidence_corpus(
    profile: Profile,
) -> Tuple[List[Dict[str, str]], List[str], List[str]]:
    """
    Returns:
    - high_evidence_chunks: list of {"source": "project: Title" or "experience: Role", "text": "...", "tech_stack": [...]}
    - unique_profile_tech: list of lowercase tech skill names
    - unique_profile_soft: list of lowercase soft skill names
    """
    high_evidence_chunks = []

    for proj in profile.projects or []:
        p_dict = proj if isinstance(proj, dict) else proj.dict()
        title = p_dict.get("title", "Project")
        desc = p_dict.get("description", "")
        tech = p_dict.get("tech_stack", [])
        combined_text = f"{title}. {desc}. Technologies: {', '.join(tech)}"
        high_evidence_chunks.append(
            {
                "source": f"project: {title}",
                "text": combined_text,
                "tech_stack": [t.lower() for t in tech],
            }
        )

    for exp in profile.experience or []:
        e_dict = exp if isinstance(exp, dict) else exp.dict()
        role = e_dict.get("role", "Role")
        comp = e_dict.get("company", "Company")
        highlights = e_dict.get("highlights", [])
        combined_text = f"{role} at {comp}. " + " ".join(highlights)
        high_evidence_chunks.append(
            {
                "source": f"experience: {role} at {comp}",
                "text": combined_text,
                "tech_stack": [],
            }
        )

    unique_tech = list(
        dict.fromkeys(
            [s.strip() for s in (profile.technical_skills or []) if s.strip()]
        )
    )
    unique_soft = list(
        dict.fromkeys([s.strip() for s in (profile.soft_skills or []) if s.strip()])
    )

    return high_evidence_chunks, unique_tech, unique_soft


def match_skill_evidence(
    skill_key: str,
    tier: str,
    high_evidence: List[Dict[str, Any]],
    surface_tech: List[str],
    surface_soft: List[str],
    certs: List[Any],
    education: List[Any],
    completed_roadmap_ids: Optional[Set[str]] = None,
    engine=None,
) -> Tuple[str, float, Optional[SkillMatch], Optional[SkillGap]]:
    """
    Classifies a skill into 'strong', 'weak', or 'missing'.
    Returns: (status, evidence_weight, SkillMatch or None, SkillGap or None)
    """
    tax_info = get_skill_taxonomy_info(skill_key)
    skill_name = tax_info["name"]
    canonical_id = tax_info["id"]
    step_id = f"step-{canonical_id}"

    # Check if upgraded via Simulator
    if completed_roadmap_ids and step_id in completed_roadmap_ids:
        match_obj = SkillMatch(
            skill=skill_name,
            tier=tier,
            match_type="simulator",
            confidence=1.0,
            evidence_source="simulator",
            evidence_snippet=f"Simulated proof project completed: {tax_info.get('proof_project', '')}",
        )
        return "strong", 1.0, match_obj, None

    # Aliases and target names
    all_names = [canonical_id, skill_name.lower()] + [
        a.lower() for a in tax_info.get("aliases", [])
    ]

    # 1. Check High-Evidence Corpus (Projects & Work Experience)
    for chunk in high_evidence:
        chunk_text_lower = chunk["text"].lower()
        chunk_tech = chunk["tech_stack"]

        # Exact or alias match in tech_stack or text
        matched_term = None
        for name in all_names:
            if name in chunk_tech:
                matched_term = name
                break
            if term_matches_text(name, chunk_text_lower):
                matched_term = name
                break

        if matched_term:
            snippet = chunk["text"]
            if len(snippet) > 120:
                snippet = snippet[:117] + "..."
            match_obj = SkillMatch(
                skill=skill_name,
                tier=tier,
                match_type="exact",
                confidence=1.0,
                evidence_source=chunk["source"],
                evidence_snippet=snippet,
            )
            return "strong", 1.0, match_obj, None

    # Semantic similarity check against high evidence chunks if engine available
    if engine and high_evidence:
        corpus_texts = [c["text"] for c in high_evidence]
        candidate_queries = [skill_name]
        for a in tax_info.get("aliases", []):
            candidate_queries.append(f"{skill_name} {a}")

        best_sim = 0.0
        best_chunk_text = ""
        for q in candidate_queries:
            q_sim, q_chunk = engine.find_best_match(q, corpus_texts)
            if q_sim > best_sim:
                best_sim = q_sim
                best_chunk_text = q_chunk

        if best_sim >= 0.72:
            source = "project / experience"
            for c in high_evidence:
                if c["text"] == best_chunk_text:
                    source = c["source"]
                    break
            snippet = best_chunk_text
            if len(snippet) > 120:
                snippet = snippet[:117] + "..."
            match_obj = SkillMatch(
                skill=skill_name,
                tier=tier,
                match_type="semantic",
                confidence=round(best_sim, 2),
                evidence_source=source,
                evidence_snippet=snippet,
            )
            return "strong", 1.0, match_obj, None
        elif best_sim >= 0.55:
            source = "project / experience"
            for c in high_evidence:
                if c["text"] == best_chunk_text:
                    source = c["source"]
                    break
            snippet = best_chunk_text
            if len(snippet) > 120:
                snippet = snippet[:117] + "..."
            match_obj = SkillMatch(
                skill=skill_name,
                tier=tier,
                match_type="semantic",
                confidence=round(best_sim, 2),
                evidence_source=source,
                evidence_snippet=snippet,
            )
            return "weak", 0.50, match_obj, None

    # 2. Check Surface-Evidence Corpus (Listed in skills, certs, or education)
    cert_entries = []
    for cert in certs:
        cert_data = cert if isinstance(cert, dict) else cert.model_dump()
        name = cert_data.get("name", "").strip()
        if name:
            issuer = cert_data.get("issuer", "").strip()
            cert_entries.append(
                (name.lower(), f"{name} - {issuer}" if issuer else name)
            )

    education_entries = []
    for education_item in education:
        education_data = (
            education_item
            if isinstance(education_item, dict)
            else education_item.model_dump()
        )
        field = education_data.get("field", "").strip()
        degree = education_data.get("degree", "").strip()
        institution = education_data.get("institution", "").strip()
        match_text = f"{field} {degree}".strip()
        if match_text:
            source_text = " ".join(
                part for part in (degree, f"in {field}" if field else "", institution)
                if part
            )
            education_entries.append((match_text.lower(), source_text))

    surface_categories = [
        ([(item.lower(), item) for item in surface_tech], "Technical skills"),
        ([(item.lower(), item) for item in surface_soft], "Soft skills"),
        (cert_entries, "Certifications"),
        (education_entries, "Education"),
    ]

    for entries, source in surface_categories:
        for match_text, snippet in entries:
            for name in all_names:
                # Exact or boundary match to prevent substring collisions (e.g. "java" matching "javascript", ".js" in "next.js")
                if name == match_text or (
                    len(name) > 1 and term_matches_text(name, match_text)
                ):
                    evidence_snippet = snippet
                    if len(evidence_snippet) > 120:
                        evidence_snippet = evidence_snippet[:117] + "..."
                    match_obj = SkillMatch(
                        skill=skill_name,
                        tier=tier,
                        match_type="exact",
                        confidence=1.0,
                        evidence_source=source,
                        evidence_snippet=evidence_snippet,
                    )
                    return "weak", 0.45, match_obj, None

    # 3. Missing
    gap_obj = SkillGap(
        skill=skill_name,
        tier=tier,
        reason=f"{tier.title()} by JD; no direct or semantic evidence found in profile.",
    )
    return "missing", 0.0, None, gap_obj


def sort_roadmap_steps(steps: List[Dict[str, Any]]) -> List[RoadmapStep]:
    """
    Orders roadmap steps using Kahn's topological sort restricted to skills present in the gap set.
    Tie breaking: (priority_tier ASC, skill_name ASC).
    Cycle safe.
    """
    if not steps:
        return []

    step_map = {s["id"]: s for s in steps}
    gap_step_ids = set(step_map.keys())

    # Build in-degree and graph within the gap set
    in_degree: Dict[str, int] = {sid: 0 for sid in gap_step_ids}
    adj: Dict[str, List[str]] = {sid: [] for sid in gap_step_ids}

    for sid, s in step_map.items():
        prereqs = s.get("prerequisites", [])
        for p in prereqs:
            p_step_id = f"step-{p.lower().replace(' ', '-')}"
            if p_step_id in gap_step_ids and p_step_id != sid:
                adj[p_step_id].append(sid)
                in_degree[sid] += 1

    sorted_steps: List[RoadmapStep] = []
    remaining_ids = set(gap_step_ids)

    while remaining_ids:
        # Find all nodes with in_degree == 0 among remaining
        candidates = [sid for sid in remaining_ids if in_degree[sid] == 0]
        if candidates:
            # Deterministic tie break: priority_tier ASC, then skill name ASC
            candidates.sort(
                key=lambda x: (step_map[x]["priority_tier"], step_map[x]["skill"])
            )
            chosen = candidates[0]
        else:
            # Dependency cycle exists among remaining nodes! Deterministically break cycle
            cycle_nodes = list(remaining_ids)
            cycle_nodes.sort(
                key=lambda x: (step_map[x]["priority_tier"], step_map[x]["skill"])
            )
            chosen = cycle_nodes[0]

        remaining_ids.remove(chosen)
        data = step_map[chosen]
        sorted_steps.append(RoadmapStep(**data))

        for neighbor in adj.get(chosen, []):
            if neighbor in in_degree:
                in_degree[neighbor] -= 1

    return sorted_steps


def run_analysis(
    profile: Profile,
    jd: JobDescription,
    completed_roadmap_ids: Optional[List[str]] = None,
    engine=None,
) -> Dict[str, Any]:
    """
    Executes the deterministic 20.1 scoring & evidence matching algorithm.
    """
    if completed_roadmap_ids is None:
        completed_roadmap_ids = []
    completed_set = set(completed_roadmap_ids)

    high_evidence, unique_profile_tech, unique_profile_soft = build_evidence_corpus(
        profile
    )

    # Precedence rule: required skills take precedence over preferred
    req_skills_raw = list(dict.fromkeys(jd.required_skills or []))
    pref_skills_raw = [
        s
        for s in list(dict.fromkeys(jd.preferred_skills or []))
        if s not in req_skills_raw
    ]
    soft_skills_raw = list(dict.fromkeys(jd.soft_skills or []))

    all_tech = list(dict.fromkeys(req_skills_raw + pref_skills_raw))

    strong_matches: List[SkillMatch] = []
    weak_matches: List[SkillMatch] = []
    missing_gaps: List[SkillGap] = []

    req_weights: List[float] = []
    pref_weights: List[float] = []
    soft_weights: List[float] = []
    all_tech_weights: List[float] = []

    raw_roadmap_steps: List[Dict[str, Any]] = []

    # Required skills evaluation
    for s_raw in req_skills_raw:
        status, weight, match_obj, gap_obj = match_skill_evidence(
            s_raw,
            "required",
            high_evidence,
            unique_profile_tech,
            unique_profile_soft,
            profile.certifications or [],
            profile.education or [],
            completed_set,
            engine,
        )
        req_weights.append(weight)
        all_tech_weights.append(weight)
        tax = get_skill_taxonomy_info(s_raw)

        if status == "strong":
            strong_matches.append(match_obj)
        elif status == "weak":
            weak_matches.append(match_obj)
            raw_roadmap_steps.append(
                {
                    "id": f"step-{tax['id']}",
                    "skill": tax["name"],
                    "current_status": "weak",
                    "priority_tier": 2,
                    "estimated_hours": tax.get("estimated_hours", 6),
                    "prerequisites": tax.get("prerequisites", []),
                    "why_it_matters": tax.get(
                        "why_it_matters",
                        f"Required by JD; currently listed without practical project proof.",
                    ),
                    "proof_project": tax.get(
                        "proof_project", f"Build a project demonstrating {tax['name']}."
                    ),
                    "resources": tax.get("resources", []),
                }
            )
        else:
            missing_gaps.append(gap_obj)
            raw_roadmap_steps.append(
                {
                    "id": f"step-{tax['id']}",
                    "skill": tax["name"],
                    "current_status": "missing",
                    "priority_tier": 1,
                    "estimated_hours": tax.get("estimated_hours", 8),
                    "prerequisites": tax.get("prerequisites", []),
                    "why_it_matters": tax.get(
                        "why_it_matters",
                        f"Required by JD; no evidence found in profile.",
                    ),
                    "proof_project": tax.get(
                        "proof_project", f"Build a project implementing {tax['name']}."
                    ),
                    "resources": tax.get("resources", []),
                }
            )

    # Preferred skills evaluation
    for s_raw in pref_skills_raw:
        status, weight, match_obj, gap_obj = match_skill_evidence(
            s_raw,
            "preferred",
            high_evidence,
            unique_profile_tech,
            unique_profile_soft,
            profile.certifications or [],
            profile.education or [],
            completed_set,
            engine,
        )
        pref_weights.append(weight)
        all_tech_weights.append(weight)
        tax = get_skill_taxonomy_info(s_raw)

        if status == "strong":
            strong_matches.append(match_obj)
        elif status == "weak":
            weak_matches.append(match_obj)
            raw_roadmap_steps.append(
                {
                    "id": f"step-{tax['id']}",
                    "skill": tax["name"],
                    "current_status": "weak",
                    "priority_tier": 4,
                    "estimated_hours": tax.get("estimated_hours", 6),
                    "prerequisites": tax.get("prerequisites", []),
                    "why_it_matters": tax.get(
                        "why_it_matters", f"Preferred skill for role differentiator."
                    ),
                    "proof_project": tax.get(
                        "proof_project", f"Build a project showcasing {tax['name']}."
                    ),
                    "resources": tax.get("resources", []),
                }
            )
        else:
            missing_gaps.append(gap_obj)
            raw_roadmap_steps.append(
                {
                    "id": f"step-{tax['id']}",
                    "skill": tax["name"],
                    "current_status": "missing",
                    "priority_tier": 3,
                    "estimated_hours": tax.get("estimated_hours", 6),
                    "prerequisites": tax.get("prerequisites", []),
                    "why_it_matters": tax.get(
                        "why_it_matters",
                        f"Preferred by JD; would elevate candidate profile.",
                    ),
                    "proof_project": tax.get(
                        "proof_project",
                        f"Build a practical demonstration of {tax['name']}.",
                    ),
                    "resources": tax.get("resources", []),
                }
            )

    # Soft skills evaluation
    for s_raw in soft_skills_raw:
        status, weight, match_obj, gap_obj = match_skill_evidence(
            s_raw,
            "soft",
            high_evidence,
            unique_profile_tech,
            unique_profile_soft,
            profile.certifications or [],
            profile.education or [],
            completed_set,
            engine,
        )
        soft_weights.append(weight)
        tax = get_skill_taxonomy_info(s_raw)

        if status == "strong":
            strong_matches.append(match_obj)
        elif status == "weak":
            weak_matches.append(match_obj)
            raw_roadmap_steps.append(
                {
                    "id": f"step-{tax['id']}",
                    "skill": tax["name"],
                    "current_status": "weak",
                    "priority_tier": 4,
                    "estimated_hours": tax.get("estimated_hours", 4),
                    "prerequisites": tax.get("prerequisites", []),
                    "why_it_matters": tax.get(
                        "why_it_matters",
                        f"Key interpersonal skill for engineering teams.",
                    ),
                    "proof_project": tax.get(
                        "proof_project",
                        f"Lead a peer code review or collaborative technical spec for {tax['name']}.",
                    ),
                    "resources": tax.get("resources", []),
                }
            )
        else:
            missing_gaps.append(gap_obj)
            raw_roadmap_steps.append(
                {
                    "id": f"step-{tax['id']}",
                    "skill": tax["name"],
                    "current_status": "missing",
                    "priority_tier": 3,
                    "estimated_hours": tax.get("estimated_hours", 4),
                    "prerequisites": tax.get("prerequisites", []),
                    "why_it_matters": tax.get(
                        "why_it_matters", f"Desired soft skill mentioned in JD."
                    ),
                    "proof_project": tax.get(
                        "proof_project",
                        f"Document and present a project demo highlighting {tax['name']}.",
                    ),
                    "resources": tax.get("resources", []),
                }
            )

    # Total experience months
    total_exp_months = sum(
        (
            e.get("duration_months", 0)
            if isinstance(e, dict)
            else getattr(e, "duration_months", 0)
        )
        for e in (profile.experience or [])
    )

    # 4. Compute JD Compatibility Score
    req_score = (sum(req_weights) / len(req_weights)) if req_weights else 1.0
    pref_score = (sum(pref_weights) / len(pref_weights)) if pref_weights else 0.0

    if soft_skills_raw:
        jd_soft_coverage = sum(soft_weights) / len(soft_skills_raw)
    else:
        jd_soft_coverage = min(1.0, len(unique_profile_soft) / 3.0)

    min_exp = jd.min_experience_months or 0
    exp_fit = 1.0 if min_exp == 0 else min(1.0, total_exp_months / min_exp)
    soft_exp_score = 0.6 * jd_soft_coverage + 0.4 * exp_fit

    if req_skills_raw and pref_skills_raw:
        raw_compat = 100.0 * (
            0.60 * req_score + 0.25 * pref_score + 0.15 * soft_exp_score
        )
    elif req_skills_raw and not pref_skills_raw:
        raw_compat = 100.0 * (0.78 * req_score + 0.22 * soft_exp_score)
    elif not req_skills_raw and pref_skills_raw:
        raw_compat = 100.0 * (0.70 * pref_score + 0.30 * soft_exp_score)
    else:
        raw_compat = 100.0 * soft_exp_score

    # Boundary: blank profile check (requires all pillars to be empty)
    is_blank_profile = (
        len(unique_profile_tech) == 0
        and len(unique_profile_soft) == 0
        and len(profile.projects or []) == 0
        and len(profile.experience or []) == 0
        and len(profile.certifications or []) == 0
        and len(profile.education or []) == 0
    )
    if is_blank_profile and min_exp > 0:
        raw_compat = 0.0

    jd_compatibility_score = round_half_up_1dp(max(0.0, min(100.0, raw_compat)))

    # 5. Compute Overall Job Readiness Score across 6 Pillars
    if all_tech:
        jd_tech_coverage = sum(all_tech_weights) / len(all_tech)
        strong_tech_count = sum(
            1 for m in strong_matches if m.tier in ["required", "preferred"]
        )
        proven_jd_skill_ratio = strong_tech_count / len(all_tech)
    else:
        jd_tech_coverage = min(1.0, len(unique_profile_tech) / 6.0)
        proven_jd_skill_ratio = min(1.0, len(profile.projects or []) / 3.0)

    # Technical Skills (30%)
    raw_p_tech = 100.0 * (
        0.65 * jd_tech_coverage + 0.35 * min(1.0, len(unique_profile_tech) / 8.0)
    )
    p_tech = round_half_up_1dp(max(0.0, min(100.0, raw_p_tech)))

    # Projects Proof (25%)
    raw_p_proj = 100.0 * (
        0.65 * proven_jd_skill_ratio
        + 0.35 * min(1.0, len(profile.projects or []) / 3.0)
    )
    p_proj = round_half_up_1dp(max(0.0, min(100.0, raw_p_proj)))

    # Experience (15%)
    exp_denom = max(3, min_exp)
    exp_boost = 0.3 if len(profile.experience or []) > 0 else 0.0
    raw_p_exp = 100.0 * min(1.0, (total_exp_months / exp_denom) * 0.7 + exp_boost)
    p_exp = round_half_up_1dp(max(0.0, min(100.0, raw_p_exp)))

    # Soft Skills (10%)
    raw_p_soft = 100.0 * (
        0.70 * jd_soft_coverage + 0.30 * min(1.0, len(unique_profile_soft) / 4.0)
    )
    p_soft = round_half_up_1dp(max(0.0, min(100.0, raw_p_soft)))

    # Certifications (10%)
    raw_p_cert = 100.0 * min(1.0, len(profile.certifications or []) / 2.0)
    p_cert = round_half_up_1dp(max(0.0, min(100.0, raw_p_cert)))

    # Education (10%)
    p_edu = 0.0
    if profile.education:
        has_stem = False
        for edu in profile.education:
            ed_dict = edu if isinstance(edu, dict) else edu.dict()
            text_combo = (
                ed_dict.get("degree", "") + " " + ed_dict.get("field", "")
            ).lower()
            if any(k in text_combo for k in STEM_KEYWORDS):
                has_stem = True
                break
        p_edu = 85.0 if has_stem else 60.0
    p_edu = round_half_up_1dp(p_edu)

    if is_blank_profile:
        p_tech = 0.0
        p_proj = 0.0
        p_exp = 0.0
        p_soft = 0.0
        p_cert = 0.0
        p_edu = 0.0

    pillar_scores = PillarScores(
        technical_skills=p_tech,
        projects_proof=p_proj,
        experience=p_exp,
        soft_skills=p_soft,
        certifications=p_cert,
        education=p_edu,
    )

    weighted_readiness = (
        0.30 * p_tech
        + 0.25 * p_proj
        + 0.15 * p_exp
        + 0.10 * p_soft
        + 0.10 * p_cert
        + 0.10 * p_edu
    )
    job_readiness_score = round_half_up_1dp(max(0.0, min(100.0, weighted_readiness)))

    # 6. Compute Application Decision Verdict & Next Best Action
    missing_req_count = sum(1 for g in missing_gaps if g.tier == "required")
    weak_req_count = sum(1 for m in weak_matches if m.tier == "required")

    if (
        jd_compatibility_score >= 75.0
        and job_readiness_score >= 70.0
        and missing_req_count == 0
    ):
        decision_verdict = "Ready to Apply"
    elif jd_compatibility_score >= 50.0 or (
        weak_req_count > 0 and missing_req_count <= 2
    ):
        decision_verdict = "Build Proof First"
    else:
        decision_verdict = "Close Core Gaps First"

    # Sort roadmap
    sorted_roadmap = sort_roadmap_steps(raw_roadmap_steps)

    if sorted_roadmap:
        top_step = sorted_roadmap[0]
        next_best_action = (
            f"Build a proof project for {top_step.skill} ({top_step.why_it_matters})"
        )
    else:
        next_best_action = "Apply now — all core JD requirements have verified proof."

    # Diagnostic summary text
    strong_names = [m.skill for m in strong_matches if m.tier == "required"]
    weak_names = [m.skill for m in weak_matches if m.tier == "required"]
    missing_names = [g.skill for g in missing_gaps if g.tier == "required"]

    summary_parts = []
    if strong_names:
        summary_parts.append(f"Strong foundation in {', '.join(strong_names[:3])}")
    if weak_names:
        summary_parts.append(
            f"{len(weak_names)} required skills ({', '.join(weak_names[:3])}) lack practical project proof"
        )
    if missing_names:
        summary_parts.append(
            f"{len(missing_names)} required skills ({', '.join(missing_names[:3])}) are missing from profile"
        )
    summary_text = (
        ". ".join(summary_parts) + "."
        if summary_parts
        else "Profile analyzed against target job requirements."
    )

    return {
        "jd_compatibility_score": jd_compatibility_score,
        "job_readiness_score": job_readiness_score,
        "pillar_scores": pillar_scores,
        "skill_breakdown": SkillBreakdown(
            strong=strong_matches, weak=weak_matches, missing=missing_gaps
        ),
        "roadmap": sorted_roadmap,
        "completed_roadmap_ids": completed_roadmap_ids,
        "decision_verdict": decision_verdict,
        "next_best_action": next_best_action,
        "summary_text": summary_text,
    }
