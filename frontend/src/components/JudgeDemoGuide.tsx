"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useWorkspace } from "@/context/WorkspaceContext";
import { ArrowRight, Compass, Sliders, Cpu, ShieldCheck } from "lucide-react";

interface DemoTrack {
  id: string;
  title: string;
  subtitle: string;
  personaName: string;
  profileId: string;
  jdTitle: string;
  jdCompany: string;
  jdId: string;
  archetype: string;
  expectedScore: string;
  expectedVerdict: string;
  whyItMatters: string;
  badgeColor: string;
}

const DEMO_TRACKS: DemoTrack[] = [
  {
    id: "track-aarav",
    title: "1. The Keyword Stuffer",
    subtitle: "Aarav Sharma vs NovaPay",
    personaName: "Aarav Sharma",
    profileId: "preset-aarav-sharma",
    jdTitle: "Backend Software Engineer Intern",
    jdCompany: "NovaPay",
    jdId: "preset-jd-backend-intern",
    archetype: "Lists 8 skills, only 1 verified in project",
    expectedScore: "42.2% Compat · 44.0% Readiness",
    expectedVerdict: "Build Proof First",
    whyItMatters:
      "Exposes conventional ATS flaws: Docker & Postgres are listed as keywords but lack project proof.",
    badgeColor: "bg-[#fef3c7] text-[#b45309] border-[#b45309]/20",
  },
  {
    id: "track-meera",
    title: "2. The Proven Builder",
    subtitle: "Meera Nair vs LaunchGrid",
    personaName: "Meera Nair",
    profileId: "preset-meera-nair",
    jdTitle: "Full-Stack Developer",
    jdCompany: "LaunchGrid",
    jdId: "preset-jd-fullstack-dev",
    archetype: "Production repo proof + internship experience",
    expectedScore: "72.5% Compat · 85.6% Readiness",
    expectedVerdict: "Build Proof First",
    whyItMatters:
      "Demonstrates evidence depth: proven full-stack projects boost pillar scores to >80%.",
    badgeColor: "bg-[#eaf1ee] text-[#2f5d50] border-[#2f5d50]/20",
  },
  {
    id: "track-priya",
    title: "3. The Domain Specialist",
    subtitle: "Priya Patel vs DataMind",
    personaName: "Priya Patel",
    profileId: "preset-priya-patel",
    jdTitle: "AI & Data Science Intern",
    jdCompany: "DataMind Analytics",
    jdId: "preset-jd-data-analyst",
    archetype: "Deep Data & Machine Learning projects",
    expectedScore: "90.6% Compat · 67.7% Readiness",
    expectedVerdict: "Build Proof First",
    whyItMatters:
      "Validates specialized taxonomy: high technical compatibility with zero missing required skills.",
    badgeColor: "bg-[#e0e7ff] text-[#4338ca] border-[#4338ca]/20",
  },
];

export function JudgeDemoGuide() {
  const router = useRouter();
  const { setActiveProfileId, showToast } = useWorkspace();
  const [runningTrackId, setRunningTrackId] = useState<string | null>(null);

  const handleLaunchTrack = async (track: DemoTrack) => {
    if (runningTrackId) return;
    setRunningTrackId(track.id);
    setActiveProfileId(track.profileId);

    try {
      const analysis = await api.createAnalysis({
        profile_id: track.profileId,
        jd_id: track.jdId,
      });
      showToast(`Created evaluation for ${track.personaName}`, "success");
      router.push(`/analysis/${analysis.id}`);
    } catch (err: unknown) {
      console.error("Track launch error:", err);
      showToast("Failed to launch demo track", "error");
      setRunningTrackId(null);
    }
  };

  return (
    <section className="bg-white border border-[rgba(28,25,23,0.12)] rounded-2xl shadow-xs overflow-hidden">
      {/* Top Banner */}
      <div className="p-5 border-b border-[rgba(28,25,23,0.08)] bg-[#f8f6f1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2f5d50] text-white flex items-center justify-center font-bold text-xs shadow-xs">
            3M
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1c1917] flex items-center gap-2">
              3-Minute Judge &amp; Presentation Demo Tour
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#eaf1ee] text-[#2f5d50] border border-[#2f5d50]/20 hidden sm:inline">
                Track YE-02
              </span>
            </h2>
            <p className="text-xs text-[#57534e]">
              One-click diagnostic walkthroughs designed for live hackathon
              evaluation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-[#78716c]">
          <span className="inline-block w-2 h-2 rounded-full bg-[#2f5d50]"></span>
          <span>100% Deterministic Core</span>
        </div>
      </div>

      {/* 3 Tracks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[rgba(28,25,23,0.08)]">
        {DEMO_TRACKS.map((track) => {
          const isRunning = runningTrackId === track.id;

          return (
            <div
              key={track.id}
              className="p-5 flex flex-col justify-between space-y-4 hover:bg-[#faf8f5] transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs uppercase tracking-wider text-[#1c1917]">
                    {track.title}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border ${track.badgeColor}`}
                  >
                    {track.expectedVerdict}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-[#1c1917]">
                  {track.subtitle}
                </h3>

                <p className="text-xs text-[#2f5d50] font-medium">
                  {track.archetype}
                </p>

                <p className="text-xs text-[#57534e] leading-relaxed">
                  {track.whyItMatters}
                </p>

                <div className="pt-2 font-mono text-[11px] text-[#78716c]">
                  Expected:{" "}
                  <strong className="text-[#1c1917]">
                    {track.expectedScore}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleLaunchTrack(track)}
                disabled={Boolean(runningTrackId)}
                className="w-full py-2.5 px-3 rounded-xl bg-[#2f5d50] hover:bg-[#24493f] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-2xs"
              >
                {isRunning ? (
                  <span>Evaluating on Engine...</span>
                ) : (
                  <>
                    <span>
                      Run Diagnostic ({track.personaName.split(" ")[0]})
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Architecture Badges Bottom Bar */}
      <div className="p-3.5 bg-[#f8f6f1] border-t border-[rgba(28,25,23,0.08)] flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534e]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2f5d50]" />
            Evidence-Weighted (Strong/Weak/Missing)
          </span>
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[#b45309]" />
            What-If Simulator with Backend Persistence
          </span>
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#2f5d50]" />
            Kahn&apos;s Topological Prerequisite Roadmap
          </span>
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-[#4338ca]" />
            Ollama GPU Coach (RTX 3050)
          </span>
        </div>

        <Link
          href="/compare"
          className="font-semibold text-[#2f5d50] hover:underline flex items-center gap-1 text-xs"
        >
          View /compare Multi-Role Matrix &rarr;
        </Link>
      </div>
    </section>
  );
}
