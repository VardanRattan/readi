import React from "react";
import { PillarScores } from "@/lib/types";

interface PillarChartProps {
  scores: PillarScores;
}

export function PillarChart({ scores }: PillarChartProps) {
  const pillars = [
    {
      key: "technical_skills",
      label: "Technical Skills",
      weight: "30%",
      value: scores.technical_skills || 0,
      color: "bg-[#2f5d50]",
    },
    {
      key: "projects_proof",
      label: "Projects & Proof",
      weight: "25%",
      value: scores.projects_proof || 0,
      color: "bg-[#2f5d50]",
    },
    {
      key: "experience",
      label: "Work Experience",
      weight: "15%",
      value: scores.experience || 0,
      color: "bg-[#2f5d50]",
    },
    {
      key: "soft_skills",
      label: "Soft Skills",
      weight: "10%",
      value: scores.soft_skills || 0,
      color: "bg-[#57534e]",
    },
    {
      key: "certifications",
      label: "Certifications",
      weight: "10%",
      value: scores.certifications || 0,
      color: "bg-[#57534e]",
    },
    {
      key: "education",
      label: "Education",
      weight: "10%",
      value: scores.education || 0,
      color: "bg-[#57534e]",
    },
  ];

  return (
    <div className="pillar-chart bg-white border border-[rgba(28,25,23,0.09)] rounded-2xl p-6 shadow-2xs h-full flex flex-col justify-between">
      <div className="flex items-center justify-between pb-3 border-b border-[rgba(28,25,23,0.08)] mb-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#1c1917]">
            Readiness across six pillars
          </h3>
          <p className="text-xs text-[#78716c] mt-0.5">
            Weights reconcile directly to the Job Readiness Score.
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {pillars.map((p) => {
          const clamped = Math.min(100, Math.max(0, p.value));
          return (
            <div key={p.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#1c1917]">
                  {p.label}{" "}
                  <span className="text-[#78716c] font-normal">
                    ({p.weight})
                  </span>
                </span>
                <span className="font-mono font-bold text-[#1c1917] num-tabular">
                  {clamped.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#f1ede4] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${p.color}`}
                  style={{ width: `${clamped}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
