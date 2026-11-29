import json
import re
import os
from typing import Tuple, List, Dict, Any, Optional
from app.models import ProfileDraft, ProjectItem, CertItem, EduItem, ExpItem

TAXONOMY_PATH = os.path.join(
    os.path.dirname(__file__), "..", "data", "skills_taxonomy.json"
)


def load_taxonomy() -> Dict[str, Any]:
    try:
        with open(TAXONOMY_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"skills": []}


TAXONOMY = load_taxonomy()


def normalize_skill(skill_str: str) -> Optional[Dict[str, Any]]:
    """
    Matches a skill string to a canonical taxonomy entry by exact ID, name, or alias.
    """
    clean = skill_str.strip().lower()
    for s in TAXONOMY.get("skills", []):
        if s["id"] == clean or s["name"].lower() == clean:
            return s
        for alias in s.get("aliases", []):
            if alias.lower() == clean:
                return s
    return None


def term_matches_text(term: str, text_lower: str) -> bool:
    """Checks whether a skill name or alias appears as a standalone token in lowercase text."""
    clean = term.strip().lower()
    if not clean:
        return False
    # Disallow preceding dot/alnum (blocks '.js' inside 'next.js'/'node.js') and trailing alnum/'+'/#'
    pattern = rf"(?<![a-z0-9_.]){re.escape(clean)}(?![a-z0-9_+#])"
    return bool(re.search(pattern, text_lower))


def _skill_matches_text(skill_entry: Dict[str, Any], text_lower: str) -> bool:
    terms = [skill_entry["id"].replace("-", " "), skill_entry["name"].lower()] + [
        a.lower() for a in skill_entry.get("aliases", [])
    ]
    return any(term_matches_text(t, text_lower) for t in terms)


def extract_canonical_skill_ids(text: str) -> Tuple[List[str], List[str]]:
    """
    Extracts canonical technical and soft skill IDs deterministically using the taxonomy.
    """
    text_lower = text.lower()
    tech_ids: List[str] = []
    soft_ids: List[str] = []

    for s in TAXONOMY.get("skills", []):
        if _skill_matches_text(s, text_lower):
            sid = s["id"]
            if s.get("category") == "soft":
                if sid not in soft_ids:
                    soft_ids.append(sid)
            elif sid not in tech_ids:
                tech_ids.append(sid)

    return tech_ids, soft_ids


def extract_skills_from_text(text: str) -> Tuple[List[str], List[str]]:
    """
    Extracts technical and soft skill display names deterministically using the taxonomy.
    """
    text_lower = text.lower()
    tech_skills = []
    soft_skills = []

    for s in TAXONOMY.get("skills", []):
        if _skill_matches_text(s, text_lower):
            if s.get("category") == "soft":
                if s["name"] not in soft_skills:
                    soft_skills.append(s["name"])
            elif s["name"] not in tech_skills:
                tech_skills.append(s["name"])

    return tech_skills, soft_skills


def split_into_sections(raw_text: str) -> Dict[str, str]:
    """
    Splits resume text into labeled sections based on standard headings.
    """
    section_patterns = {
        "education": r"(?:education|academic background|academics)",
        "experience": r"(?:work experience|professional experience|experience|employment history|internships?)",
        "projects": r"(?:projects|technical projects|academic projects|personal projects)",
        "skills": r"(?:technical skills|skills & expertise|skills|competencies|technologies)",
        "certifications": r"(?:certifications?|licenses|courses)",
    }

    # Identify lines matching section headings
    lines = raw_text.split("\n")
    sections: Dict[str, List[str]] = {"header": []}
    current_section = "header"

    for line in lines:
        line_strip = line.strip()
        if not line_strip:
            continue

        matched_section = None
        clean_heading = re.sub(r"[:\-\#\*\=]", "", line_strip).strip().lower()

        # Check if line looks like a section header (short line matching header keyword)
        if len(clean_heading.split()) <= 4:
            for sec_name, pattern in section_patterns.items():
                if re.fullmatch(pattern, clean_heading):
                    matched_section = sec_name
                    break

        if matched_section:
            current_section = matched_section
            if current_section not in sections:
                sections[current_section] = []
        else:
            sections[current_section].append(line_strip)

    return {k: "\n".join(v) for k, v in sections.items()}


