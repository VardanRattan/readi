export interface ProjectItem {
  title: string;
  description: string;
  tech_stack: string[];
  url?: string;
}

export interface CertItem {
  name: string;
  issuer: string;
  year?: string;
}

export interface EduItem {
  degree: string;
  institution: string;
  field: string;
  graduation_year?: string;
  gpa?: string;
}

export interface ExpItem {
  role: string;
  company: string;
  duration_months: number;
  highlights: string[];
}

export interface Profile {
  id: string;
  full_name: string;
  headline: string;
  email?: string | null;
  is_preset: boolean;
  technical_skills: string[];
  soft_skills: string[];
  projects: ProjectItem[];
  certifications: CertItem[];
  education: EduItem[];
  experience: ExpItem[];
  raw_resume_text?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileDraft {
  full_name: string;
  headline: string;
  email?: string | null;
  technical_skills: string[];
  soft_skills: string[];
  projects: ProjectItem[];
  certifications: CertItem[];
  education: EduItem[];
  experience: ExpItem[];
}

export interface ResumeParseOut {
  raw_text: string;
  extracted_profile: ProfileDraft;
  parser_warnings: string[];
}

export interface JobDescription {
  id: string;
  title: string;
  company: string;
  level: string;
  raw_text: string;
  required_skills: string[];
  preferred_skills: string[];
  soft_skills: string[];
  min_experience_months: number;
  education_requirement: string;
  is_preset: boolean;
  created_at: string;
}

export interface PillarScores {
  technical_skills: number;
  projects_proof: number;
  experience: number;
  soft_skills: number;
  certifications: number;
  education: number;
}

export interface SkillMatch {
  skill: string;
  tier: "required" | "preferred" | "soft";
  match_type: "exact" | "alias" | "semantic" | "simulator";
  confidence: number;
  evidence_source: string;
  evidence_snippet: string;
}

export interface SkillGap {
  skill: string;
  tier: "required" | "preferred" | "soft";
  reason: string;
}

export interface SkillBreakdown {
  strong: SkillMatch[];
  weak: SkillMatch[];
  missing: SkillGap[];
}

export interface ResourceItem {
  title: string;
  url: string;
}

export interface RoadmapStep {
  id: string;
  skill: string;
  current_status: "weak" | "missing";
  priority_tier: number;
  estimated_hours: number;
  prerequisites: string[];
  why_it_matters: string;
  proof_project: string;
  resources: ResourceItem[];
}

export interface Analysis {
  id: string;
  profile_id: string;
  jd_id: string;
  profile_name: string;
  jd_title: string;
  jd_company: string;
  jd_compatibility_score: number;
  job_readiness_score: number;
  simulated_jd_compatibility_score: number;
  simulated_job_readiness_score: number;
  decision_verdict:
    "Ready to Apply" | "Build Proof First" | "Close Core Gaps First" | string;
  simulated_decision_verdict: string;
  next_best_action: string;
  pillar_scores: PillarScores;
  simulated_pillar_scores: PillarScores;
  skill_breakdown: SkillBreakdown;
  roadmap: RoadmapStep[];
  completed_roadmap_ids: string[];
  summary_text: string;
  coaching_status: "disabled" | "pending" | "enhanced" | "fallback" | string;
  engine_mode: "fastembed_cpu" | "tfidf_fallback" | string;
  created_at: string;
}

export interface AnalysisSummary {
  id: string;
  profile_id: string;
  profile_name: string;
  jd_id: string;
  jd_title: string;
  jd_company: string;
  jd_level: string;
  jd_compatibility_score: number;
  job_readiness_score: number;
  decision_verdict: string;
  missing_count: number;
  weak_count: number;
  strong_count: number;
  top_required_gaps: string[];
  top_required_strengths: string[];
  created_at: string;
}

export interface SimulatorOut {
  analysis_id: string;
  completed_roadmap_ids: string[];
  simulated_jd_compatibility_score: number;
  simulated_job_readiness_score: number;
  simulated_pillar_scores: PillarScores;
  simulated_decision_verdict: string;
}

export interface HealthResponse {
  status: string;
  engine_mode: string;
  embedding_model: string;
  ollama_enabled: boolean;
  ollama_ready: boolean;
  ollama_model: string;
  taxonomy_skills: number;
}

export interface TaxonomySkill {
  id: string;
  name: string;
  category: string;
  aliases: string[];
}
