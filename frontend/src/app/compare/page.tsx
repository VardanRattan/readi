"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { api } from "@/lib/api";
import { AnalysisSummary } from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  Layers,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Plus,
  RotateCcw,
  AlertCircle,
} from "lucide-react";

export default function ComparePage() {
  const router = useRouter();
  const { profiles, activeProfileId, setActiveProfileId } = useWorkspace();
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<
    "compat" | "readiness" | "title" | "verdict"
  >("readiness");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const [loadError, setLoadError] = useState<string | null>(null);

  const handleSort = (field: "compat" | "readiness" | "title" | "verdict") => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "title" ? "asc" : "desc");
    }
  };

  const sortedAnalyses = [...analyses].sort((a, b) => {
    let valA: string | number = 0;
    let valB: string | number = 0;
    if (sortBy === "compat") {
      valA = a.jd_compatibility_score;
      valB = b.jd_compatibility_score;
    } else if (sortBy === "readiness") {
      valA = a.job_readiness_score;
      valB = b.job_readiness_score;
    } else if (sortBy === "title") {
      valA = a.jd_title.toLowerCase();
      valB = b.jd_title.toLowerCase();
    } else if (sortBy === "verdict") {
      valA = a.decision_verdict;
      valB = b.decision_verdict;
    }
    if (valA < valB) return sortDir === "asc" ? -1 : 1;
    if (valA > valB) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  const highestFitId =
    analyses.length > 1
      ? [...analyses].sort((a, b) => {
          const scoreA = (a.jd_compatibility_score + a.job_readiness_score) / 2;
          const scoreB = (b.jd_compatibility_score + b.job_readiness_score) / 2;
          return scoreB - scoreA;
        })[0]?.id
      : null;

  const loadAnalyses = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const data = await api.getAnalyses(activeProfileId || undefined);
      setAnalyses(data);
    } catch (err: unknown) {
      console.error("Failed to fetch analyses:", err);
      setLoadError(
        err instanceof Error ? err.message : "Failed to load comparisons",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function fetchAnalyses() {
      try {
        setIsLoading(true);
        setLoadError(null);
        const data = await api.getAnalyses(activeProfileId || undefined);
        if (active) setAnalyses(data);
      } catch (err: unknown) {
        if (!active) return;
        console.error("Failed to fetch analyses:", err);
        setLoadError(
          err instanceof Error ? err.message : "Failed to load comparisons",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }
    fetchAnalyses();
    return () => {
      active = false;
    };
  }, [activeProfileId]);

  return (
    <div className="screen compare-screen pb-12">
      <div className="compare-header">
        <div>
          <h1 className="page-title">See where you fit.</h1>
          <p className="page-description">
            Compare compatibility and readiness across roles, then open any
            review for the evidence behind the scores.
          </p>
        </div>

        {/* Profile Switcher Filter */}
        <label className="compare-profile-filter">
          <span className="text-xs text-[#78716c] font-medium">PROFILE</span>
          <select
            value={activeProfileId}
            onChange={(e) => setActiveProfileId(e.target.value)}
            className="text-xs p-2 bg-white border border-[rgba(28,25,23,0.18)] rounded-xl outline-none focus:border-[#2f5d50] cursor-pointer"
            aria-label="Select profile for comparison"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.is_preset ? "Preset" : "Custom"})
              </option>
            ))}
          </select>
        </label>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-[#78716c] animate-pulse">
          Loading comparison data...
        </div>
      ) : loadError ? (
        <Card className="text-center py-12 space-y-4 max-w-lg mx-auto border-[#9c433b]/25 bg-[#faeceb]/50">
          <AlertCircle className="w-10 h-10 text-[#9c433b] mx-auto" />
          <h3 className="font-display text-lg font-bold text-[#1c1917]">
            Failed to Load Comparisons
          </h3>
          <p className="text-xs text-[#57534e]">{loadError}</p>
          <Button onClick={loadAnalyses} size="sm">
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Retry Connection
          </Button>
        </Card>
      ) : analyses.length === 0 ? (
        <Card className="text-center py-12 space-y-4 max-w-lg mx-auto">
          <Layers className="w-10 h-10 text-[#78716c] mx-auto opacity-50" />
          <h3 className="font-display text-lg font-bold text-[#1c1917]">
            No Evaluations Found for Candidate
          </h3>
          <p className="text-xs text-[#57534e]">
            Evaluate this candidate against one or more job descriptions to
            unlock side-by-side role comparison.
          </p>
          <Button onClick={() => router.push("/analyze")} size="sm">
            Run First Evaluation &rarr;
          </Button>
        </Card>
      ) : (
        <>
          {/* Single-Item Comparison Callout */}
          {analyses.length === 1 && (
            <div className="p-4 bg-white border border-[rgba(28,25,23,0.09)] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs mb-4 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-[#2f5d50] shrink-0" />
                <span>
                  <strong>1 Role Evaluation on Record:</strong> Evaluate this
                  candidate against a 2nd job description to unlock comparative
                  ranking and fit delta diagnostics.
                </span>
              </div>
              <Button
                onClick={() => router.push("/analyze")}
                size="sm"
                variant="secondary"
                className="shrink-0 text-xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Evaluate 2nd Role
              </Button>
            </div>
          )}

          {/* Mobile Stacked Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {sortedAnalyses.map((a) => (
              <Card key={`card-${a.id}`} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-sm text-[#1c1917]">
                        {a.jd_title}
                      </span>
                      {a.id === highestFitId && (
                        <Badge variant="strong" className="text-xs">
                          Top Fit
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-[#57534e] mt-0.5">
                      {a.jd_company} &middot;{" "}
                      <span className="capitalize">{a.jd_level}</span>
                    </div>
                  </div>
                  <Badge
                    variant={
                      a.decision_verdict === "Ready to Apply"
                        ? "strong"
                        : a.decision_verdict === "Build Proof First"
                          ? "weak"
                          : "missing"
                    }
                  >
                    {a.decision_verdict}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 p-2.5 bg-[#f8f6f1] rounded-xl text-xs">
                  <div>
                    <span className="text-xs uppercase text-[#78716c] block">
                      Compatibility
                    </span>
                    <strong className="font-mono text-sm text-[#1c1917] num-tabular">
                      {a.jd_compatibility_score.toFixed(1)}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs uppercase text-[#78716c] block">
                      Readiness
                    </span>
                    <strong className="font-mono text-sm text-[#2f5d50] num-tabular">
                      {a.job_readiness_score.toFixed(1)}%
                    </strong>
                  </div>
                </div>

                <div className="p-3 bg-[#f8f6f1] rounded-xl border border-[rgba(28,25,23,0.06)] space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#b45309] block text-[11px] mb-1">
                      Required gaps:
                    </span>
                    {a.top_required_gaps && a.top_required_gaps.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {a.top_required_gaps.map((gap, i) => (
                          <span
                            key={i}
                            className="text-[11px] bg-[#fbf3e6] text-[#96601b] border border-[#96601b]/20 px-2 py-0.5 rounded-md font-medium"
                          >
                            {gap}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#78716c] italic">
                        None surfaced
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="font-semibold text-[#2f5d50] block text-[11px] mb-1">
                      Strong requirements:
                    </span>
                    {a.top_required_strengths &&
                    a.top_required_strengths.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {a.top_required_strengths.map((str, i) => (
                          <span
                            key={i}
                            className="text-[11px] bg-[#eaf1ee] text-[#24493f] border border-[#2f5d50]/20 px-2 py-0.5 rounded-md font-medium"
                          >
                            {str}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#78716c] italic">
                        No strong required evidence
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <span className="text-[#2f5d50]">
                      {a.strong_count} Strong
                    </span>
                    <span>&middot;</span>
                    <span className="text-[#b45309]">{a.weak_count} Weak</span>
                    <span>&middot;</span>
                    <span className="text-[#b91c1c]">
                      {a.missing_count} Missing
                    </span>
                  </div>
                  <Link
                    href={`/analysis/${a.id}`}
                    className="px-3 py-1.5 rounded-lg border border-[rgba(28,25,23,0.14)] bg-white hover:bg-[#f1ede4] text-xs font-semibold text-[#1c1917] transition-colors shrink-0"
                  >
                    Open Report &rarr;
                  </Link>
                </div>
              </Card>
            ))}

            {analyses.length === 1 && (
              <Link
                href="/analyze"
                className="border-2 border-dashed border-[rgba(28,25,23,0.18)] hover:border-[#2f5d50] p-6 rounded-2xl flex flex-col items-center justify-center text-center gap-2 text-xs text-[#57534e] hover:text-[#2f5d50] transition-colors bg-white/50"
              >
                <Plus className="w-5 h-5 text-[#2f5d50]" />
                <span className="font-bold text-sm text-[#1c1917]">
                  + Evaluate Against Another Role
                </span>
                <span>
                  Compare candidate fit side-by-side with trade-off analysis
                </span>
              </Link>
            )}
          </div>

          {/* Desktop Comparison Table (>= 768px) */}
          <div className="hidden md:block compare-table bg-white border border-[rgba(28,25,23,0.09)] rounded-2xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f8f6f1] border-b border-[rgba(28,25,23,0.08)] text-[#78716c] uppercase tracking-wider text-xs font-semibold">
                    <th
                      className="p-4 min-w-[210px] cursor-pointer hover:text-[#1c1917] select-none"
                      onClick={() => handleSort("title")}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Target Role &amp; Company</span>
                        {sortBy === "title" ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#2f5d50]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#2f5d50]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th className="p-4 w-20 text-center">Level</th>
                    <th
                      className="p-4 w-28 text-center cursor-pointer hover:text-[#1c1917] select-none"
                      onClick={() => handleSort("compat")}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>Compatibility</span>
                        {sortBy === "compat" ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#2f5d50]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#2f5d50]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th
                      className="p-4 w-28 text-center cursor-pointer hover:text-[#1c1917] select-none"
                      onClick={() => handleSort("readiness")}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>Readiness</span>
                        {sortBy === "readiness" ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#2f5d50]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#2f5d50]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th className="p-4 min-w-[280px]">
                      Proof &amp; Requirements Breakdown
                    </th>
                    <th
                      className="p-4 w-36 text-center cursor-pointer hover:text-[#1c1917] select-none"
                      onClick={() => handleSort("verdict")}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>Verdict</span>
                        {sortBy === "verdict" ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#2f5d50]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#2f5d50]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th className="p-4 w-28 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(28,25,23,0.08)]">
                  {sortedAnalyses.map((a) => (
                    <tr
                      key={a.id}
                      className="hover:bg-[#faf8f5] transition-colors"
                    >
                      <td className="p-4 min-w-[210px]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#1c1917]">
                            {a.jd_title}
                          </span>
                          {a.id === highestFitId && (
                            <Badge variant="strong" className="text-xs">
                              Top Fit
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-[#57534e] mt-0.5">
                          {a.jd_company}
                        </div>
                      </td>
                      <td className="p-4 w-20 text-center">
                        <Badge variant="neutral" className="capitalize text-xs">
                          {a.jd_level}
                        </Badge>
                      </td>
                      <td className="p-4 w-28 text-center font-mono font-bold text-sm text-[#1c1917] num-tabular">
                        {a.jd_compatibility_score.toFixed(1)}%
                      </td>
                      <td className="p-4 w-28 text-center font-mono font-bold text-sm text-[#2f5d50] num-tabular">
                        {a.job_readiness_score.toFixed(1)}%
                      </td>
                      <td className="p-4 min-w-[280px]">
                        <div className="flex items-center gap-2 text-xs font-mono mb-2">
                          <span className="text-[#2f5d50] font-semibold">
                            {a.strong_count} Strong
                          </span>
                          <span className="text-[#a8a29e]">&middot;</span>
                          <span className="text-[#b45309] font-semibold">
                            {a.weak_count} Weak
                          </span>
                          <span className="text-[#a8a29e]">&middot;</span>
                          <span className="text-[#b91c1c] font-semibold">
                            {a.missing_count} Missing
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] font-mono uppercase font-bold text-[#b45309] mr-0.5">
                              Gaps:
                            </span>
                            {a.top_required_gaps &&
                            a.top_required_gaps.length > 0 ? (
                              a.top_required_gaps.map((gap, i) => (
                                <span
                                  key={i}
                                  className="text-[11px] bg-[#fbf3e6] text-[#96601b] border border-[#96601b]/20 px-1.5 py-0.5 rounded-md font-medium"
                                >
                                  {gap}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-[#78716c] italic">
                                None surfaced
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] font-mono uppercase font-bold text-[#2f5d50] mr-0.5">
                              Strong:
                            </span>
                            {a.top_required_strengths &&
                            a.top_required_strengths.length > 0 ? (
                              a.top_required_strengths.map((str, i) => (
                                <span
                                  key={i}
                                  className="text-[11px] bg-[#eaf1ee] text-[#24493f] border border-[#2f5d50]/20 px-1.5 py-0.5 rounded-md font-medium"
                                >
                                  {str}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-[#78716c] italic">
                                No strong required evidence
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 w-36 text-center">
                        <Badge
                          variant={
                            a.decision_verdict === "Ready to Apply"
                              ? "strong"
                              : a.decision_verdict === "Build Proof First"
                                ? "weak"
                                : "missing"
                          }
                        >
                          {a.decision_verdict}
                        </Badge>
                      </td>
                      <td className="p-4 text-right">
                        <Link
                          href={`/analysis/${a.id}`}
                          className="px-3 py-1.5 rounded-lg border border-[rgba(28,25,23,0.14)] bg-white hover:bg-[#f1ede4] text-xs font-semibold text-[#1c1917] transition-colors inline-block"
                        >
                          Open Report &rarr;
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
