import re
from typing import Dict, List, Any, Tuple
from app.services.resume_parser import extract_canonical_skill_ids


def extract_experience_months(text: str) -> int:
    """
    Extracts minimum experience requirements in months from JD text.
    """
    text_lower = text.lower()

    # Check for months e.g. "2 months", "3-6 months"
    month_match = re.search(r"(\d+)\s*(?:\+|-|\sto\s\d+)?\s*months?", text_lower)
    if month_match:
        try:
            return int(month_match.group(1))
        except ValueError:
            pass

    # Check for years e.g. "1 year", "2+ years", "3-5 years"
    year_match = re.search(r"(\d+)\s*(?:\+|-|\sto\s\d+)?\s*years?", text_lower)
    if year_match:
        try:
            return int(year_match.group(1)) * 12
        except ValueError:
            pass

    return 0


def extract_canonical_skills(text: str) -> Tuple[List[str], List[str]]:
    """
    Finds skills from text and returns canonical skill IDs for (tech_skills, soft_skills).
    """
    return extract_canonical_skill_ids(text)


def parse_job_description(
    raw_text: str, title: str = "", company: str = "", level: str = "entry"
) -> Dict[str, Any]:
    """
    Deterministic section & skill extractor for JDs.
    Splits into required_skills, preferred_skills, soft_skills, min_experience_months.
    """
    lines = raw_text.split("\n")
    required_lines = []
    preferred_lines = []
    soft_lines = []
    general_lines = []

    current_bucket = "general"

    for line in lines:
        line_clean = line.strip()
        if not line_clean:
            continue
        lower_line = line_clean.lower()

        # Section detection (restricted to heading lines to prevent prose like "required plus" from flipping buckets)
        is_heading_line = (
            line_clean.endswith(":")
            or len(line_clean.split()) <= 6
            or line_clean.isupper()
            or line_clean.startswith(("#", "==", "--"))
        )

        if is_heading_line and any(
            re.search(rf"\b{kw}\b", lower_line)
            for kw in [
                "preferred",
                "nice to have",
                "good to have",
                "desired qualifications",
                "bonus",
                "pluses",
            ]
        ):
            current_bucket = "preferred"
            preferred_lines.append(line_clean)
        elif is_heading_line and any(
            re.search(rf"\b{kw}\b", lower_line)
            for kw in [
                "required",
                "must have",
                "minimum qualifications",
                "requirements",
                "core skills",
                "what you'll need",
                "what you will need",
                "qualifications",
            ]
        ):
            current_bucket = "required"
            required_lines.append(line_clean)
        elif is_heading_line and any(
            re.search(rf"\b{kw}\b", lower_line)
            for kw in ["soft skills", "interpersonal", "core competencies"]
        ):
            current_bucket = "soft"
            soft_lines.append(line_clean)
        else:
            if current_bucket == "preferred":
                preferred_lines.append(line_clean)
            elif current_bucket == "required":
                required_lines.append(line_clean)
            elif current_bucket == "soft":
                soft_lines.append(line_clean)
            else:
                general_lines.append(line_clean)

    req_text = "\n".join(required_lines)
    pref_text = "\n".join(preferred_lines)
    gen_bucket_text = "\n".join(general_lines)
    all_text = raw_text

    req_tech, req_soft = extract_canonical_skills(req_text)
    pref_tech, pref_soft = extract_canonical_skills(pref_text)
    gen_bucket_tech, _ = extract_canonical_skills(gen_bucket_text)
    gen_tech, gen_soft = extract_canonical_skills(all_text)

    # Promote unheaded intro/general technical skills when no explicit required technical skills were found
    if not req_tech:
        candidates = gen_bucket_tech if gen_bucket_tech else gen_tech
        req_tech = [s for s in candidates if s not in pref_tech]

    # Precedence rule: If a skill appears in both required and preferred, REQUIRED wins!
    required_skills = list(dict.fromkeys(req_tech))
    preferred_skills = [s for s in pref_tech if s not in required_skills]

    # Deduplicate soft skills
    soft_skills = list(dict.fromkeys(req_soft + pref_soft + gen_soft))

    min_exp_months = extract_experience_months(all_text)

    # Education requirement heuristic
    edu_req = ""
    for kw in [
        "bachelor's",
        "bachelors",
        "master's",
        "masters",
        "phd",
        "degree in cs",
        "computer science or related",
    ]:
        if kw in all_text.lower():
            edu_req = "Bachelor's in CS or related"
            break

    return {
        "title": title or "Target Role",
        "company": company or "Target Company",
        "level": level,
        "raw_text": raw_text,
        "required_skills": required_skills,
        "preferred_skills": preferred_skills,
        "soft_skills": soft_skills,
        "min_experience_months": min_exp_months,
        "education_requirement": edu_req,
    }