def parse_resume_text(raw_text: str) -> Tuple[ProfileDraft, List[str]]:
    """
    Parses plain text resume into structured ProfileDraft.
    """
    warnings: List[str] = []
    lines = [line.strip() for line in raw_text.split("\n") if line.strip()]

    if not lines:
        warnings.append("Resume text is empty.")
        return ProfileDraft(), warnings

    full_name = lines[0]
    headline = ""
    # Remove obvious noise from name if first line is generic
    if any(h in full_name.lower() for h in ["resume", "curriculum vitae", "profile"]):
        if len(lines) > 1:
            full_name = lines[1]
            headline = lines[2] if len(lines) > 2 else ""
    elif len(lines) > 1 and len(lines[1]) < 80:
        headline = lines[1]

    email_match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", raw_text)
    email = email_match.group(0) if email_match else None

    sections = split_into_sections(raw_text)

    # Extract skills
    tech_skills, soft_skills = extract_skills_from_text(raw_text)

    # Extract projects
    projects: List[ProjectItem] = []
    if "projects" in sections and sections["projects"].strip():
        proj_lines = sections["projects"].split("\n")
        curr_title = ""
        curr_desc_lines = []
        for pline in proj_lines:
            pline_str = pline.strip()
            if not pline_str:
                continue
            is_bullet = pline_str.startswith(("-", "*", "•"))
            clean_line = pline_str.lstrip("-*• ").strip()

            # Detect if this line represents a new project title
            is_new_title = False
            if not curr_title:
                is_new_title = True
            elif clean_line.endswith(":"):
                is_new_title = True
            elif (
                not is_bullet
                and curr_desc_lines
                and (
                    ("(" in clean_line and ")" in clean_line)
                    or " — " in clean_line
                    or " - " in clean_line
                )
            ):
                is_new_title = True

            if is_new_title:
                if curr_title:
                    p_text = " ".join(curr_desc_lines)
                    p_tech, _ = extract_skills_from_text(curr_title + " " + p_text)
                    projects.append(
                        ProjectItem(
                            title=curr_title.rstrip(":"),
                            description=p_text or curr_title.rstrip(":"),
                            tech_stack=p_tech,
                        )
                    )
                curr_title = clean_line.rstrip(":")
                curr_desc_lines = []
            else:
                curr_desc_lines.append(clean_line)

        if curr_title:
            p_text = " ".join(curr_desc_lines)
            p_tech, _ = extract_skills_from_text(curr_title + " " + p_text)
            projects.append(
                ProjectItem(
                    title=curr_title.rstrip(":"),
                    description=p_text or curr_title.rstrip(":"),
                    tech_stack=p_tech,
                )
            )

    # Extract experience
    def _extract_duration_months(header_text: str) -> int:
        m_match = re.search(
            r"(\d+)\s*(?:months?|mos?)\b", header_text, flags=re.IGNORECASE
        )
        if m_match:
            return int(m_match.group(1))
        y_match = re.search(
            r"(\d+)\s*(?:years?|yrs?)\b", header_text, flags=re.IGNORECASE
        )
        if y_match:
            return int(y_match.group(1)) * 12
        return 3

    def _split_role_company(header_line: str) -> Tuple[str, str]:
        cleaned = re.sub(
            r"\(\s*\d+\s*(?:months?|mos?|years?|yrs?)\s*\)",
            "",
            header_line,
            flags=re.IGNORECASE,
        ).strip()
        parts = re.split(
            r"\s+(?:at|@|\||—|–|·|\?)\s+|\s+-\s+",
            cleaned,
            maxsplit=1,
            flags=re.IGNORECASE,
        )
        if len(parts) == 2:
            left, right = parts[0].strip(), parts[1].strip()
            role_kw = re.compile(
                r"\b(intern|engineer|developer|analyst|scientist|architect|manager|lead|consultant|specialist|associate)\b",
                re.IGNORECASE,
            )
            # Handle "Company | Role" ordering vs "Role at Company" ordering
            if " at " not in cleaned.lower() and " @ " not in cleaned.lower():
                if role_kw.search(right) and not role_kw.search(left):
                    return right, left
            return left, right
        return cleaned, "Company"

    experience: List[ExpItem] = []
    if "experience" in sections and sections["experience"].strip():
        exp_lines = sections["experience"].split("\n")
        curr_role = ""
        curr_company = "Company"
        curr_highlights: List[str] = []
        months = 3
        exp_header_re = re.compile(
            r"(?:\b(?:intern|engineer|developer|analyst|scientist|architect|manager|lead)\b.*(?:\||@|\bat\b|\bmonths?\b|\byears?\b|·|-))|(?:\(\s*\d+\s*(?:months?|mos?|years?|yrs?)\s*\))",
            re.IGNORECASE,
        )
        for eline in exp_lines:
            eline_s = eline.strip()
            if not eline_s:
                continue
            is_bullet = eline_s.startswith(("-", "*", "•", "·"))
            clean_el = eline_s.lstrip("-*•· ").strip()

            if is_bullet:
                curr_highlights.append(clean_el)
            elif not curr_role:
                months = _extract_duration_months(clean_el)
                curr_role, curr_company = _split_role_company(clean_el)
            elif (
                curr_highlights
                and exp_header_re.search(clean_el)
                and len(clean_el) < 100
            ):
                experience.append(
                    ExpItem(
                        role=curr_role,
                        company=curr_company,
                        duration_months=months,
                        highlights=curr_highlights,
                    )
                )
                months = _extract_duration_months(clean_el)
                curr_role, curr_company = _split_role_company(clean_el)
                curr_highlights = []
            else:
                # Wrapped highlight continuation or unbulleted highlight line
                if curr_highlights and not curr_highlights[-1].endswith(
                    (".", "!", "?")
                ):
                    curr_highlights[-1] = f"{curr_highlights[-1]} {clean_el}"
                else:
                    curr_highlights.append(clean_el)
        if curr_role:
            experience.append(
                ExpItem(
                    role=curr_role,
                    company=curr_company,
                    duration_months=months,
                    highlights=curr_highlights,
                )
            )

    # Extract education (supports single- and multi-degree sections)
    def _parse_single_edu_entry(block_text: str) -> EduItem:
        degree = "Degree"
        degree_candidates = [
            ("B.Tech", r"(?<![a-z0-9])b\.?tech(?![a-z0-9])"),
            ("B.E", r"(?<![a-z0-9])b\.?e\.?(?![a-z0-9])"),
            ("B.S", r"(?<![a-z0-9])b\.?s\.?(?![a-z0-9])"),
            ("Bachelor", r"\bbachelor(?:'s)?\b"),
            ("M.Tech", r"(?<![a-z0-9])m\.?tech(?![a-z0-9])"),
            ("M.S", r"(?<![a-z0-9])m\.?s\.?(?![a-z0-9])"),
            ("Master", r"\bmaster(?:'s)?\b"),
            ("BCA", r"\bbca\b"),
            ("MCA", r"\bmca\b"),
            ("PhD", r"(?<![a-z0-9])ph\.?d\.?(?![a-z0-9])"),
        ]
        block_lower = block_text.lower()
        for label, pat in degree_candidates:
            if re.search(pat, block_lower):
                degree = label
                break

        field = "Computer Science"
        field_candidates = [
            "Data Science & Artificial Intelligence",
            "Data Science & AI",
            "Data Science",
            "Artificial Intelligence",
            "Machine Learning",
            "Computer Science and Engineering",
            "Computer Science",
            "Software Engineering",
            "Information Technology",
            "Electrical Engineering",
            "Electronics",
        ]
        matched_field = False
        for fc in field_candidates:
            if fc.lower() in block_lower:
                field = fc
                matched_field = True
                break
        if not matched_field:
            in_match = re.search(
                r"\bin\s+([A-Za-z &]+?)(?:\s*\(|\s*\||$|\n)",
                block_text,
                flags=re.IGNORECASE,
            )
            if in_match:
                field = in_match.group(1).strip()

        years = re.findall(r"\b(20\d{2}|19\d{2})\b", block_text)
        graduation_year = years[-1] if years else "2025"

        gpa_match = re.search(r"gpa[:\s]+([0-9]+(?:\.[0-9]+)?)", block_lower)
        gpa = gpa_match.group(1) if gpa_match else ""

        institution = "University"
        for line in block_text.split("\n"):
            line_s = line.strip()
            has_inst_kw = any(
                term in line_s.lower()
                for term in ["university", "college", "institute", "school", "academy"]
            )
            sep_match = re.split(
                r"\s*(?:\||·|\?|—|–|\s-\s+(?:B\.|M\.|Bachelor|Master|PhD))",
                line_s,
                maxsplit=1,
            )
            if has_inst_kw:
                inst_part = sep_match[0].strip()
                institution = inst_part or line_s
                break
            elif len(sep_match) == 2 and sep_match[0].strip():
                candidate_inst = sep_match[0].strip()
                # Avoid picking a degree string itself as the institution
                if not any(
                    re.search(pat, candidate_inst.lower())
                    for _, pat in degree_candidates
                ):
                    institution = candidate_inst
                    break

        return EduItem(
            degree=degree,
            institution=institution,
            field=field,
            graduation_year=graduation_year,
            gpa=gpa,
        )

    education: List[EduItem] = []
    if "education" in sections and sections["education"].strip():
        edu_lines = [l.strip() for l in sections["education"].split("\n") if l.strip()]
        degree_line_re = re.compile(
            r"(?<![a-z0-9])(?:b\.?tech|b\.?e\.?|b\.?s\.?|bachelor(?:'s)?|m\.?tech|m\.?s\.?|master(?:'s)?|bca|mca|ph\.?d\.?)(?![a-z0-9])",
            re.IGNORECASE,
        )
        groups: List[List[str]] = []
        current_group: List[str] = []
        current_has_degree = False
        for eline in edu_lines:
            line_has_degree = bool(degree_line_re.search(eline))
            if current_group and current_has_degree and line_has_degree:
                groups.append(current_group)
                current_group = [eline]
                current_has_degree = True
            else:
                current_group.append(eline)
                if line_has_degree:
                    current_has_degree = True
        if current_group:
            groups.append(current_group)

        for grp in groups:
            education.append(_parse_single_edu_entry("\n".join(grp)))

    # Extract certifications
    certifications: List[CertItem] = []
    if "certifications" in sections and sections["certifications"].strip():
        cert_lines = [
            l.strip() for l in sections["certifications"].split("\n") if l.strip()
        ]
        ci = 0
        while ci < len(cert_lines):
            cline = cert_lines[ci].lstrip("-*• ").strip()
            # If line is just "Coursera:" or "Udemy:" etc, pair with following line
            if cline.endswith(":") and ci + 1 < len(cert_lines):
                issuer = cline.rstrip(":")
                name = cert_lines[ci + 1].lstrip("-*• ").strip()
                certifications.append(CertItem(name=name, issuer=issuer, year=""))
                ci += 2
                continue
            elif ":" in cline:
                parts = cline.split(":", 1)
                issuer = parts[0].strip()
                name = parts[1].strip()
                certifications.append(CertItem(name=name, issuer=issuer, year=""))
            else:
                certifications.append(CertItem(name=cline, issuer="Online", year=""))
            ci += 1

    draft = ProfileDraft(
        full_name=full_name,
        headline=headline,
        email=email,
        technical_skills=tech_skills,
        soft_skills=soft_skills,
        projects=projects,
        certifications=certifications,
        education=education,
        experience=experience,
    )

    return draft, warnings


