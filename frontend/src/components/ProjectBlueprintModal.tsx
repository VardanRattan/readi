"use client";

import React, { useEffect, useRef } from "react";
import { RoadmapStep } from "@/lib/types";
import {
  X,
  Compass,
  CheckCircle2,
  Layers,
  FileText,
  ShieldCheck,
} from "lucide-react";

interface ProjectBlueprintModalProps {
  step: RoadmapStep | null;
  onClose: () => void;
  isSimulated?: boolean;
  onToggleSimulate?: (stepId: string) => void;
  isSimulating?: boolean;
}

interface BlueprintData {
  objective: string;
  recommendedStack: string[];
  milestones: { title: string; desc: string }[];
  resumeBullet: string;
  githubProofChecklist: string[];
}

function resumeBulletTemplate(skill: string): string {
  return `Built [project or feature] using ${skill} to [solve a specific problem]; validated with [test, demo, or artifact]. Add measurable outcomes only after you have measured them.`;
}

function generateBlueprint(step: RoadmapStep): BlueprintData {
  const skillLower = step.skill.toLowerCase();

  if (skillLower.includes("docker") || skillLower.includes("container")) {
    return {
      objective:
        "Prove you can build reproducible, production-grade containerized microservices with minimal image size and robust multi-stage builds.",
      recommendedStack: [
        "Docker",
        "Docker Compose",
        "Linux Alpine",
        "FastAPI / Node",
      ],
      milestones: [
        {
          title: "Milestone 1: Multi-Stage Dockerfile",
          desc: "Create a multi-stage Dockerfile separating build dependencies from the final lightweight runtime image.",
        },
        {
          title: "Milestone 2: Multi-Container Compose",
          desc: "Orchestrate your backend with PostgreSQL and Redis using docker-compose.yml with defined healthchecks and network bridges.",
        },
        {
          title: "Milestone 3: Non-Root Security & Caching",
          desc: "Configure an unprivileged non-root user and layer caching for pip/bun dependencies.",
        },
        {
          title: "Milestone 4: Automated CI Build",
          desc: "Add a GitHub Action that builds, lints, and tests your Docker container on every git push.",
        },
      ],
      resumeBullet: resumeBulletTemplate(step.skill),
      githubProofChecklist: [
        "Dockerfile in repo root with multi-stage build",
        "docker-compose.yml testing database connectivity",
        "README instructions: 'docker compose up --build' in 1 command",
        "Passing GitHub Actions container build badge",
      ],
    };
  }

  if (
    skillLower.includes("postgres") ||
    skillLower.includes("sql") ||
    skillLower.includes("database")
  ) {
    return {
      objective:
        "Demonstrate relational schema normalization, transactional integrity, index optimization, and complex querying.",
      recommendedStack: [
        "PostgreSQL",
        "SQLModel / SQLAlchemy",
        "Alembic",
        "pg_stat_statements",
      ],
      milestones: [
        {
          title: "Milestone 1: 3NF Relational Schema",
          desc: "Design at least 4 normalized tables with primary/foreign keys and ON DELETE CASCADE constraints.",
        },
        {
          title: "Milestone 2: Database Migration Pipeline",
          desc: "Setup Alembic migration scripts so database schema evolves safely in version control.",
        },
        {
          title: "Milestone 3: Indexing & Query Analysis",
          desc: "Profile query plans using EXPLAIN ANALYZE; implement composite B-Tree indexes on frequently filtered columns.",
        },
        {
          title: "Milestone 4: ACID Transactions",
          desc: "Wrap concurrent write operations in database transactions with proper rollback handling.",
        },
      ],
      resumeBullet: resumeBulletTemplate(step.skill),
      githubProofChecklist: [
        "Schema diagram (ERD) in README.md",
        "Folder of executable SQL/Alembic migration files",
        "Documented EXPLAIN ANALYZE query plan comparison",
      ],
    };
  }

  if (skillLower.includes("pytest") || skillLower.includes("test")) {
    return {
      objective:
        "Demonstrate testing maturity by verifying unit logic, API contracts, edge cases, and mocking external services.",
      recommendedStack: [
        "Pytest",
        "pytest-cov",
        "pytest-asyncio",
        "httpx TestClient",
      ],
      milestones: [
        {
          title: "Milestone 1: Test Fixtures & In-Memory DB",
          desc: "Implement reusable Pytest fixtures for clean in-memory database isolation between test cases.",
        },
        {
          title: "Milestone 2: API Contract & Error Testing",
          desc: "Write integration tests covering 200 success paths, 400 validation rejects, and 404 missing resource handling.",
        },
        {
          title: "Milestone 3: Mocking External Dependencies",
          desc: "Mock slow third-party network calls and Ollama/OpenAI APIs to keep test suite execution under 5 seconds.",
        },
        {
          title: "Milestone 4: Coverage Reporting in CI",
          desc: "Configure pytest-cov targeting >85% branch coverage with automated GitHub Actions gate.",
        },
      ],
      resumeBullet: resumeBulletTemplate(step.skill),
      githubProofChecklist: [
        "tests/ directory with organized unit and integration suites",
        "Clean pytest run executing in < 5 seconds",
        "Automated CI workflow running pytest on pull requests",
      ],
    };
  }

  if (skillLower.includes("redis") || skillLower.includes("cache")) {
    return {
      objective:
        "Prove understanding of in-memory caching strategies, TTL expiration, and rate limiting to protect backend databases.",
      recommendedStack: ["Redis", "redis-py / ioredis", "FastAPI / Express"],
      milestones: [
        {
          title: "Milestone 1: Cache-Aside Pattern",
          desc: "Implement Cache-Aside (Lazy Loading) with dynamic TTL invalidation on database mutations.",
        },
        {
          title: "Milestone 2: Distributed Rate Limiter",
          desc: "Build a sliding-window token bucket or fixed-window rate limiter preventing API abuse.",
        },
        {
          title: "Milestone 3: Fallback & Resiliency",
          desc: "Ensure backend continues operating gracefully even if the Redis instance crashes or becomes unreachable.",
        },
        {
          title: "Milestone 4: Benchmark Latency Improvement",
          desc: "Benchmark API response times with and without Redis caching to quantify speedup.",
        },
      ],
      resumeBullet: resumeBulletTemplate(step.skill),
      githubProofChecklist: [
        "Documented benchmark comparison (Cache Hit vs. Cache Miss latency)",
        "Graceful fallback handling in codebase",
        "Docker compose configuration including Redis service",
      ],
    };
  }

  // Default dynamic blueprint for other skills (Git, Linux, CI/CD, React, TypeScript, etc.)
  return {
    objective: `Demonstrate hands-on, practical mastery of ${step.skill} in an open-source project that recruiters and tech leads can verify immediately.`,
    recommendedStack: [
      step.skill,
      ...(step.prerequisites || []),
      "Git",
      "GitHub",
    ],
    milestones: [
      {
        title: "Milestone 1: Architecture & Repository Setup",
        desc: `Scaffold a modern project repository incorporating ${step.skill} with clean folder structure and dependency management.`,
      },
      {
        title: "Milestone 2: Core Feature Implementation",
        desc:
          step.proof_project ||
          `Implement a functional feature utilizing ${step.skill} to solve a realistic technical problem.`,
      },
      {
        title: "Milestone 3: Rigorous Validation & Error Handling",
        desc: `Write automated tests and input validations confirming edge-case resiliency.`,
      },
      {
        title: "Milestone 4: Documentation & Live Demonstration",
        desc: `Publish a comprehensive README with architecture diagram, installation commands, and video/live demo link.`,
      },
    ],
    resumeBullet: resumeBulletTemplate(step.skill),
    githubProofChecklist: [
      `Dedicated repository demonstrating ${step.skill}`,
      "Clear README.md with architecture overview and 1-line setup",
      "Comprehensive commit history showing incremental progress",
    ],
  };
}

