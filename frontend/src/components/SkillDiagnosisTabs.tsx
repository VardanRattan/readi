"use client";

import React, { useState } from "react";
import { SkillBreakdown, SkillMatch } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { EvidenceDialog } from "@/components/EvidenceDialog";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  ChevronDown,
  PencilLine,
} from "lucide-react";

interface SkillDiagnosisTabsProps {
  breakdown: SkillBreakdown;
  onEditProfile: () => void;
}

export function SkillDiagnosisTabs({
  breakdown,
  onEditProfile,
}: SkillDiagnosisTabsProps) {
  const [activeTab, setActiveTab] = useState<
    "all" | "strong" | "weak" | "missing"
  >("all");
  const [inspectItem, setInspectItem] = useState<SkillMatch | null>(null);
  const [expandedSkills, setExpandedSkills] = useState<Set<string>>(new Set());

  const strong = breakdown.strong || [];
  const weak = breakdown.weak || [];
  const missing = breakdown.missing || [];

  const toggleExpand = (skill: string) => {
    setExpandedSkills((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) next.delete(skill);
      else next.add(skill);
      return next;
    });
  };

  const toggleAll = () => {
    const allSkills = [...strong, ...weak].map((s) => s.skill);
    if (expandedSkills.size === allSkills.length) {
      setExpandedSkills(new Set());
    } else {
      setExpandedSkills(new Set(allSkills));
    }
  };

  return (
    <>
      <div className="diagnosis-panel bg-white border border-[rgba(28,25,23,0.09)] rounded-2xl shadow-2xs overflow-hidden">
        {/* Header: Title and Actions */}
        <div className="p-5 border-b border-[rgba(28,25,23,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#1c1917]">
              Where the match comes from
            </h3>
            <p className="text-xs text-[#78716c] mt-0.5">
              Review the profile source and match signal. Readi does not
              independently verify profile claims.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2f5d50] bg-[#eaf1ee] hover:bg-[#dbe7e2] border border-[#2f5d50]/20 rounded-xl transition-colors cursor-pointer"
            >
              <PencilLine className="w-3.5 h-3.5" />
              Correct profile
            </button>
            <button
              type="button"
              onClick={toggleAll}
              className="px-3 py-1.5 text-xs font-semibold text-[#57534e] hover:text-[#1c1917] bg-[#f8f6f1] hover:bg-[#ede8dc] border border-[rgba(28,25,23,0.1)] rounded-xl transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#2f5d50] focus-visible:outline-hidden"
            >
              {expandedSkills.size > 0 ? "Collapse All" : "Expand All"}
            </button>
          </div>
        </div>

        {/* Dedicated Tab Bar Row */}
        <div className="px-5 py-2.5 bg-[#fbfaf8] border-b border-[rgba(28,25,23,0.06)] flex items-center overflow-x-auto">
          <div
            role="tablist"
            aria-label="Skill evidence categories"
            className="inline-flex bg-[#f1ede4] p-1 rounded-xl text-xs font-semibold gap-0.5"
          >
            <button
              type="button"
              id="tab-all"
              role="tab"
              aria-selected={activeTab === "all"}
              aria-controls="skills-diagnosis-panel"
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#2f5d50] focus-visible:outline-hidden ${
                activeTab === "all"
                  ? "bg-white text-[#1c1917] shadow-2xs font-bold"
                  : "text-[#57534e] hover:text-[#1c1917]"
              }`}
            >
              All ({strong.length + weak.length + missing.length})
            </button>
            <button
              type="button"
              id="tab-strong"
              role="tab"
              aria-selected={activeTab === "strong"}
              aria-controls="skills-diagnosis-panel"
              onClick={() => setActiveTab("strong")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#2f5d50] focus-visible:outline-hidden ${
                activeTab === "strong"
                  ? "bg-white text-[#2f5d50] shadow-2xs font-bold"
                  : "text-[#57534e] hover:text-[#2f5d50]"
              }`}
            >
              Strong evidence ({strong.length})
            </button>
            <button
              type="button"
              id="tab-weak"
              role="tab"
              aria-selected={activeTab === "weak"}
              aria-controls="skills-diagnosis-panel"
              onClick={() => setActiveTab("weak")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#2f5d50] focus-visible:outline-hidden ${
                activeTab === "weak"
                  ? "bg-white text-[#b45309] shadow-2xs font-bold"
                  : "text-[#57534e] hover:text-[#b45309]"
              }`}
            >
              Limited evidence ({weak.length})
            </button>
            <button
              type="button"
              id="tab-missing"
              role="tab"
              aria-selected={activeTab === "missing"}
              aria-controls="skills-diagnosis-panel"
              onClick={() => setActiveTab("missing")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#2f5d50] focus-visible:outline-hidden ${
                activeTab === "missing"
                  ? "bg-white text-[#b91c1c] shadow-2xs font-bold"
                  : "text-[#57534e] hover:text-[#b91c1c]"
              }`}
            >
              Missing ({missing.length})
            </button>
          </div>
        </div>

        {/* Rows List */}
        <div
          id="skills-diagnosis-panel"
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="divide-y divide-[rgba(28,25,23,0.08)]"
        >
          {/* Strong Rows */}
          {(activeTab === "all" || activeTab === "strong") &&
            strong.map((item, idx) => {
              const isExpanded = expandedSkills.has(item.skill);
              return (
                <div
                  key={`strong-${item.skill}-${idx}`}
                  className="p-4 hover:bg-[#faf8f5] transition-colors flex flex-col gap-2 cursor-pointer group focus-visible:ring-2 focus-visible:ring-[#2f5d50] focus-visible:outline-hidden"
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleExpand(item.skill)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleExpand(item.skill);
                    }
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <CheckCircle2 className="w-5 h-5 text-[#2f5d50] shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-bold text-sm text-[#1c1917] group-hover:text-[#2f5d50] transition-colors">
                            {item.skill}
                          </span>
                          <Badge variant="strong" className="text-xs uppercase">
                            Strong evidence
                          </Badge>
                          <span className="text-xs font-semibold uppercase text-[#78716c] bg-[#f1ede4] px-1.5 py-0.5 rounded">
                            {item.tier}
                          </span>
                          <span className="text-xs font-mono text-[#78716c]">
                            Match: {item.match_type}{" "}
                            {item.confidence < 1.0
                              ? `(${Math.round(item.confidence * 100)}%)`
                              : ""}
                          </span>
                        </div>

                        {/* Inline source evidence */}
                        <div className="text-xs text-[#24493f] bg-[#eaf1ee]/70 border border-[#2f5d50]/15 rounded-lg px-2.5 py-1.5 mt-1 leading-relaxed">
                          <span className="font-semibold text-[#1c1917]">
                            {item.evidence_source}:
                          </span>{" "}
                          {item.evidence_snippet}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#78716c] shrink-0 pt-0.5">
                      <span className="hidden sm:inline text-xs font-medium">
                        {isExpanded ? "Collapse" : "Expand"}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isExpanded ? "transform rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>

                  {/* Expanded Accordion Drawer */}
                  {isExpanded && (
                    <div className="mt-2 ml-8 p-3.5 bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl space-y-2 text-xs animate-in fade-in duration-150">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2 border-b border-[rgba(28,25,23,0.06)]">
                        <div>
                          <span className="text-[#78716c] block text-xs uppercase font-mono">
                            Evidence signal
                          </span>
                          <strong className="text-[#2f5d50]">
                            Strong profile match
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#78716c] block text-xs uppercase font-mono">
                            Match method
                          </span>
                          <span className="font-mono text-[#57534e]">
                            {item.match_type} (
                            {Math.round(item.confidence * 100)}% confidence)
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[#78716c] block text-xs uppercase font-mono mb-0.5">
                          What this means
                        </span>
                        <p className="text-[#57534e] leading-relaxed">
                          Readi found this skill in the profile source shown
                          above. This is a match to profile text, not an
                          independent verification of the work.
                        </p>
                      </div>
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectItem(item);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2f5d50] hover:underline"
                        >
                          <Eye className="w-3 h-3" /> View evidence details
                          &rarr;
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

          {/* Weak Rows */}
          {(activeTab === "all" || activeTab === "weak") &&
            weak.map((item, idx) => {
              const isExpanded = expandedSkills.has(item.skill);
              return (
                <div
                  key={`weak-${item.skill}-${idx}`}
                  className="p-4 hover:bg-[#faf8f5] transition-colors flex flex-col gap-2 cursor-pointer group focus-visible:ring-2 focus-visible:ring-[#2f5d50] focus-visible:outline-hidden"
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleExpand(item.skill)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleExpand(item.skill);
                    }
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <AlertTriangle className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-bold text-sm text-[#1c1917] group-hover:text-[#b45309] transition-colors">
                            {item.skill}
                          </span>
                          <Badge variant="weak" className="text-xs uppercase">
                            Limited evidence
                          </Badge>
                          <span className="text-xs font-semibold uppercase text-[#78716c] bg-[#f1ede4] px-1.5 py-0.5 rounded">
                            {item.tier}
                          </span>
                          <span className="text-xs font-mono text-[#78716c]">
                            Match: {item.match_type}{" "}
                            {item.confidence < 1.0
                              ? `(${Math.round(item.confidence * 100)}%)`
                              : ""}
                          </span>
                        </div>

                        {/* Inline Evidence Line */}
                        <div className="text-xs text-[#96601b] bg-[#fbf3e6] border border-[#96601b]/20 rounded-lg px-2.5 py-1.5 mt-1 leading-relaxed">
                          <span className="font-semibold text-[#1c1917]">
                            {item.evidence_source}:
                          </span>{" "}
                          {item.evidence_snippet}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#78716c] shrink-0 pt-0.5">
                      <span className="hidden sm:inline text-xs font-medium">
                        {isExpanded ? "Collapse" : "Expand"}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isExpanded ? "transform rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>

                  {/* Expanded Accordion Drawer */}
                  {isExpanded && (
                    <div className="mt-2 ml-8 p-3.5 bg-[#fbf3e6]/60 border border-[#96601b]/20 rounded-xl space-y-2 text-xs animate-in fade-in duration-150">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2 border-b border-[rgba(28,25,23,0.06)]">
                        <div>
                          <span className="text-[#78716c] block text-xs uppercase font-mono">
                            Evidence signal
                          </span>
                          <strong className="text-[#96601b]">
                            Limited profile match
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#78716c] block text-xs uppercase font-mono">
                            Match method
                          </span>
                          <span className="font-mono text-[#57534e]">
                            {item.match_type} (
                            {Math.round(item.confidence * 100)}% confidence)
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[#78716c] block text-xs uppercase font-mono mb-0.5">
                          What to review
                        </span>
                        <p className="text-[#57534e] leading-relaxed">
                          Readi found a possible match in the source shown
                          above, but it did not meet the strong-evidence
                          threshold. Confirm the excerpt is accurate and add a
                          concrete project or experience example if available.
                        </p>
                      </div>
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectItem(item);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#96601b] hover:underline"
                        >
                          <Eye className="w-3 h-3" /> View evidence details
                          &rarr;
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

          {/* Missing Rows */}
          {(activeTab === "all" || activeTab === "missing") &&
            missing.map((item, idx) => (
              <div
                key={`missing-${item.skill}-${idx}`}
                className="p-4 hover:bg-[#faf8f5] transition-colors flex items-start gap-3.5"
              >
                <XCircle className="w-5 h-5 text-[#b91c1c] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-bold text-sm text-[#1c1917]">
                      {item.skill}
                    </span>
                    <Badge variant="missing" className="text-xs uppercase">
                      Missing
                    </Badge>
                    <span className="text-xs font-semibold uppercase text-[#78716c] bg-[#f1ede4] px-1.5 py-0.5 rounded">
                      {item.tier}
                    </span>
                  </div>
                  {/* Inline Evidence Line */}
                  <div className="text-xs text-[#991b1b] bg-[#fee2e2]/60 border border-[#b91c1c]/15 rounded-lg px-2.5 py-1.5 mt-1 leading-relaxed">
                    {item.reason}
                  </div>
                </div>
              </div>
            ))}

          {/* Empty States */}
          {activeTab === "strong" && strong.length === 0 && (
            <div className="p-8 text-center text-xs text-[#78716c]">
              No strong profile matches found in this evaluation. Add concrete
              project or experience details to support more skills.
            </div>
          )}
          {activeTab === "weak" && weak.length === 0 && (
            <div className="p-8 text-center text-xs text-[#2f5d50]">
              No limited-evidence matches found in this evaluation.
            </div>
          )}
          {activeTab === "missing" && missing.length === 0 && (
            <div className="p-8 text-center text-xs text-[#2f5d50]">
              Zero missing requirements! Your profile covers every core and
              preferred skill for this role.
            </div>
          )}
        </div>
      </div>

      <EvidenceDialog item={inspectItem} onClose={() => setInspectItem(null)} />
    </>
  );
}
