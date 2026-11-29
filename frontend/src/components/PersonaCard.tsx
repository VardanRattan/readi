"use client";

import React from "react";
import Link from "next/link";
import { Profile } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  ArrowUpRight,
  Check,
  CircleUserRound,
  Code2,
  FolderKanban,
  ShieldCheck,
} from "lucide-react";

interface PersonaCardProps {
  profile: Profile;
  isActive: boolean;
  onSelect: () => void;
  on1ClickAnalyze: () => void;
  isAnalyzing: boolean;
}

export function PersonaCard({
  profile,
  isActive,
  onSelect,
  on1ClickAnalyze,
  isAnalyzing,
}: PersonaCardProps) {
  const totalMonths = (profile.experience || []).reduce(
    (sum, exp) => sum + (exp.duration_months || 0),
    0,
  );
  const isAarav = profile.id === "preset-aarav-sharma";
  const isMeera = profile.id === "preset-meera-nair";
  const isPriya = profile.id === "preset-priya-patel";
  const isRohan = profile.id === "preset-rohan-verma";
  const isAnanya = profile.id === "preset-ananya-sen";

  return (
    <article
      className={`persona-card${isActive ? " is-active" : ""}${isAarav ? " is-keyword" : ""}${isMeera || isPriya || isRohan || isAnanya ? " is-builder" : ""}`}
    >
      <div className="persona-card-topline">
        <Badge variant={profile.is_preset ? "neutral" : "strong"}>
          {profile.is_preset ? "DEMO PROFILE" : "YOUR PROFILE"}
        </Badge>
        <button
          type="button"
          onClick={onSelect}
          className={`active-profile-button${isActive ? " selected" : ""}`}
          aria-pressed={isActive}
          aria-label={`Set ${profile.full_name} as active candidate`}
        >
          {isActive ? (
            <>
              <Check size={12} /> Active
            </>
          ) : (
            "Select"
          )}
        </button>
      </div>

      <div className="persona-card-heading">
        <span className="persona-portrait" aria-hidden="true">
          {profile.full_name.slice(0, 1)}
        </span>
        <div className="flex-1 min-w-0">
          <div className="mb-1">
            <h3 className="truncate">{profile.full_name}</h3>
          </div>
          <p>{profile.headline || "Early-career candidate"}</p>
        </div>
      </div>

      <p className="persona-summary">
        {isAarav ? (
          <>
            <strong>Keywords without much proof.</strong> A compelling skills
            list, with only one project to back it up.
          </>
        ) : isMeera ? (
          <>
            <strong>Proof built through practice.</strong> Projects and
            internship experience, with a few role-specific gaps.
          </>
        ) : isPriya ? (
          <>
            <strong>Domain specialist in Data &amp; AI.</strong> Strong ML
            project proof matching Data Science roles, missing backend stack.
          </>
        ) : isRohan ? (
          <>
            <strong>Infrastructure &amp; Systems Builder.</strong> Docker,
            Kubernetes, and CI/CD pipelines matching Cloud &amp; DevOps roles.
          </>
        ) : isAnanya ? (
          <>
            <strong>Product UI &amp; Design Systems.</strong> Rich React,
            TypeScript, and Tailwind proof with a targeted backend learning
            path.
          </>
        ) : profile.is_preset ? (
          <>
            <strong>Seeded demo profile.</strong> Review this candidate’s
            verified project proof and skill evidence.
          </>
        ) : (
          <>
            <strong>Custom profile.</strong> Review this candidate’s skills,
            project evidence, and experience.
          </>
        )}
      </p>

      <div className="persona-metrics">
        <div>
          <span>
            <Code2 size={13} /> TECH STACK
          </span>
          <strong>{(profile.technical_skills || []).length}</strong>
        </div>
        <div>
          <span>
            <FolderKanban size={13} /> PROJECTS
          </span>
          <strong>{(profile.projects || []).length}</strong>
        </div>
        <div>
          <span>
            <CircleUserRound size={13} /> EXPERIENCE
          </span>
          <strong>
            {totalMonths}
            <small> mo</small>
          </strong>
        </div>
      </div>

      <div className="persona-card-footer flex flex-col gap-2">
        <Button
          onClick={on1ClickAnalyze}
          isLoading={isAnalyzing}
          size="md"
          className="persona-analyze-button w-full"
        >
          <ShieldCheck size={15} />
          {isAnalyzing
            ? "Evaluating candidate…"
            : `Evaluate vs. ${isPriya ? "Data Science" : "Backend"} Intern`}
          {!isAnalyzing && <ArrowUpRight size={14} />}
        </Button>
        <Link
          href="/profile"
          onClick={onSelect}
          className="persona-edit-link text-center text-xs text-[#57534e] hover:text-[#2f5d50] py-1 transition-colors"
          aria-label={`View ${profile.full_name}'s full profile and evidence`}
        >
          View Candidate Profile &amp; Evidence &rarr;
        </Link>
      </div>
    </article>
  );
}
