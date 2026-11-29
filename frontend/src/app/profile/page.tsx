"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { api } from "@/lib/api";
import {
  Profile,
  ProfileDraft,
  ProjectItem,
  CertItem,
  EduItem,
  ExpItem,
} from "@/lib/types";
import { SkillTagInput } from "@/components/SkillTagInput";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import {
  Upload,
  FileText,
  Plus,
  Trash2,
  Copy,
  RotateCcw,
  AlertTriangle,
  Lock,
  X,
  UserCheck,
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const {
    profiles,
    activeProfile,
    activeProfileId,
    setActiveProfileId,
    refreshProfiles,
    showToast,
  } = useWorkspace();

  // Form State
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [email, setEmail] = useState("");
  const [technicalSkills, setTechnicalSkills] = useState<string[]>([]);
  const [softSkills, setSoftSkills] = useState<string[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [experience, setExperience] = useState<ExpItem[]>([]);
  const [certifications, setCertifications] = useState<CertItem[]>([]);
  const [education, setEducation] = useState<EduItem[]>([]);

  // Import Panel State
  const [pasteText, setPasteText] = useState("");
  const [isParsingText, setIsParsingText] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [parserWarnings, setParserWarnings] = useState<string[]>([]);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<{
    draft: ProfileDraft;
    warnings: string[];
    sourceLabel: string;
  } | null>(null);

  // Form actions state
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [creatingFromId, setCreatingFromId] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [recoveryDraft, setRecoveryDraft] = useState<ProfileDraft | null>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<string>("");
  const activeKey = activeProfile
    ? `${activeProfile.id}:${activeProfile.updated_at}`
    : undefined;
  const [prevProfileKey, setPrevProfileKey] = useState<string | undefined>(
    activeKey,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const DRAFT_STORAGE_KEY = "readi_profile_recovery_draft";

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted || typeof window === "undefined") return;
      try {
        const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ProfileDraft;
          if (parsed && typeof parsed.full_name === "string") {
            setRecoveryDraft(parsed);
          }
        }
      } catch {
        // Ignore corrupted draft JSON
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const populateFields = (
    data: Pick<
      ProfileDraft,
      | "full_name"
      | "headline"
      | "email"
      | "technical_skills"
      | "soft_skills"
      | "projects"
      | "experience"
      | "certifications"
      | "education"
    >,
  ) => {
    setNameError(null);
    setFullName(data.full_name || "");
    setHeadline(data.headline || "");
    setEmail(data.email || "");
    setTechnicalSkills(data.technical_skills || []);
    setSoftSkills(data.soft_skills || []);
    setProjects(data.projects || []);
    setExperience(data.experience || []);
    setCertifications(data.certifications || []);
    setEducation(data.education || []);

    const snapshot = JSON.stringify({
      full_name: data.full_name || "",
      headline: data.headline || "",
      email: data.email || "",
      technical_skills: data.technical_skills || [],
      soft_skills: data.soft_skills || [],
      projects: data.projects || [],
      experience: data.experience || [],
      certifications: data.certifications || [],
      education: data.education || [],
    });
    setInitialSnapshot(snapshot);
  };

  // Sync form state when activeProfile changes during render (exits Blank mode if switched externally via Navbar)
  if (activeProfile && activeKey !== prevProfileKey) {
    const switchedExternally =
      isCreatingNew &&
      creatingFromId !== null &&
      activeProfile.id !== creatingFromId;
    if (!isCreatingNew || switchedExternally) {
      if (switchedExternally) {
        setIsCreatingNew(false);
        setCreatingFromId(null);
      }
      setPrevProfileKey(activeKey);
      populateFields(activeProfile);
      setParserWarnings([]);
    }
  }

  const isPreset = !isCreatingNew && (activeProfile?.is_preset ?? false);

  const currentSnapshot = JSON.stringify({
    full_name: fullName,
    headline,
    email: email || "",
    technical_skills: technicalSkills,
    soft_skills: softSkills,
    projects,
    experience,
    certifications,
    education,
  });
  const isDirty = Boolean(
    initialSnapshot && currentSnapshot !== initialSnapshot && !isPreset,
  );

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const applyParsedDraft = (
    draft: ProfileDraft,
    warnings: string[],
    sourceLabel?: string,
  ) => {
    setIsCreatingNew(true);
    setCreatingFromId(activeProfile?.id ?? null);
    setPrevProfileKey(undefined);
    populateFields(draft);
    setParserWarnings(warnings);
    setShowImportPanel(false);
    showToast(
      sourceLabel
        ? `Extracted from ${sourceLabel}. Review fields below before saving.`
        : "Resume parsed! Please review sections below before saving.",
      "success",
    );
  };

  const clearRecoveryDraft = () => {
    setRecoveryDraft(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  };

  // Handle Save
  const handleSave = async (andAnalyze = false) => {
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setNameError("Enter candidate name");
      showToast("Candidate full name is required", "error");
      return;
    }
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setNameError("Name must be 2–80 characters");
      showToast("Candidate name must be between 2 and 80 characters", "error");
      return;
    }
    setNameError(null);

    const sanitizedExp: ExpItem[] = experience.map((e) => ({
      ...e,
      highlights: (e.highlights || []).map((h) => h.trim()).filter(Boolean),
    }));

    setIsSaving(true);
    try {
      if (isCreatingNew) {
        // Direct creation flow for blank/uploaded profiles
        const created: Profile = await api.createProfile({
          full_name: trimmedName,
          headline: headline.trim(),
          email: email.trim() || null,
          technical_skills: technicalSkills,
          soft_skills: softSkills,
          projects,
          experience: sanitizedExp,
          certifications,
          education,
        });
        clearRecoveryDraft();
        await refreshProfiles();
        setActiveProfileId(created.id);
        setIsCreatingNew(false);
        setCreatingFromId(null);
        setPrevProfileKey(`${created.id}:${created.updated_at}`);
        showToast("Profile created successfully", "success");
        if (andAnalyze) {
          router.push("/analyze");
        }
      } else if (isPreset) {
        // Cloning flow for presets
        const cloned: Profile = await api.createProfile({
          full_name: `${trimmedName} (Custom)`,
          headline: headline.trim(),
          email: email.trim() || null,
          technical_skills: technicalSkills,
          soft_skills: softSkills,
          projects,
          experience: sanitizedExp,
          certifications,
          education,
        });
        clearRecoveryDraft();
        await refreshProfiles();
        setActiveProfileId(cloned.id);
        setPrevProfileKey(`${cloned.id}:${cloned.updated_at}`);
        showToast("Cloned preset as editable custom profile", "success");
        if (andAnalyze) {
          router.push("/analyze");
        }
      } else if (activeProfile) {
        // Update existing custom profile
        const updated = await api.updateProfile(activeProfile.id, {
          full_name: trimmedName,
          headline: headline.trim(),
          email: email.trim() || null,
          technical_skills: technicalSkills,
          soft_skills: softSkills,
          projects,
          experience: sanitizedExp,
          certifications,
          education,
        });
        clearRecoveryDraft();
        await refreshProfiles();
        setPrevProfileKey(`${updated.id}:${updated.updated_at}`);
        showToast("Profile saved successfully", "success");
        if (andAnalyze) {
          router.push("/analyze");
        }
      }
    } catch (err: unknown) {
      if (typeof window !== "undefined") {
        const snapshot: ProfileDraft = {
          full_name: fullName,
          headline,
          email: email || null,
          technical_skills: technicalSkills,
          soft_skills: softSkills,
          projects,
          experience: sanitizedExp,
          certifications,
          education,
        };
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(snapshot));
        setRecoveryDraft(snapshot);
      }
      showToast(
        err instanceof Error
          ? `${err.message} (draft saved locally)`
          : "Failed to save profile (draft saved locally)",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Clone Explicit
  const handleCloneExplicit = async () => {
    if (!activeProfile) return;
    setIsSaving(true);
    try {
      const cloned = await api.cloneProfile(activeProfile.id);
      await refreshProfiles();
      setIsCreatingNew(false);
      setCreatingFromId(null);
      setActiveProfileId(cloned.id);
      showToast("Profile cloned! You can now freely edit it.");
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to clone",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Reset Presets
  const handleResetPresets = async () => {
    const confirmMsg = isDirty
      ? "You have unsaved changes in this profile. Resetting presets will discard unsaved draft changes and restore factory demo profiles. Proceed?"
      : "Reset Presets will restore all demo candidate profiles (Aarav, Meera) to their initial calibrated state. Custom profiles are preserved. Proceed?";
    if (!window.confirm(confirmMsg)) return;

    setIsResetting(true);
    try {
      await api.resetPresets();
      clearRecoveryDraft();
      setIsCreatingNew(false);
      setCreatingFromId(null);
      setPrevProfileKey(undefined);
      await refreshProfiles();
      showToast("Built-in presets restored to seed baseline", "success");
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to reset presets",
        "error",
      );
    } finally {
      setIsResetting(false);
    }
  };

  // Handle Create Blank Profile
  const handleCreateBlank = () => {
    if (isDirty) {
      const ok = window.confirm(
        "You have unsaved changes in this profile. Creating a blank profile will discard these edits. Proceed?",
      );
      if (!ok) return;
    }
    setIsCreatingNew(true);
    setCreatingFromId(null);
    setPrevProfileKey(undefined);
    populateFields({
      full_name: "",
      headline: "",
      email: "",
      technical_skills: [],
      soft_skills: [],
      projects: [],
      experience: [],
      certifications: [],
      education: [],
    });
    setParserWarnings([]);
    showToast("Blank profile created. Enter candidate details below.", "info");
  };

  // Handle Paste Resume Extraction
  const handleParseText = async () => {
    const trimmed = pasteText.trim();
    if (trimmed.length < 30) {
      showToast("Please enter at least 30 characters of resume text", "error");
      return;
    }
    if (trimmed.length > 30000) {
      showToast(
        "Resume text exceeds the 30,000 character maximum limit",
        "error",
      );
      return;
    }

    setIsParsingText(true);
    try {
      const res = await api.parseResumeText(pasteText);
      setParsedPreview({
        draft: res.extracted_profile,
        warnings: res.parser_warnings || [],
        sourceLabel: "Pasted Resume Text",
      });
      setShowImportPanel(false);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to parse text",
        "error",
      );
    } finally {
      setIsParsingText(false);
    }
  };

  // Handle File Upload (PDF / TXT)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("File exceeds maximum allowed size of 5 MB", "error");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (!file.name.match(/\.(pdf|txt)$/i)) {
      showToast("Only .pdf and .txt files are supported", "error");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsUploadingFile(true);
    try {
      const res = await api.parseResumeFile(file);
      setParsedPreview({
        draft: res.extracted_profile,
        warnings: res.parser_warnings || [],
        sourceLabel: file.name,
      });
      setShowImportPanel(false);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to upload file",
        "error",
      );
    } finally {
      setIsUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="screen form-screen profile-screen max-w-[1040px] mx-auto space-y-8 pb-32 mb-8">
      {/* Top Header & Preset Control Bar */}
      <div className="form-header">
        <div>
          <h1 className="page-title">Tell your story.</h1>
          <p className="page-description">
            Add the skills, work, and projects that show how you solve problems.
            Strong evidence makes your role review more useful.
          </p>
        </div>

        <div className="profile-header-actions flex items-center gap-2">
          <Button
            onClick={() => setShowImportPanel(!showImportPanel)}
            variant="secondary"
            size="sm"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Resume
          </Button>
          <Button onClick={handleCreateBlank} variant="secondary" size="sm">
            <Plus className="w-3.5 h-3.5" />
            Blank Profile
          </Button>
          <Button
            onClick={handleResetPresets}
            variant="ghost"
            size="sm"
            isLoading={isResetting}
            title="Restore seed presets to original state"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Presets
          </Button>
        </div>
      </div>

      {/* In-Page Candidate Profile Selector & Scope Banner */}
      <div className="profile-active-profile p-3.5 bg-white border border-[rgba(28,25,23,0.09)] rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <UserCheck className="w-4 h-4 text-[#2f5d50]" />
          <span className="text-xs font-semibold text-[#1c1917]">
            Active Profile:
          </span>
          <span className="text-xs font-bold text-[#2f5d50]">
            {activeProfile?.full_name || "New Candidate"}
          </span>
          {isPreset && (
            <Badge variant="neutral" className="text-[10px] gap-1">
              <Lock className="w-3 h-3 text-[#96601b]" />
              Demo Preset (Read-Only)
            </Badge>
          )}
          {isCreatingNew && (
            <Badge variant="strong" className="text-[10px]">
              Drafting New
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="profile-switcher-select"
            className="text-xs text-[#78716c] font-medium"
          >
            Switch candidate:
          </label>
          <select
            id="profile-switcher-select"
            value={activeProfileId}
            onChange={(e) => {
              const nextId = e.target.value;
              if (isDirty) {
                const ok = window.confirm(
                  "You have unsaved changes in this profile. Switching candidates will discard them. Proceed?",
                );
                if (!ok) return;
              }
              setActiveProfileId(nextId);
            }}
            className="text-xs p-1.5 bg-[#f8f6f1] border border-[rgba(28,25,23,0.15)] rounded-lg outline-none focus:border-[#2f5d50] cursor-pointer"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.is_preset ? "Demo Preset" : "Custom Profile"})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Recovery Draft Banner (when previous save failed) */}
      {recoveryDraft && (
        <div className="p-4 bg-[#eaf1ee]/70 border border-[#2f5d50]/25 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#24493f]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#2f5d50] shrink-0" />
            <span>
              <strong>Unsaved recovery draft found</strong> for{" "}
              <em>{recoveryDraft.full_name || "Unnamed Candidate"}</em> from a
              previous failed save.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => {
                setIsCreatingNew(true);
                setCreatingFromId(activeProfile?.id ?? null);
                setPrevProfileKey(undefined);
                populateFields(recoveryDraft);
                clearRecoveryDraft();
                showToast("Unsaved draft restored into form", "info");
              }}
              size="sm"
              variant="secondary"
              className="text-xs"
            >
              Restore Draft
            </Button>
            <Button
              onClick={clearRecoveryDraft}
              size="sm"
              variant="ghost"
              className="text-xs"
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      {/* Preset Locked Guard Banner */}
      {isPreset && (
        <div className="p-4 bg-[#fbf3e6] border border-[#96601b]/25 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#96601b]">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#96601b] shrink-0" />
            <span>
              <strong>Demo Preset Locked.</strong>{" "}
              <em>{activeProfile?.full_name}</em> is a calibrated reference
              baseline for hackathon judging. All fields below are locked.
              Duplicate it to make edits or customize.
            </span>
          </div>
          <Button
            onClick={handleCloneExplicit}
            size="sm"
            variant="secondary"
            className="shrink-0 text-xs bg-white text-[#96601b] border-[#96601b]/30 hover:bg-[#fbf3e6]"
          >
            <Copy className="w-3.5 h-3.5" />
            Duplicate to Edit
          </Button>
        </div>
      )}

      {/* Parser Warnings Banner */}
      {parserWarnings.length > 0 && (
        <div className="p-4 bg-[#f8f6f1] border border-[rgba(28,25,23,0.12)] rounded-2xl text-xs space-y-1">
          <div className="font-semibold text-[#1c1917] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#b45309]" />
            Resume Parser Notices:
          </div>
          {parserWarnings.map((w, idx) => (
            <p key={idx} className="text-[#57534e] ml-6">
              &bull; {w}
            </p>
          ))}
        </div>
      )}

      {/* Expandable Resume Import Drawer */}
      {showImportPanel && (
        <Card well className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#1c1917] flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#2f5d50]" />
              Extract Resume into Form
            </h3>
            <button
              onClick={() => setShowImportPanel(false)}
              className="text-xs text-[#78716c] hover:text-[#1c1917] cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* PDF Upload */}
            <div className="p-4 bg-white border border-[rgba(28,25,23,0.1)] rounded-xl flex flex-col items-center justify-center text-center space-y-2">
              <input
                type="file"
                ref={fileInputRef}
                accept=".pdf,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <FileText className="w-6 h-6 text-[#2f5d50]" />
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#1c1917]">
                  Upload PDF or TXT Resume
                </span>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#f1ede4] text-[#78716c] border border-[rgba(28,25,23,0.1)]">
                  LEVEL 2
                </span>
              </div>
              <p className="text-[11px] text-[#78716c]">
                Max 5 MB. Preserves multi-column layout order.
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                isLoading={isUploadingFile}
                className="text-xs"
              >
                Select File
              </Button>
            </div>

            {/* Paste Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="paste-resume-textarea"
                  className="text-xs font-semibold text-[#57534e]"
                >
                  Or paste plain resume text:
                </label>
                <span
                  className={`text-[11px] font-mono num-tabular ${
                    pasteText.length > 30000
                      ? "text-[#b91c1c] font-semibold"
                      : "text-[#78716c]"
                  }`}
                >
                  {pasteText.length.toLocaleString()} / 30,000 chars (min 30)
                </span>
              </div>
              <textarea
                id="paste-resume-textarea"
                value={pasteText}
                maxLength={30000}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste plain resume text here..."
                rows={4}
                className="w-full text-xs p-3 border border-[rgba(28,25,23,0.15)] rounded-xl outline-none focus:border-[#2f5d50] bg-white resize-none"
              />
              <Button
                size="sm"
                onClick={handleParseText}
                isLoading={isParsingText}
                disabled={
                  pasteText.trim().length < 30 || pasteText.length > 30000
                }
                className="w-full text-xs"
              >
                Extract from Pasted Text
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Section Jump Navigation Pills */}
      <nav
        aria-label="Profile Sections"
        className="profile-section-nav flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar"
      >
        {[
          { id: "section-basic", label: "Basic Info" },
          { id: "section-tech-skills", label: "Technical Skills" },
          { id: "section-soft-skills", label: "Soft Skills" },
          { id: "section-projects", label: "Projects" },
          { id: "section-experience", label: "Experience" },
          { id: "section-credentials", label: "Credentials & Education" },
        ].map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="px-3 py-1.5 rounded-full bg-white border border-[rgba(28,25,23,0.1)] text-[#57534e] hover:text-[#1c1917] hover:border-[#2f5d50] transition-colors whitespace-nowrap font-medium shadow-2xs"
          >
            {sec.label}
          </a>
        ))}
      </nav>

      {/* 6-Pillar Form Editor */}
      <Card className="profile-editor divide-y divide-[rgba(28,25,23,0.08)] p-0 overflow-hidden">
        {/* Basic Information */}
        <div id="section-basic" className="profile-form-section p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#1c1917]">
            Basic Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="profile-fullname"
                className="block text-xs font-semibold text-[#57534e] mb-1"
              >
                Candidate Name <span className="text-[#b91c1c]">*</span>
              </label>
              <input
                id="profile-fullname"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (nameError && e.target.value.trim()) setNameError(null);
                }}
                placeholder="e.g. Meera Nair"
                className={`w-full text-sm px-3 py-2 border rounded-xl outline-none focus:border-[#2f5d50] bg-white ${
                  nameError
                    ? "border-[#b91c1c]"
                    : "border-[rgba(28,25,23,0.18)]"
                }`}
              />
              {nameError && (
                <p className="text-[11px] text-[#b91c1c] mt-1">{nameError}</p>
              )}
            </div>
            <div>
              <label
                htmlFor="profile-headline"
                className="block text-xs font-semibold text-[#57534e] mb-1"
              >
                Professional Headline
              </label>
              <input
                id="profile-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Full-Stack Developer & CS Senior"
                className="w-full text-sm px-3 py-2 border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-semibold text-[#57534e] mb-1"
              >
                Email (Optional)
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. candidate@example.edu"
                className="w-full text-sm px-3 py-2 border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] bg-white"
              />
            </div>
          </div>
        </div>

        {/* 1. Technical Skills */}
        <div
          id="section-tech-skills"
          className="profile-form-section p-6 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#1c1917]">
              1. Technical Skills
            </h3>
            <span className="text-xs font-mono text-[#78716c]">
              {technicalSkills.length} skills listed
            </span>
          </div>
          <p className="text-xs text-[#78716c]">
            Type skill name and press Enter or comma. Canonical skills auto-link
            to proof projects.
          </p>
          <SkillTagInput
            skills={technicalSkills}
            onChange={setTechnicalSkills}
            category="technical"
            placeholder="Add skills (e.g. Python, Docker, PostgreSQL, React)..."
          />
        </div>

        {/* 2. Soft Skills */}
        <div
          id="section-soft-skills"
          className="profile-form-section p-6 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#1c1917]">
              2. Soft Skills
            </h3>
            <span className="text-xs font-mono text-[#78716c]">
              {softSkills.length} skills listed
            </span>
          </div>
          <SkillTagInput
            skills={softSkills}
            onChange={setSoftSkills}
            category="soft"
            placeholder="Add soft skills (e.g. Communication, Problem Solving, Teamwork)..."
          />
        </div>

        {/* 3. Projects (High-Evidence Pillar) */}
        <div
          id="section-projects"
          className="profile-form-section p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#1c1917] flex items-center gap-2">
                3. Practical Projects
              </h3>
              <p className="text-xs text-[#78716c] mt-0.5">
                Skills applied in projects receive full 100% evidence weight
                instead of 45% keyword weight.
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                setProjects([
                  ...projects,
                  {
                    title: "New Project",
                    description: "",
                    tech_stack: [],
                    url: "",
                  },
                ])
              }
            >
              <Plus className="w-3.5 h-3.5" /> Add Project
            </Button>
          </div>

          <div className="space-y-3">
            {projects.map((proj, idx) => (
              <div
                key={idx}
                className="p-4 bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl space-y-2.5 relative"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={proj.title}
                    onChange={(e) =>
                      setProjects(
                        projects.map((p, i) =>
                          i === idx ? { ...p, title: e.target.value } : p,
                        ),
                      )
                    }
                    placeholder="Project Title"
                    className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[rgba(28,25,23,0.15)] focus:border-[#2f5d50] outline-none text-[#1c1917] w-2/3"
                  />
                  <button
                    onClick={() =>
                      setProjects(projects.filter((_, i) => i !== idx))
                    }
                    className="text-[#b91c1c] hover:opacity-75 cursor-pointer p-1"
                    title="Remove project"
                    aria-label={`Delete project ${proj.title || idx + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  value={proj.description}
                  onChange={(e) =>
                    setProjects(
                      projects.map((p, i) =>
                        i === idx ? { ...p, description: e.target.value } : p,
                      ),
                    )
                  }
                  placeholder="Describe what you built and which technologies you applied..."
                  rows={2}
                  className="w-full text-xs p-2.5 bg-white border border-[rgba(28,25,23,0.12)] rounded-lg outline-none focus:border-[#2f5d50] resize-none"
                />

                <input
                  type="url"
                  value={proj.url || ""}
                  onChange={(e) =>
                    setProjects(
                      projects.map((p, i) =>
                        i === idx ? { ...p, url: e.target.value } : p,
                      ),
                    )
                  }
                  placeholder="Repository or live URL (optional)"
                  className="w-full text-xs px-2.5 py-1.5 bg-white border border-[rgba(28,25,23,0.12)] rounded-lg outline-none focus:border-[#2f5d50]"
                />

                <div>
                  <label className="text-[11px] font-semibold text-[#57534e] block mb-1">
                    Technologies Applied in Project:
                  </label>
                  <SkillTagInput
                    skills={proj.tech_stack || []}
                    onChange={(ts) =>
                      setProjects(
                        projects.map((p, i) =>
                          i === idx ? { ...p, tech_stack: ts } : p,
                        ),
                      )
                    }
                    placeholder="Type tech tag and press enter..."
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Work Experience (High-Evidence Pillar) */}
        <div
          id="section-experience"
          className="profile-form-section p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#1c1917] flex items-center gap-2">
                4. Work &amp; Internship Experience
              </h3>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                setExperience([
                  ...experience,
                  {
                    role: "Software Engineer Intern",
                    company: "Target Company",
                    duration_months: 3,
                    highlights: [],
                  },
                ])
              }
            >
              <Plus className="w-3.5 h-3.5" /> Add Role
            </Button>
          </div>

          <div className="space-y-3">
            {experience.map((exp, idx) => (
              <div
                key={idx}
                className="p-4 bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) =>
                        setExperience(
                          experience.map((item, i) =>
                            i === idx
                              ? { ...item, role: e.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Role (e.g. Backend Intern)"
                      className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[rgba(28,25,23,0.15)] focus:border-[#2f5d50] outline-none text-[#1c1917]"
                    />
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) =>
                        setExperience(
                          experience.map((item, i) =>
                            i === idx
                              ? { ...item, company: e.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Company"
                      className="text-xs bg-transparent border-b border-transparent hover:border-[rgba(28,25,23,0.15)] focus:border-[#2f5d50] outline-none text-[#57534e]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={exp.duration_months}
                        disabled={isPreset}
                        onChange={(e) =>
                          setExperience(
                            experience.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    duration_months:
                                      parseInt(e.target.value) || 0,
                                  }
                                : item,
                            ),
                          )
                        }
                        className="w-16 text-xs p-1 bg-white border border-[rgba(28,25,23,0.12)] rounded num-tabular"
                      />
                      <span className="text-xs text-[#78716c]">mo</span>
                    </div>

                    {!isPreset && (
                      <div className="flex items-center gap-1 text-[10px] text-[#78716c]">
                        <span>Presets:</span>
                        {[3, 6, 12, 24].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() =>
                              setExperience(
                                experience.map((item, i) =>
                                  i === idx
                                    ? { ...item, duration_months: m }
                                    : item,
                                ),
                              )
                            }
                            className="px-1.5 py-0.5 rounded bg-white border border-[rgba(28,25,23,0.1)] hover:border-[#2f5d50] text-[#57534e] hover:text-[#2f5d50] transition-colors cursor-pointer"
                          >
                            {m >= 12 ? `${m / 12}yr` : `${m}mo`}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      disabled={isPreset}
                      onClick={() =>
                        setExperience(experience.filter((_, i) => i !== idx))
                      }
                      className="text-[#b91c1c] hover:opacity-75 cursor-pointer p-1 ml-auto disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Remove experience"
                      aria-label={`Delete experience ${exp.role || idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <textarea
                    value={(exp.highlights || []).join("\n")}
                    disabled={isPreset}
                    onChange={(e) =>
                      setExperience(
                        experience.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                highlights: e.target.value.split("\n"),
                              }
                            : item,
                        ),
                      )
                    }
                    placeholder="Bullet points / highlights (one per line, press Enter to separate)..."
                    rows={2}
                    className="w-full text-xs p-2.5 bg-white border border-[rgba(28,25,23,0.12)] rounded-lg outline-none focus:border-[#2f5d50] resize-none leading-relaxed"
                  />
                  <p className="text-[10px] text-[#78716c]">
                    &bull; Each line is extracted as a distinct proof point
                    during role evaluation.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Certifications & 6. Education */}
        <div
          id="section-credentials"
          className="profile-form-section p-6 grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* Certifications */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#1c1917]">
                5. Certifications
              </h3>
              <button
                onClick={() =>
                  setCertifications([
                    ...certifications,
                    {
                      name: "New Certification",
                      issuer: "Provider",
                      year: "2024",
                    },
                  ])
                }
                className="text-xs font-semibold text-[#2f5d50] hover:underline cursor-pointer"
              >
                + Add
              </button>
            </div>
            {certifications.map((c, idx) => (
              <div
                key={idx}
                className="p-2.5 bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) =>
                      setCertifications(
                        certifications.map((item, i) =>
                          i === idx ? { ...item, name: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Certification Name"
                    className="min-w-0 flex-1 text-xs px-2.5 py-1.5 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white"
                  />
                  <button
                    onClick={() =>
                      setCertifications(
                        certifications.filter((_, i) => i !== idx),
                      )
                    }
                    className="text-[#b91c1c] p-1 shrink-0 cursor-pointer hover:opacity-75"
                    title="Remove certification"
                    aria-label={`Delete certification ${c.name || idx + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={c.issuer}
                    onChange={(e) =>
                      setCertifications(
                        certifications.map((item, i) =>
                          i === idx
                            ? { ...item, issuer: e.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Issuer (e.g. Coursera)"
                    className="min-w-0 flex-1 text-xs px-2.5 py-1 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={c.year || ""}
                    onChange={(e) =>
                      setCertifications(
                        certifications.map((item, i) =>
                          i === idx ? { ...item, year: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Year"
                    className="w-20 text-xs px-2.5 py-1 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white num-tabular"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Education */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#1c1917]">
                6. Education
              </h3>
              <button
                onClick={() =>
                  setEducation([
                    ...education,
                    {
                      degree: "B.Tech",
                      institution: "University",
                      field: "Computer Science",
                      graduation_year: "2025",
                      gpa: "",
                    },
                  ])
                }
                className="text-xs font-semibold text-[#2f5d50] hover:underline cursor-pointer"
              >
                + Add
              </button>
            </div>
            {education.map((edu, idx) => (
              <div
                key={idx}
                className="p-2.5 bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl space-y-1.5"
              >
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) =>
                      setEducation(
                        education.map((item, i) =>
                          i === idx
                            ? { ...item, degree: e.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Degree"
                    className="min-w-0 w-24 sm:w-1/3 text-xs px-2.5 py-1.5 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={edu.field}
                    onChange={(e) =>
                      setEducation(
                        education.map((item, i) =>
                          i === idx ? { ...item, field: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Field of Study"
                    className="min-w-0 flex-1 text-xs px-2.5 py-1.5 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white"
                  />
                  <button
                    onClick={() =>
                      setEducation(education.filter((_, i) => i !== idx))
                    }
                    className="text-[#b91c1c] p-1 shrink-0 cursor-pointer hover:opacity-75"
                    title="Remove education"
                    aria-label={`Delete education ${edu.degree || idx + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) =>
                      setEducation(
                        education.map((item, i) =>
                          i === idx
                            ? { ...item, institution: e.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Institution"
                    className="w-full sm:w-auto sm:flex-1 min-w-0 text-xs px-2.5 py-1 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={edu.graduation_year || ""}
                    onChange={(e) =>
                      setEducation(
                        education.map((item, i) =>
                          i === idx
                            ? { ...item, graduation_year: e.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Year"
                    className="w-20 sm:w-16 text-xs px-2 py-1 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white num-tabular"
                  />
                  <input
                    type="text"
                    value={edu.gpa || ""}
                    onChange={(e) =>
                      setEducation(
                        education.map((item, i) =>
                          i === idx ? { ...item, gpa: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="GPA"
                    className="w-20 sm:w-16 text-xs px-2 py-1 border border-[rgba(28,25,23,0.12)] rounded-lg bg-white num-tabular"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Sticky Bottom Action Bar (contained inside .profile-screen with ample bottom clearance) */}
      <div className="sticky bottom-6 z-30 bg-white/95 backdrop-blur-md border border-[rgba(28,25,23,0.12)] rounded-2xl py-3 px-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-[#57534e]">
            {isPreset ? (
              <span className="text-[#96601b] font-medium flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Demo Preset Mode: Click Duplicate to Edit to unlock saving
              </span>
            ) : isDirty ? (
              <span className="text-[#96601b] font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#96601b] animate-pulse" />
                Unsaved changes on <strong>{fullName || "Candidate"}</strong>
              </span>
            ) : (
              <span className="text-[#57534e] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#2f5d50]" />
                All changes saved to <strong>{fullName || "Candidate"}</strong>
              </span>
            )}
          </span>

          <div className="flex items-center gap-3">
            {isPreset ? (
              <Button
                onClick={handleCloneExplicit}
                isLoading={isSaving}
                variant="secondary"
                size="sm"
              >
                <Copy className="w-3.5 h-3.5 mr-1" />
                Duplicate to Edit
              </Button>
            ) : (
              <Button
                onClick={() => handleSave(false)}
                isLoading={isSaving}
                disabled={!isDirty}
                variant={isDirty ? "primary" : "secondary"}
                size="sm"
              >
                Save Profile
              </Button>
            )}
            <Button
              onClick={() => handleSave(true)}
              isLoading={isSaving}
              size="sm"
            >
              Save &amp; Analyze JD &rarr;
            </Button>
          </div>
        </div>
      </div>

      {/* Resume Extraction Diff & Review Modal */}
      {parsedPreview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
        >
          <div className="bg-white border border-[rgba(28,25,23,0.12)] rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[rgba(28,25,23,0.08)]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#2f5d50]" />
                <h3 className="font-display text-base font-bold text-[#1c1917]">
                  Review Extracted Resume
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setParsedPreview(null)}
                className="text-[#78716c] hover:text-[#1c1917] p-1 cursor-pointer"
                aria-label="Close review modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#57534e]">
              Readi extracted candidate profile data from{" "}
              <strong>{parsedPreview.sourceLabel}</strong>. Review the detected
              sections below before applying them to your profile form.
            </p>

            <div className="space-y-2.5 bg-[#f8f6f1] p-4 rounded-xl border border-[rgba(28,25,23,0.08)] text-xs">
              <div className="flex justify-between py-1 border-b border-[rgba(28,25,23,0.06)]">
                <span className="text-[#78716c]">Candidate Name:</span>
                <span className="font-semibold text-[#1c1917]">
                  {parsedPreview.draft.full_name || "(Unspecified)"}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[rgba(28,25,23,0.06)]">
                <span className="text-[#78716c]">Headline:</span>
                <span className="font-semibold text-[#1c1917] truncate max-w-[280px]">
                  {parsedPreview.draft.headline || "(Unspecified)"}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[rgba(28,25,23,0.06)]">
                <span className="text-[#78716c]">Technical Skills:</span>
                <span className="font-semibold text-[#2f5d50]">
                  {(parsedPreview.draft.technical_skills || []).length} skills
                  found
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[rgba(28,25,23,0.06)]">
                <span className="text-[#78716c]">Projects:</span>
                <span className="font-semibold text-[#1c1917]">
                  {(parsedPreview.draft.projects || []).length} project(s)
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[rgba(28,25,23,0.06)]">
                <span className="text-[#78716c]">Experience:</span>
                <span className="font-semibold text-[#1c1917]">
                  {(parsedPreview.draft.experience || []).length} role(s)
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#78716c]">Education / Degrees:</span>
                <span className="font-semibold text-[#1c1917]">
                  {(parsedPreview.draft.education || []).length} degree(s)
                </span>
              </div>
            </div>

            {parsedPreview.warnings.length > 0 && (
              <div className="p-3 bg-[#fbf3e6] border border-[#96601b]/20 rounded-xl text-xs space-y-1">
                <span className="font-semibold text-[#96601b] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Parser Notices:
                </span>
                {parsedPreview.warnings.map((w, idx) => (
                  <p key={idx} className="text-[#78716c] ml-5">
                    &bull; {w}
                  </p>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setParsedPreview(null)}
              >
                Cancel (Keep Current)
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  applyParsedDraft(
                    parsedPreview.draft,
                    parsedPreview.warnings,
                    parsedPreview.sourceLabel,
                  );
                  setParsedPreview(null);
                }}
              >
                Apply Extracted Profile &rarr;
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
