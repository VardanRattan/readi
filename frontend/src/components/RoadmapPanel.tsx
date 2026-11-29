"use client";

import React, { useState } from "react";
import { RoadmapStep } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { ProjectBlueprintModal } from "@/components/ProjectBlueprintModal";
import {
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  BookOpen,
  Compass,
  Sliders,
} from "lucide-react";

interface RoadmapPanelProps {
  roadmap: RoadmapStep[];
  completedRoadmapIds: string[];
  onToggleStep: (stepId: string) => void;
  isSimulating: boolean;
  coachingStatus?: string;
  onTriggerCoach?: () => void;
  isCoaching?: boolean;
}

export function RoadmapPanel({
  roadmap,
  completedRoadmapIds,
  onToggleStep,
  isSimulating,
  coachingStatus,
  onTriggerCoach,
  isCoaching = false,
}: RoadmapPanelProps) {
  const completedSet = new Set(completedRoadmapIds);
  const [selectedBlueprintStep, setSelectedBlueprintStep] =
    useState<RoadmapStep | null>(null);

  return (
    <div className="roadmap-panel bg-white border border-[rgba(28,25,23,0.09)] rounded-2xl shadow-2xs overflow-hidden h-full flex flex-col justify-between">
      <div>
        <div className="roadmap-header p-5 border-b border-[rgba(28,25,23,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#1c1917]">
              Build proof, close the gaps
            </h3>
            <p className="text-xs text-[#78716c] mt-0.5">
              A prioritized plan, ordered so each step builds on the last.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {coachingStatus === "enhanced" ? (
              <Badge variant="coach" className="text-xs">
                <Cpu className="w-3 h-3" />
                Coach Enhanced
              </Badge>
            ) : onTriggerCoach ? (
              <button
                type="button"
                onClick={onTriggerCoach}
                disabled={isCoaching}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-[#e0e7ff] text-[#4338ca] hover:bg-[#c7d2fe] border border-[#4338ca]/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Cpu className="w-3 h-3" />
                {isCoaching ? "Generating review..." : "Enhance with coach"}
              </button>
            ) : null}
          </div>
        </div>

        {/* What-If Simulator Active Banner */}
        {completedRoadmapIds.length > 0 && (
          <div className="p-3 bg-[#fbf3e6] border-b border-[#96601b]/20 flex items-center justify-between gap-2 text-xs text-[#96601b]">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#96601b] shrink-0" />
              <span>
                <strong>What-If Projection Mode Active:</strong>{" "}
                {completedRoadmapIds.length} projected step(s) applied. Scores
                reflect hypothetical proof completions; your actual candidate
                profile remains unmodified.
              </span>
            </div>
          </div>
        )}

        {/* Progressive AI Coach Feedback Card */}
        {isCoaching && (
          <div className="p-3 bg-[#ebf2f2] border-b border-[#2e4f4f]/20 flex items-center gap-3 text-xs text-[#24493f] animate-pulse">
            <Cpu className="w-4 h-4 text-[#2f5d50] animate-spin shrink-0" />
            <div className="flex-1">
              <div className="font-semibold text-[#1c1917]">
                Refining Roadmap with Local AI Coach...
              </div>
              <div className="text-[11px] text-[#57534e]">
                Querying Ollama (qwen2.5:3b) on GPU/CPU (~4s). Generating
                concrete project blueprints, implementation guides, and
                technical interview advice.
              </div>
            </div>
          </div>
        )}

        {roadmap.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-[#2f5d50] mx-auto" />
            <p className="font-semibold text-sm text-[#1c1917]">
              Zero Critical Gaps Detected
            </p>
            <p className="text-xs text-[#57534e]">
              Your profile contains verified practical proof for every required
              and preferred skill in this job description.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[rgba(28,25,23,0.08)]">
            {roadmap.map((step) => {
              const isChecked = completedSet.has(step.id);
              const priorityColor =
                step.priority_tier === 1
                  ? "bg-[#fee2e2] text-[#b91c1c] border-[#b91c1c]/20"
                  : step.priority_tier === 2
                    ? "bg-[#fef3c7] text-[#b45309] border-[#b45309]/20"
                    : "bg-[#f1ede4] text-[#57534e] border-[rgba(28,25,23,0.1)]";

              return (
                <div
                  key={step.id}
                  className={`roadmap-step p-4 transition-colors ${
                    isChecked ? "bg-[#eaf1ee]/50" : "hover:bg-[#faf8f5]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border ${priorityColor}`}
                      >
                        P{step.priority_tier}
                      </span>
                      <span className="font-bold text-sm text-[#1c1917]">
                        {step.skill}
                      </span>
                      <span className="text-xs text-[#78716c] flex items-center gap-1">
                        <Clock className="w-3 h-3" />~{step.estimated_hours}h
                      </span>
                    </div>

                    {/* Simulator Checkbox */}
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isSimulating}
                        onChange={() => onToggleStep(step.id)}
                        className="w-4 h-4 rounded text-[#2f5d50] focus:ring-[#2f5d50] cursor-pointer"
                      />
                      <span
                        className={
                          isChecked
                            ? "font-bold text-[#2f5d50]"
                            : "text-[#57534e]"
                        }
                      >
                        {isChecked ? "Projected" : "Project"}
                      </span>
                    </label>
                  </div>

                  <p className="text-xs text-[#57534e] mt-1.5 leading-relaxed">
                    {step.why_it_matters}
                  </p>

                  {/* Concrete Proof-Project Callout */}
                  <div className="roadmap-project mt-2.5 p-3 bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl text-xs space-y-2">
                    <div>
                      <span className="font-semibold text-[#1c1917] block mb-0.5">
                        Proof Project:
                      </span>
                      <span className="text-[#57534e] leading-relaxed">
                        {step.proof_project}
                      </span>
                    </div>

                    <div className="pt-1.5 border-t border-[rgba(28,25,23,0.06)] flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setSelectedBlueprintStep(step)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2f5d50] hover:text-[#24493f] hover:underline cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        View Project Blueprint &amp; Starter Guide &rarr;
                      </button>
                    </div>
                  </div>

                  {/* Prerequisites & Resources */}
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-[#78716c]">
                    {step.prerequisites && step.prerequisites.length > 0 && (
                      <span>
                        Prerequisites:{" "}
                        <strong className="text-[#1c1917]">
                          {step.prerequisites.join(", ")}
                        </strong>
                      </span>
                    )}

                    {step.resources && step.resources.length > 0 && (
                      <div className="flex items-center gap-2">
                        {step.resources.map((res, rIdx) => (
                          <a
                            key={rIdx}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#2f5d50] hover:underline"
                          >
                            <BookOpen className="w-3 h-3" />
                            {res.title}
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="roadmap-footer p-4 bg-[#f8f6f1] border-t border-[rgba(28,25,23,0.08)] text-xs text-[#57534e]">
        <span>Toggle steps above to recalculate scores live.</span>
      </div>

      <ProjectBlueprintModal
        step={selectedBlueprintStep}
        onClose={() => setSelectedBlueprintStep(null)}
        isSimulated={
          selectedBlueprintStep
            ? completedSet.has(selectedBlueprintStep.id)
            : false
        }
        onToggleSimulate={onToggleStep}
        isSimulating={isSimulating}
      />
    </div>
  );
}
