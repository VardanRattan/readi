"use client";

import React, { useState, useEffect, use, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { api } from "@/lib/api";
import { Analysis, AnalysisSummary } from "@/lib/types";
import { DecisionBanner } from "@/components/DecisionBanner";
import { ScoreDisplay } from "@/components/ScoreDisplay";
import { PillarChart } from "@/components/PillarChart";
import { SkillDiagnosisTabs } from "@/components/SkillDiagnosisTabs";
import { RoadmapPanel } from "@/components/RoadmapPanel";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, Printer, AlertCircle, Share2, Layers } from "lucide-react";

function AnalysisDashboardContent({ id }: { id: string }) {
  const router = useRouter();
  const { showToast, setActiveProfileId } = useWorkspace();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [siblingAnalyses, setSiblingAnalyses] = useState<AnalysisSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isCoaching, setIsCoaching] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleTriggerCoach = async () => {
    if (!analysis || isCoaching) return;
    setIsCoaching(true);
    try {
      const updated = await api.coachAnalysis(analysis.id);
      setAnalysis(updated);
      if (updated.coaching_status === "enhanced") {
        showToast("Presentation advice polished on GPU", "success");
      } else if (updated.coaching_status === "fallback") {
        showToast(
          "AI coach timed out or offline; keeping deterministic roadmap",
          "info",
        );
      } else {
        showToast(
          "AI coaching is disabled; deterministic roadmap active",
          "info",
        );
      }
    } catch (err: unknown) {
      console.warn("Coaching error:", err);
      showToast(
        "AI coaching unavailable; preserving deterministic roadmap",
        "info",
      );
    } finally {
      setIsCoaching(false);
    }
  };

  useEffect(() => {
    async function loadAnalysis() {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const data = await api.getAnalysis(id);
        setAnalysis(data);
        if (data?.profile_id) {
          try {
            const list = await api.getAnalyses(data.profile_id);
            setSiblingAnalyses(list);
          } catch {
            // Non-fatal if list fetch fails
          }
        }
      } catch (err: unknown) {
        console.error("Failed to load analysis:", err);
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load report",
        );
      } finally {
        setIsLoading(false);
      }
    }
    loadAnalysis();
  }, [id]);

  const handleCopyShareLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      showToast("Evaluation report link copied to clipboard", "success");
    }
  };

  // Handle What-If Simulator Checkbox Toggle
  const handleToggleStep = async (stepId: string) => {
    if (!analysis || isSimulating) return;

    const currentCompleted = analysis.completed_roadmap_ids || [];
    const newCompleted = currentCompleted.includes(stepId)
      ? currentCompleted.filter((sid) => sid !== stepId)
      : [...currentCompleted, stepId];

    setIsSimulating(true);
    try {
      const result = await api.patchSimulator(analysis.id, newCompleted);
      setAnalysis((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          completed_roadmap_ids: result.completed_roadmap_ids,
          simulated_jd_compatibility_score:
            result.simulated_jd_compatibility_score,
          simulated_job_readiness_score: result.simulated_job_readiness_score,
          simulated_pillar_scores: result.simulated_pillar_scores,
          simulated_decision_verdict: result.simulated_decision_verdict,
        };
      });
    } catch (err: unknown) {
      console.error("Simulator error:", err);
      showToast("Simulator update failed; check backend connection", "error");
    } finally {
      setIsSimulating(false);
    }
  };

  // Reset Simulation
  const handleResetSimulation = async () => {
    if (!analysis || isSimulating) return;
    setIsSimulating(true);
    try {
      const result = await api.patchSimulator(analysis.id, []);
      setAnalysis((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          completed_roadmap_ids: [],
          simulated_jd_compatibility_score:
            result.simulated_jd_compatibility_score,
          simulated_job_readiness_score: result.simulated_job_readiness_score,
          simulated_pillar_scores: result.simulated_pillar_scores,
          simulated_decision_verdict: result.simulated_decision_verdict,
        };
      });
    } catch (err: unknown) {
      console.error("Reset error:", err);
      showToast(
        "Failed to reset simulation; check backend connection",
        "error",
      );
    } finally {
      setIsSimulating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-[rgba(28,25,23,0.06)] rounded-xl w-1/3"></div>
        <div className="h-24 bg-white rounded-2xl border border-[rgba(28,25,23,0.08)]"></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-64 bg-white rounded-2xl border border-[rgba(28,25,23,0.08)]"></div>
          <div className="lg:col-span-7 h-64 bg-white rounded-2xl border border-[rgba(28,25,23,0.08)]"></div>
        </div>
      </div>
    );
  }

  if (errorMessage || !analysis) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#fee2e2] text-[#b91c1c] flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#1c1917]">
          Evaluation Report Not Found
        </h1>
        <p className="text-sm text-[#57534e]">
          {errorMessage ||
            "The requested analysis ID does not exist or may have been deleted."}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button onClick={() => router.push("/")} variant="secondary">
            Back to Workspace
          </Button>
          <Button onClick={() => router.push("/analyze")}>
            Run New Analysis
          </Button>
        </div>
      </div>
    );
  }

  const hasSimulation = (analysis.completed_roadmap_ids || []).length > 0;
  const currentVerdict = hasSimulation
    ? analysis.simulated_decision_verdict
    : analysis.decision_verdict;
  const currentCompat = hasSimulation
    ? analysis.simulated_jd_compatibility_score
    : analysis.jd_compatibility_score;
  const currentReadiness = hasSimulation
    ? analysis.simulated_job_readiness_score
    : analysis.job_readiness_score;
  const currentPillars = hasSimulation
    ? analysis.simulated_pillar_scores
    : analysis.pillar_scores;

  let currentNextBestAction = analysis.next_best_action;
  if (hasSimulation) {
    if (currentVerdict === "Ready to Apply") {
      currentNextBestAction =
        "Profile meets or exceeds target role threshold. Submit application with existing and simulated project proof.";
    } else {
      const completedSet = new Set(analysis.completed_roadmap_ids || []);
      const nextStep = (analysis.roadmap || []).find(
        (s) => !completedSet.has(s.id),
      );
      if (nextStep) {
        currentNextBestAction = `Complete next priority: ${nextStep.skill} proof project (${nextStep.estimated_hours}h estimated)`;
      } else {
        currentNextBestAction =
          "All listed role gaps are simulated. Add work experience or broader project depth to pass the final threshold.";
      }
    }
  }

  return (
    <div className="screen analysis-screen pb-12">
      {/* Context Top Header Strip */}
      <div className="analysis-header">
        <div>
          <div className="breadcrumb flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#78716c] mb-1">
            <Link
              href="/"
              className="hover:text-[#1c1917] transition-colors flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Workspace
            </Link>
            <span>/</span>
            <span>Evaluation Report</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1c1917]">
            {analysis.profile_name}{" "}
            <span className="text-[#78716c] font-normal font-sans text-xl sm:text-2xl">
              &rarr;
            </span>{" "}
            {analysis.jd_title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#57534e]">
            <span>{analysis.jd_company}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            onClick={handleCopyShareLink}
            variant="secondary"
            size="sm"
            title="Copy report share link"
          >
            <Share2 className="w-3.5 h-3.5 mr-1" />
            Share
          </Button>
          <Button
            onClick={() => router.push("/analyze")}
            variant="secondary"
            size="sm"
          >
            Analyze Another JD
          </Button>
          <Button
            onClick={() => window.print()}
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex text-xs items-center gap-1.5"
            aria-label="Print Report"
            title="Print or export PDF report"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </Button>
        </div>
      </div>

      {/* Sibling Role Switcher Strip */}
      {siblingAnalyses.length > 1 && (
        <div className="p-3 bg-white/90 border border-[rgba(28,25,23,0.08)] rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#1c1917] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#2f5d50]" />
              Other Evaluations for {analysis.profile_name}:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {siblingAnalyses.map((s) => (
                <Link
                  key={s.id}
                  href={`/analysis/${s.id}`}
                  className={`px-3 py-1 rounded-xl border text-xs font-medium transition-all ${
                    s.id === analysis.id
                      ? "bg-[#2f5d50] text-[#f8f6f1] border-[#2f5d50] font-bold shadow-2xs"
                      : "bg-[#f8f6f1] text-[#57534e] hover:text-[#1c1917] hover:bg-[#efece4] border-[rgba(28,25,23,0.1)]"
                  }`}
                >
                  {s.jd_title} (
                  <span className="font-mono font-bold">
                    {s.job_readiness_score.toFixed(0)}%
                  </span>
                  )
                </Link>
              ))}
            </div>
          </div>
          <Link
            href="/compare"
            className="text-xs font-semibold text-[#2f5d50] hover:underline flex items-center gap-1 shrink-0"
          >
            Compare All ({siblingAnalyses.length}) &rarr;
          </Link>
        </div>
      )}

      {/* Band 0: Application Decision Verdict Banner */}
      <DecisionBanner
        verdict={currentVerdict}
        nextBestAction={currentNextBestAction}
      />

      {/* Band 1: Executive Score Overview (12 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5">
          <ScoreDisplay
            compatScore={currentCompat}
            readinessScore={currentReadiness}
            initialCompatScore={analysis.jd_compatibility_score}
            initialReadinessScore={analysis.job_readiness_score}
            summaryText={analysis.summary_text}
            isSimulated={hasSimulation}
            onResetSimulation={handleResetSimulation}
            isResetting={isSimulating}
          />
        </div>
        <div className="lg:col-span-7">
          <PillarChart scores={currentPillars} />
        </div>
      </div>

      {/* Band 2: Core Diagnostic Split (12 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <SkillDiagnosisTabs
            breakdown={analysis.skill_breakdown}
            onEditProfile={() => {
              setActiveProfileId(analysis.profile_id);
              router.push("/profile");
            }}
          />
        </div>
        <div className="lg:col-span-5">
          <RoadmapPanel
            roadmap={analysis.roadmap}
            completedRoadmapIds={analysis.completed_roadmap_ids || []}
            onToggleStep={handleToggleStep}
            isSimulating={isSimulating}
            coachingStatus={analysis.coaching_status}
            onTriggerCoach={handleTriggerCoach}
            isCoaching={isCoaching}
          />
        </div>
      </div>
    </div>
  );
}

export default function AnalysisDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-[#78716c]">
          Loading evaluation report...
        </div>
      }
    >
      <AnalysisDashboardContent id={resolvedParams.id} />
    </Suspense>
  );
}