export function ProjectBlueprintModal({
  step,
  onClose,
  isSimulated = false,
  onToggleSimulate,
  isSimulating = false,
}: ProjectBlueprintModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (step) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [step]);

  if (!step) return null;

  const blueprint = generateBlueprint(step);
  const proofChecklist = [
    ...blueprint.githubProofChecklist,
    `Add the completed artifact to your profile as evidence for ${step.skill}.`,
  ];

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="fixed inset-0 m-auto bg-white rounded-2xl shadow-[0_24px_64px_-12px_rgba(28,25,23,0.25)] border border-[rgba(28,25,23,0.12)] p-0 max-w-2xl w-[calc(100%-2rem)] mx-auto backdrop:bg-black/40 backdrop:backdrop-blur-xs z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 border-b border-[rgba(28,25,23,0.08)] flex items-center justify-between bg-[#f8f6f1]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#2f5d50]/10 flex items-center justify-center text-[#2f5d50]">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1c1917] flex items-center gap-2">
              Proof-Project Blueprint
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#f1ede4] text-[#57534e]">
                P{step.priority_tier} &middot; ~{step.estimated_hours}h
              </span>
            </h3>
            <p className="text-xs text-[#78716c]">
              Build a reviewable artifact demonstrating{" "}
              <strong className="text-[#1c1917]">{step.skill}</strong>.
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-[#57534e] hover:text-[#1c1917] p-1.5 rounded-lg hover:bg-[rgba(28,25,23,0.06)] cursor-pointer"
          aria-label="Close blueprint"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
        {/* Objective Box */}
        <div className="bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#78716c] block mb-1">
            Build objective
          </span>
          <p className="text-xs text-[#1c1917] leading-relaxed font-medium">
            {blueprint.objective}
          </p>
          <div className="mt-3 grid gap-2 border-t border-[rgba(28,25,23,0.08)] pt-3">
            <p className="text-xs text-[#57534e] leading-relaxed">
              <strong className="text-[#1c1917]">Why it matters:</strong>{" "}
              {step.why_it_matters}
            </p>
            <p className="text-xs text-[#57534e] leading-relaxed">
              <strong className="text-[#1c1917]">Project to build:</strong>{" "}
              {step.proof_project}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 items-center">
            <span className="text-xs text-[#78716c] mr-1">
              Recommended Stack:
            </span>
            {blueprint.recommendedStack.map((tech, i) => (
              <span
                key={i}
                className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-white border border-[rgba(28,25,23,0.1)] text-[#1c1917]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* 4 Implementation Milestones */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1c1917]">
            <Layers className="w-4 h-4 text-[#2f5d50]" />
            Step-by-Step Implementation Milestones
          </div>

          <div className="space-y-2.5">
            {blueprint.milestones.map((m, idx) => (
              <div
                key={idx}
                className="p-3 bg-white border border-[rgba(28,25,23,0.08)] rounded-xl flex items-start gap-3 hover:border-[#2f5d50]/30 transition-colors"
              >
                <span className="w-5 h-5 rounded-full bg-[#f1ede4] text-[#1c1917] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div>
                  <h4 className="text-xs font-bold text-[#1c1917]">
                    {m.title}
                  </h4>
                  <p className="text-xs text-[#57534e] mt-0.5 leading-relaxed">
                    {m.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Truthful resume bullet template */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1c1917]">
            <FileText className="w-4 h-4 text-[#4338ca]" />
            Resume bullet template
          </div>
          <div className="p-3.5 bg-[#e0e7ff]/30 border border-[#4338ca]/20 rounded-xl text-xs text-[#1e1b4b] leading-relaxed font-sans">
            &ldquo;{blueprint.resumeBullet}&rdquo;
          </div>
          <p className="text-xs text-[#78716c]">
            Use after completing the work; include measured results only.
          </p>
        </div>

        {/* Proof Checklist */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1c1917]">
            <ShieldCheck className="w-4 h-4 text-[#2f5d50]" />
            Proof to collect
          </div>
          <div className="bg-[#f8f6f1] border border-[rgba(28,25,23,0.08)] rounded-xl p-3.5 space-y-2">
            {proofChecklist.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-xs text-[#1c1917]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2f5d50] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-[rgba(28,25,23,0.08)] bg-[#f8f6f1] flex items-center justify-between">
        <div className="text-xs text-[#78716c]">
          {isSimulated ? (
            <span className="text-[#2f5d50] font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Simulated in current
              report
            </span>
          ) : (
            <span>Ready to test the impact of completing this project?</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onToggleSimulate && (
            <button
              type="button"
              disabled={isSimulating}
              onClick={() => {
                onToggleSimulate(step.id);
                onClose();
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2f5d50] text-white hover:bg-[#24493f] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSimulated ? "Unmark in Simulator" : "Simulate Score Gain"}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[rgba(28,25,23,0.12)] text-[#57534e] hover:bg-[#f1ede4] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
