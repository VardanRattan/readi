import React from "react";
import { RotateCcw, Sliders } from "lucide-react";

interface ScoreDisplayProps {
  compatScore: number;
  readinessScore: number;
  initialCompatScore: number;
  initialReadinessScore: number;
  summaryText: string;
  isSimulated?: boolean;
  onResetSimulation?: () => void;
  isResetting?: boolean;
}

function ScoreMetric({
  label,
  score,
  description,
  tone,
  delta,
  primary = false,
}: {
  label: string;
  score: number;
  description: string;
  tone: "green" | "ochre";
  delta?: number;
  primary?: boolean;
}) {
  const clampedScore = Math.min(100, Math.max(0, score));

  return (
    <div className={`score-metric${primary ? " is-primary" : ""}`}>
      <div className="score-metric-top">
        <div>
          <span className="score-metric-label">{label}</span>
          <p>{description}</p>
        </div>
        <div className={`score-metric-value tone-${tone}`}>
          <strong>{score.toFixed(1)}</strong>
          <span>%</span>
        </div>
      </div>
      <div
        className={`score-track tone-${tone}`}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clampedScore}
      >
        <span style={{ width: `${clampedScore}%` }} />
      </div>
      {delta !== undefined && Math.abs(delta) > 0.05 && (
        <span className={`score-delta${delta < 0 ? " is-negative" : ""}`}>
          {delta > 0 ? "+" : ""}
          {delta.toFixed(1)} pts in projection
        </span>
      )}
    </div>
  );
}

export function ScoreDisplay({
  compatScore,
  readinessScore,
  initialCompatScore,
  initialReadinessScore,
  summaryText,
  isSimulated = false,
  onResetSimulation,
  isResetting = false,
}: ScoreDisplayProps) {
  return (
    <section className="score-display" aria-label="Role scores">
      <div className="score-display-header">
        <div>
          <span className="score-section-label">Role evaluation</span>
          <h2>Two views of your fit</h2>
        </div>
        {isSimulated && (
          <div className="score-simulation-actions">
            <span>
              <Sliders size={14} />
              Projection
            </span>
            {onResetSimulation && (
              <button
                type="button"
                onClick={onResetSimulation}
                disabled={isResetting}
              >
                <RotateCcw size={13} />
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      <div className="score-metrics">
        <ScoreMetric
          label="Job readiness"
          score={readinessScore}
          description="Overall strength across all six pillars"
          tone="green"
          delta={isSimulated ? readinessScore - initialReadinessScore : undefined}
          primary
        />
        <ScoreMetric
          label="JD compatibility"
          score={compatScore}
          description="Direct alignment with role requirements"
          tone="ochre"
          delta={isSimulated ? compatScore - initialCompatScore : undefined}
        />
      </div>

      <p className="score-summary">
        <span>Summary</span>
        {summaryText}
      </p>
    </section>
  );
}
