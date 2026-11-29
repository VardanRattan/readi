import json
import logging
from typing import Dict, Any, List, Optional
import httpx
from app.config import settings

logger = logging.getLogger(__name__)


async def polish_analysis_with_ollama(
    profile_name: str,
    project_titles: List[str],
    jd_title: str,
    jd_company: str,
    summary_text: str,
    roadmap_steps: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Calls local Ollama strictly for presentation polish.
    Never alters scores, verdicts, or skill classifications.
    Returns: {"coaching_status": "enhanced" | "fallback", "summary_text": str, "roadmap": List[Dict]}
    """
    if not settings.ENABLE_OLLAMA_COACH:
        return {
            "coaching_status": "disabled",
            "summary_text": summary_text,
            "roadmap": roadmap_steps,
        }

    # Prepare compact prompt for fast response
    steps_input = [
        {
            "id": s["id"],
            "skill": s["skill"],
            "status": s["current_status"],
            "why_it_matters": s["why_it_matters"],
            "proof_project": s["proof_project"],
        }
        for s in roadmap_steps[
            :3
        ]  # focus on top 3 highest-impact steps for fast valid JSON
    ]

    prompt = f"""You are an executive tech career coach. Provide friendly, personalized presentation polish for this student evaluation.
Do NOT change any technical facts or requirements. Tailor the advice to reference the student's background projects if relevant.

Student: {profile_name}
Existing Projects: {", ".join(project_titles) if project_titles else "None listed"}
Target Job: {jd_title} at {jd_company}
Current Summary: {summary_text}
Roadmap Steps:
{json.dumps(steps_input, indent=2)}

Respond with ONLY valid JSON with this exact schema:
{{
  "polished_summary": "1-2 sentence encouraging and clear evaluation summary",
  "polished_steps": [
    {{
      "id": "matching step id",
      "why_it_matters": "clear 1-sentence explanation why this gap matters for this role",
      "proof_project": "concrete 1-sentence mini-project description customized to the candidate"
    }}
  ]
}}"""

    # Check available models in Ollama (prefer qwen2.5:3b, then qwen2.5:1.5b)
    target_model = settings.OLLAMA_MODEL
    try:
        async with httpx.AsyncClient(timeout=25.0, trust_env=False) as client:
            # Check tags to confirm model availability
            tags_resp = await client.get(
                f"{settings.OLLAMA_BASE_URL}/api/tags", timeout=3.0
            )
            if tags_resp.status_code == 200:
                available_models = [
                    m["name"].split(":")[0] for m in tags_resp.json().get("models", [])
                ]
                if "qwen2.5" in available_models or any(
                    "qwen" in m for m in available_models
                ):
                    # Pick best available
                    all_names = [m["name"] for m in tags_resp.json().get("models", [])]
                    if target_model not in all_names:
                        target_model = all_names[0]

            payload = {
                "model": target_model,
                "prompt": prompt,
                "stream": False,
                "format": "json",
                "keep_alive": "60m",
                "options": {
                    "num_ctx": 2048,
                    "num_predict": 400,
                    "temperature": 0.4,
                },
            }

            resp = await client.post(
                f"{settings.OLLAMA_BASE_URL}/api/generate",
                json=payload,
                timeout=20.0,
            )

            if resp.status_code == 200:
                data = resp.json()
                raw_response = data.get("response", "")
                parsed = json.loads(raw_response)

                polished_summary = parsed.get("polished_summary", summary_text)
                step_overrides = {
                    s["id"]: s for s in parsed.get("polished_steps", []) if "id" in s
                }

                updated_roadmap = []
                for s in roadmap_steps:
                    s_copy = dict(s)
                    if s["id"] in step_overrides:
                        override = step_overrides[s["id"]]
                        if override.get("why_it_matters"):
                            s_copy["why_it_matters"] = override["why_it_matters"]
                        if override.get("proof_project"):
                            s_copy["proof_project"] = override["proof_project"]
                    updated_roadmap.append(s_copy)

                return {
                    "coaching_status": "enhanced",
                    "summary_text": polished_summary,
                    "roadmap": updated_roadmap,
                }
    except Exception as e:
        logger.warning(
            f"Ollama coach presentation polish failed ({repr(e)}). Gracefully falling back."
        )

    return {
        "coaching_status": "fallback",
        "summary_text": summary_text,
        "roadmap": roadmap_steps,
    }