def parse_resume_file(
    file_bytes: bytes, filename: str
) -> Tuple[ProfileDraft, str, List[str]]:
    """
    Parses a PDF or TXT resume using PyMuPDF or plain text decoding.
    """
    warnings: List[str] = []
    raw_text = ""

    ext = os.path.splitext(filename)[1].lower()
    if ext == ".txt":
        try:
            raw_text = file_bytes.decode("utf-8")
        except UnicodeDecodeError:
            raw_text = file_bytes.decode("latin-1", errors="ignore")
    elif ext == ".pdf":
        try:
            import pymupdf

            doc = pymupdf.open(stream=file_bytes, filetype="pdf")
            blocks_text = []
            for page in doc:
                blocks = page.get_text("blocks", sort=True)
                for b in blocks:
                    # b: (x0, y0, x1, y1, "text", block_no, block_type)
                    if b[6] == 0:  # text block
                        blocks_text.append(b[4])
            raw_text = "\n".join(blocks_text)
            doc.close()
        except Exception as e:
            warnings.append(f"Failed to parse PDF: {str(e)}")
            return ProfileDraft(), "", warnings
    else:
        warnings.append(f"Unsupported file format: {ext}")
        return ProfileDraft(), "", warnings

    if len(raw_text.strip()) < 50:
        warnings.append(
            "Scanned or image-based PDF detected; please paste resume text or fill fields manually."
        )
        return ProfileDraft(), raw_text, warnings

    draft, parse_warnings = parse_resume_text(raw_text)
    warnings.extend(parse_warnings)
    return draft, raw_text, warnings
