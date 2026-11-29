import React from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

interface DecisionBannerProps {
  verdict: string;
  nextBestAction: string;
}

export function DecisionBanner({
  verdict,
  nextBestAction,
}: DecisionBannerProps) {
  const isReady = verdict === "Ready to Apply";
  const isProof = verdict === "Build Proof First";
  const Icon = isReady ? CheckCircle2 : isProof ? AlertTriangle : XCircle;
  const tone = isReady ? "ready" : isProof ? "proof" : "gaps";

  return (
    <section
      className={`decision-banner tone-${tone}`}
      aria-label="Application recommendation"
    >
      <span className="decision-icon" aria-hidden="true">
        <Icon size={22} />
      </span>
      <div className="decision-copy">
        <span className="decision-kicker">Recommendation</span>
        <h2>{verdict}</h2>
        <p>
          <strong>Next step</strong>
          {nextBestAction}
        </p>
      </div>
    </section>
  );
}
