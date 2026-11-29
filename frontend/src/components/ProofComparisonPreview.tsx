"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Quote,
  ScanSearch,
} from "lucide-react";

export function ProofComparisonPreview() {
  const [activeTab, setActiveTab] = useState<"listed" | "proven">("listed");
  const isProven = activeTab === "proven";

  return (
    <div className="proof-preview">
      <div className="proof-preview-top">
        <div>
          <span className="proof-preview-eyebrow">
            <ScanSearch size={13} /> THE READI DIFFERENCE
          </span>
          <h2>
            One skill.
            <br />
            Two very different signals.
          </h2>
        </div>
        <span className="proof-step">01 / 02</span>
      </div>

      <div
        className="proof-tabs"
        role="group"
        aria-label="Compare evidence types"
      >
        <button
          type="button"
          onClick={() => setActiveTab("listed")}
          aria-pressed={!isProven}
          className={!isProven ? "active" : ""}
        >
          <span className="proof-tab-dot listed" />
          Listed
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("proven")}
          aria-pressed={isProven}
          className={isProven ? "active" : ""}
        >
          <span className="proof-tab-dot proven" />
          Proven
        </button>
      </div>

      <div className={`proof-evidence ${isProven ? "is-proven" : "is-listed"}`}>
        <div className="proof-evidence-head">
          <span className="proof-skill">Docker</span>
          <span className={`proof-status ${isProven ? "positive" : "caution"}`}>
            {isProven ? (
              <>
                <Check size={12} /> Strong evidence
              </>
            ) : (
              <>
                <AlertCircle size={12} /> Unverified
              </>
            )}
          </span>
        </div>
        <div className="proof-quote">
          <Quote size={14} aria-hidden="true" />
          <p>
            {isProven
              ? "Containerized a FastAPI service with a multi-stage Dockerfile."
              : "Docker appears in the skills list, but there’s no project evidence yet."}
          </p>
        </div>
        <div className="proof-evidence-foot">
          <span>
            {isProven
              ? "PROJECT · EXPENSE TRACKER API"
              : "PROFILE · TECHNICAL SKILLS"}
          </span>
          <span>{isProven ? "100%" : "45%"} evidence weight</span>
        </div>
      </div>

      <div className="proof-preview-note">
        <span>Readi weighs what you can show—not just what you list.</span>
        <ArrowRight size={15} />
      </div>
    </div>
  );
}
