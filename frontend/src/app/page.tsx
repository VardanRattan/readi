"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { api } from "@/lib/api";
import { AnalysisSummary } from "@/lib/types";
import { PersonaCard } from "@/components/PersonaCard";
import { ProofComparisonPreview } from "@/components/ProofComparisonPreview";
import { JudgeDemoGuide } from "@/components/JudgeDemoGuide";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { ArrowDownRight, ArrowRight } from "lucide-react";

export default function WorkspaceHome() {
  const router = useRouter();
  const { profiles, activeProfileId, setActiveProfileId, showToast } =
    useWorkspace();
  const [recentAnalyses, setRecentAnalyses] = useState<AnalysisSummary[]>([]);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadRecent() {
      try {
        const data = await api.getAnalyses();
        if (active) setRecentAnalyses(data.slice(0, 5));
      } catch (err: unknown) {
        console.warn("Could not fetch recent analyses:", err);
      }
    }
    loadRecent();
    return () => {
      active = false;
    };
  }, []);

  const handleFastPathDemo = async (targetProfileId?: string) => {
    const profileId =
      targetProfileId || activeProfileId || "preset-aarav-sharma";
    if (analyzingId) return;
    setAnalyzingId(profileId);
    setErrorBanner(null);

    const targetJdId =
      profileId === "preset-priya-patel"
        ? "preset-jd-data-analyst"
        : "preset-jd-backend-intern";

    try {
      const analysis = await api.createAnalysis({
        profile_id: profileId,
        jd_id: targetJdId,
      });
      router.push(`/analysis/${analysis.id}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not run the demo analysis";
      setErrorBanner(message);
      showToast(message, "error");
      setAnalyzingId(null);
    }
  };

  const activeProfile =
    profiles.find((profile) => profile.id === activeProfileId) ?? profiles[0];

  return (
    <div className="screen home-screen">
      {errorBanner && (
        <StatusBanner
          type="error"
          message={errorBanner}
          onDismiss={() => setErrorBanner(null)}
        />
      )}

      <section className="home-hero" aria-labelledby="home-title">
        {/* Real hydras.software ambient hero video */}
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/landing/hero-poster.jpg"
          className="pointer-events-none absolute inset-x-0 -top-40 z-0 h-[calc(100%+10rem)] w-full object-cover object-bottom opacity-90"
        >
          <source src="/landing/hero.mp4" type="video/mp4" />
        </video>
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-white/15 via-transparent to-white/40" />

        <div className="home-hero-copy">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(47,93,80,0.18)] bg-white/80 px-3.5 py-1 text-xs font-semibold text-[#2f5d50] mb-4">
            <span className="size-1.5 rounded-full bg-[#2f5d50]" />
            Evidence-First Career Diagnostics
          </div>
          <h1 id="home-title" className="home-hero-title">
            Know if you&apos;re job-ready.
            <br />
            <em>Before you apply.</em>
          </h1>
          <p>
            See which role requirements your experience supports, where proof is
            missing, and what to build next.
          </p>
          <div className="home-hero-actions">
            <Button
              onClick={() => handleFastPathDemo()}
              isLoading={Boolean(analyzingId)}
              size="lg"
            >
              {analyzingId ? "Preparing your review" : "Explore a live example"}
              {!analyzingId && <ArrowRight size={16} />}
            </Button>
            <Link href="/profile">
              Build your profile <ArrowDownRight size={15} />
            </Link>
          </div>
        </div>

        <a className="home-hero-scroll" href="#how-it-works-title">
          <span>SCROLL TO EXPLORE</span>
          <span className="home-hero-scroll-line" />
          <span className="home-hero-scroll-dot" />
        </a>
      </section>

      {/* 3-Minute Judge Tour */}
      <section aria-label="3-Minute Judge and Evaluator Demo Tour">
        <JudgeDemoGuide />
      </section>

      <section className="home-process" aria-labelledby="how-it-works-title">
        <div className="home-section-heading">
          <div>
            <h2 id="how-it-works-title">How Readi works</h2>
            <p>A clear path from your experience to a practical next step.</p>
          </div>
        </div>

        <div className="home-process-steps">
          <article>
            <span>01</span>
            <h3>Build your profile</h3>
            <p>
              Add skills, projects, and experience that show what you can do.
            </p>
          </article>
          <article>
            <span>02</span>
            <h3>Choose a role</h3>
            <p>
              Compare your profile with a preset or a job description you
              provide.
            </p>
          </article>
          <article>
            <span>03</span>
            <h3>See what to do next</h3>
            <p>
              Review evidence, gaps, and a prioritized plan for building proof.
            </p>
          </article>
        </div>
      </section>

      <section
        aria-label="Evidence Depth Demonstration"
        className="max-w-[820px] mx-auto w-full"
      >
        <ProofComparisonPreview />
      </section>

      <section aria-labelledby="personas-title">
        <div className="home-section-heading">
          <div>
            <h2 id="personas-title">Contrasting profiles. One honest read.</h2>
            <p>
              Compare a keyword-heavy profile against a proven builder—or test
              your own profile.
            </p>
          </div>
          <Link className="section-link" href="/profile">
            Create a profile <ArrowRight size={14} />
          </Link>
        </div>

        <div className="home-persona-grid">
          {profiles.map((profile) => (
            <PersonaCard
              key={profile.id}
              profile={profile}
              isActive={profile.id === activeProfileId}
              onSelect={() => setActiveProfileId(profile.id)}
              on1ClickAnalyze={() => handleFastPathDemo(profile.id)}
              isAnalyzing={analyzingId === profile.id}
            />
          ))}
          {profiles.length === 0 && (
            <div className="empty-workspace">
              Your demo profiles are loading. If this takes a moment, check that
              the Readi backend is running.
            </div>
          )}
        </div>
      </section>

      {recentAnalyses.length > 0 && (
        <section aria-labelledby="recent-title">
          <div className="home-section-heading compact">
            <div>
              <h2 id="recent-title">Recent role reviews</h2>
            </div>
          </div>
          <div className="home-recent">
            {recentAnalyses.map((item) => (
              <div key={item.id} className="recent-row">
                <div className="recent-identity">
                  <span className="recent-initial">
                    {item.profile_name.slice(0, 1)}
                  </span>
                  <div>
                    <strong>{item.jd_title}</strong>
                    <span>
                      {item.profile_name} · {item.jd_company}
                    </span>
                  </div>
                </div>
                <div className="recent-scores">
                  <div>
                    <span>COMPATIBILITY</span>
                    <strong>{item.jd_compatibility_score.toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span>READINESS</span>
                    <strong>{item.job_readiness_score.toFixed(1)}%</strong>
                  </div>
                </div>
                <Badge
                  variant={
                    item.decision_verdict === "Ready to Apply"
                      ? "strong"
                      : item.decision_verdict === "Build Proof First"
                        ? "weak"
                        : "missing"
                  }
                >
                  {item.decision_verdict}
                </Badge>
                <Link
                  href={`/analysis/${item.id}`}
                  className="recent-open"
                  aria-label={`Open report for ${item.jd_title}`}
                >
                  <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
      <span className="sr-only">
        Active profile: {activeProfile?.full_name ?? "none selected"}
      </span>
    </div>
  );
}
