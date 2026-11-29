"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { api } from "@/lib/api";
import { JobDescription } from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { ShieldCheck, CheckCircle2, AlertTriangle } from "lucide-react";

export default function AnalyzePage() {
  const router = useRouter();
  const {
    profiles,
    activeProfileId,
    activeProfile,
    setActiveProfileId,
    showToast,
  } = useWorkspace();

  const [presetJds, setPresetJds] = useState<JobDescription[]>([]);
  const [selectedJdId, setSelectedJdId] = useState<string>("");
  const [useCustomJd, setUseCustomJd] = useState<boolean>(false);

  // Custom JD Form fields
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [level, setLevel] = useState("entry");
  const [rawText, setRawText] = useState("");

  // In-flight submission state & banner
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [jdLoadError, setJdLoadError] = useState<string | null>(null);

  const LOADING_STEPS = [
    "Parsing JD requirements & competencies...",
    "Matching resume & project evidence...",
    "Computing compatibility & readiness scores...",
    "Synthesizing prioritized roadmap...",
  ];

  useEffect(() => {
    if (!isSubmitting) {
      setLoadingStepIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadingStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 800);
    return () => clearInterval(interval);
  }, [isSubmitting, LOADING_STEPS.length]);

  // Load preset JDs
  const loadJds = async () => {
    setJdLoadError(null);
    try {
      const data = await api.getJds();
      setPresetJds(data);
      if (data.length > 0) {
        setSelectedJdId((prev) => (prev ? prev : data[0].id));
      }
    } catch (err: unknown) {
      console.error("Failed to fetch JDs:", err);
      setJdLoadError(
        err instanceof Error ? err.message : "Failed to load job descriptions",
      );
    }
  };

  useEffect(() => {
    let active = true;
    async function fetchJds() {
      try {
        const data = await api.getJds();
        if (!active) return;
        setPresetJds(data);
        if (data.length > 0) {
          setSelectedJdId((prev) => (prev ? prev : data[0].id));
        }
      } catch (err: unknown) {
        if (!active) return;
        console.error("Failed to fetch JDs:", err);
        setJdLoadError(
          err instanceof Error
            ? err.message
            : "Failed to load job descriptions",
        );
      }
    }
    fetchJds();
    return () => {
      active = false;
    };
  }, []);

  const selectedPreset = presetJds.find((j) => j.id === selectedJdId);

  // Handle Analysis Run
  const handleAnalyze = async () => {
    if (!activeProfile) {
      showToast("Please select a candidate profile first", "error");
      return;
    }

    setErrorBanner(null);

    // Validation
    if (useCustomJd) {
      const trimmedTitle = title.trim();
      const trimmedRaw = rawText.trim();
      if (trimmedTitle.length < 2 || trimmedTitle.length > 120) {
        setErrorBanner("Target job title must be between 2 and 120 characters");
        return;
      }
      if (trimmedRaw.length < 50 || trimmedRaw.length > 15000) {
        setErrorBanner(
          "Job description text must be between 50 and 15,000 characters",
        );
        return;
      }
    } else if (!selectedJdId) {
      setErrorBanner("Please select a target job description preset");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = useCustomJd
        ? {
            profile_id: activeProfile.id,
            jd_input: {
              title: title.trim(),
              company: company.trim() || "Target Company",
              level,
              raw_text: rawText.trim(),
            },
          }
        : {
            profile_id: activeProfile.id,
            jd_id: selectedJdId,
          };

      const analysis = await api.createAnalysis(payload);
      router.push(`/analysis/${analysis.id}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Analysis failed";
      setErrorBanner(msg);
      setIsSubmitting(false);
    }
  };

  const hasZeroEvidence =
    (activeProfile?.technical_skills?.length || 0) === 0 &&
    (activeProfile?.projects?.length || 0) === 0 &&
    (activeProfile?.experience?.length || 0) === 0;

  return (
    <div className="screen analyze-screen pb-12">
      <div className="analyze-header">
        <div>
          <h1 className="page-title">Find your fit.</h1>
          <p className="page-description">
            Choose a role and Readi will compare its requirements with the
            skills and evidence in your profile.
          </p>
        </div>
        <div className="step-indicator">
          <span>01</span> PROFILE <i /> <span className="current">02</span> ROLE
          <i /> <span>03</span> REVIEW
        </div>
      </div>

      {errorBanner && (
        <StatusBanner
          type="error"
          message={errorBanner}
          onDismiss={() => setErrorBanner(null)}
        />
      )}

      {/* 2-Column Desktop Grid (12 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (4 cols) — Candidate Profile Snapshot */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[rgba(28,25,23,0.08)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#78716c]">
                Candidate Profile
              </span>
              <Link
                href="/profile"
                className="text-xs font-semibold text-[#2f5d50] hover:underline"
              >
                Edit / Clone
              </Link>
            </div>

            {activeProfile ? (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#1c1917]">
                      {activeProfile.full_name}
                    </h3>
                    <Badge
                      variant={activeProfile.is_preset ? "strong" : "neutral"}
                      className="text-[10px]"
                    >
                      {activeProfile.is_preset ? "Preset" : "Custom"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#57534e] mt-0.5">
                    {activeProfile.headline || "Early-Career Candidate"}
                  </p>
                </div>

                {hasZeroEvidence && (
                  <div className="p-3 bg-[#fee2e2]/70 border border-[#b91c1c]/20 rounded-xl text-xs text-[#991b1b] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#b91c1c] shrink-0 mt-0.5" />
                    <span>
                      Profile has 0 listed skills and 0 projects. Add skills on
                      the Profile page for accurate scoring.
                    </span>
                  </div>
                )}

                {/* Pillar Counts */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-[#f8f6f1] p-3 rounded-xl border border-[rgba(28,25,23,0.08)]">
                  <div>
                    <span className="text-[11px] text-[#78716c] block">
                      Technical Skills
                    </span>
                    <strong className="text-[#1c1917] font-mono">
                      {(activeProfile.technical_skills || []).length}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#78716c] block">
                      Projects
                    </span>
                    <strong className="text-[#1c1917] font-mono">
                      {(activeProfile.projects || []).length}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#78716c] block">
                      Experience
                    </span>
                    <strong className="text-[#1c1917] font-mono">
                      {(activeProfile.experience || []).length} roles
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#78716c] block">
                      Education
                    </span>
                    <strong className="text-[#1c1917] font-mono">
                      {(activeProfile.education || []).length > 0
                        ? "Provided"
                        : "None"}
                    </strong>
                  </div>
                </div>

                {/* Persona Switcher Quick Select */}
                <div>
                  <label
                    htmlFor="analyze-candidate-select"
                    className="text-[11px] font-semibold text-[#78716c] uppercase tracking-wider block mb-1"
                  >
                    Switch Candidate
                  </label>
                  <select
                    id="analyze-candidate-select"
                    value={activeProfileId}
                    onChange={(e) => setActiveProfileId(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] cursor-pointer"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.is_preset ? "Preset" : "Custom"})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-[#78716c]">
                No profile selected.
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (8 cols) — Target JD Selector & Editor */}
        <div className="lg:col-span-8 space-y-5">
          <Card className="space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[rgba(28,25,23,0.08)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#78716c]">
                Target Job Description
              </span>

              <div className="flex items-center bg-[#f1ede4] p-0.5 rounded-lg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setUseCustomJd(false)}
                  className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                    !useCustomJd
                      ? "bg-white text-[#1c1917] font-semibold shadow-2xs"
                      : "text-[#57534e]"
                  }`}
                >
                  Preset Roles
                </button>
                <button
                  type="button"
                  onClick={() => setUseCustomJd(true)}
                  className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                    useCustomJd
                      ? "bg-white text-[#1c1917] font-semibold shadow-2xs"
                      : "text-[#57534e]"
                  }`}
                >
                  Custom JD
                </button>
              </div>
            </div>

            {/* Error loading preset JDs with retry button */}
            {jdLoadError && !useCustomJd && (
              <div className="p-4 bg-[#fef2f2] border border-[#b91c1c]/25 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#991b1b]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#b91c1c] shrink-0" />
                  <span>{jdLoadError}</span>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={loadJds}
                  className="shrink-0 text-xs text-[#991b1b] border-[#b91c1c]/30 hover:bg-[#fee2e2]"
                >
                  Retry Loading Roles
                </Button>
              </div>
            )}

            {/* Controlled Preset JDs Selection */}
            {!useCustomJd ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {presetJds.map((jd) => {
                    const isSelected = jd.id === selectedJdId;
                    return (
                      <button
                        type="button"
                        key={jd.id}
                        onClick={() => setSelectedJdId(jd.id)}
                        aria-pressed={isSelected}
                        className={`p-4 rounded-xl border transition-all cursor-pointer text-left flex flex-col justify-between ${
                          isSelected
                            ? "bg-[#eaf1ee] border-[#2f5d50] ring-1 ring-[#2f5d50]/20"
                            : "bg-[#f8f6f1] border-[rgba(28,25,23,0.09)] hover:border-[rgba(28,25,23,0.2)]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <Badge
                              variant={isSelected ? "strong" : "neutral"}
                              className="text-[10px]"
                            >
                              {jd.level}
                            </Badge>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-[#2f5d50]" />
                            )}
                          </div>
                          <div className="font-bold text-sm text-[#1c1917]">
                            {jd.title}
                          </div>
                          <div className="text-xs text-[#57534e] mt-0.5">
                            {jd.company}
                          </div>
                        </div>

                        <div className="mt-3 pt-2 border-t border-[rgba(28,25,23,0.06)] text-[11px] text-[#78716c]">
                          <span>
                            {(jd.required_skills || []).length} req skills
                            &middot; {jd.min_experience_months} mo exp
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Preset Preview Box */}
                {selectedPreset && (
                  <div className="p-4 bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1c1917]">
                        Preset Description Preview
                      </span>
                      <button
                        onClick={() => {
                          setTitle(selectedPreset.title);
                          setCompany(selectedPreset.company);
                          setLevel(selectedPreset.level);
                          setRawText(selectedPreset.raw_text);
                          setUseCustomJd(true);
                        }}
                        className="text-xs font-semibold text-[#2f5d50] hover:underline cursor-pointer"
                      >
                        Edit as Custom JD &rarr;
                      </button>
                    </div>
                    <pre className="text-xs text-[#57534e] whitespace-pre-wrap font-sans max-h-48 overflow-y-auto leading-relaxed">
                      {selectedPreset.raw_text}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              /* Custom JD Form */
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="custom-jd-title"
                      className="block text-xs font-semibold text-[#57534e] mb-1"
                    >
                      Job Title <span className="text-[#b91c1c]">*</span>
                    </label>
                    <input
                      id="custom-jd-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Backend Software Engineer Intern"
                      className="w-full text-sm px-3 py-2 border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] bg-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-jd-level"
                      className="block text-xs font-semibold text-[#57534e] mb-1"
                    >
                      Experience Level
                    </label>
                    <select
                      id="custom-jd-level"
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full text-sm px-3 py-2 border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] bg-white cursor-pointer"
                    >
                      <option value="intern">Intern</option>
                      <option value="entry">Entry Level</option>
                      <option value="junior">Junior</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="custom-jd-company"
                    className="block text-xs font-semibold text-[#57534e] mb-1"
                  >
                    Company Name
                  </label>
                  <input
                    id="custom-jd-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Acme FinTech"
                    className="w-full text-sm px-3 py-2 border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] bg-white"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <label
                      htmlFor="custom-jd-rawtext"
                      className="text-xs font-semibold text-[#57534e]"
                    >
                      Job Description Text{" "}
                      <span className="text-[#b91c1c]">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      {rawText.trim().length > 0 &&
                        rawText.trim().length < 50 && (
                          <span className="text-[11px] text-[#96601b] font-medium bg-[#fbf3e6] px-2 py-0.5 rounded-full border border-[#96601b]/20">
                            {50 - rawText.trim().length} more chars needed (min
                            50)
                          </span>
                        )}
                      <span
                        className={`font-mono text-xs num-tabular ${
                          rawText.trim().length > 0 &&
                          rawText.trim().length < 50
                            ? "text-[#96601b] font-semibold"
                            : "text-[#78716c]"
                        }`}
                      >
                        {rawText.length} / 15,000 chars (min 50)
                      </span>
                    </div>
                  </div>
                  <textarea
                    id="custom-jd-rawtext"
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Paste full job description text including qualifications, responsibilities, and requirements..."
                    rows={8}
                    className="w-full text-xs p-3 border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] bg-white leading-relaxed resize-y"
                  />
                  <p className="text-[11px] text-[#78716c] mt-1">
                    Readi extracts required vs. preferred competencies,
                    experience tiers, and tools from this text. Minimum 50
                    characters required for semantic extraction.
                  </p>
                </div>
              </div>
            )}

            {/* Launch Action Button */}
            <div className="pt-2 border-t border-[rgba(28,25,23,0.08)] flex flex-col sm:flex-row items-center justify-between gap-3">
              {isSubmitting && (
                <span
                  role="status"
                  className="text-xs text-[#2f5d50] font-semibold animate-pulse"
                >
                  {LOADING_STEPS[loadingStepIndex]}
                </span>
              )}

              <Button
                onClick={handleAnalyze}
                isLoading={isSubmitting}
                size="lg"
                className="w-full sm:w-auto text-sm font-semibold"
              >
                <ShieldCheck className="w-4 h-4 mr-1" />
                Analyze Compatibility &amp; Readiness &rarr;
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
