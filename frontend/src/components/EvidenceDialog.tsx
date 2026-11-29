"use client";

import React, { useEffect, useRef } from "react";
import { SkillMatch } from "@/lib/types";
import { X, FileSearch } from "lucide-react";

interface EvidenceDialogProps {
  item: SkillMatch | null;
  onClose: () => void;
}

export function EvidenceDialog({ item, onClose }: EvidenceDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (item) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [item]);

  if (!item) return null;
  const isSimulated = item.match_type === "simulator";

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="evidence-dialog-title"
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="fixed inset-0 m-auto bg-white rounded-2xl shadow-[0_24px_64px_-12px_rgba(28,25,23,0.25)] border border-[rgba(28,25,23,0.12)] p-0 max-w-lg w-[calc(100%-2rem)] mx-auto backdrop:bg-black/35 backdrop:backdrop-blur-xs z-50 overflow-hidden"
    >
      <div className="p-5 border-b border-[rgba(28,25,23,0.08)] flex items-center justify-between bg-[#f8f6f1]">
        <div className="flex items-center gap-2">
          <FileSearch className="w-5 h-5 text-[#2f5d50]" />
          <h3
            id="evidence-dialog-title"
            className="font-display text-base font-bold text-[#1c1917]"
          >
            Evidence trail
          </h3>
        </div>
        <button
          onClick={onClose}
          aria-label="Close evidence trail dialog"
          className="text-[#57534e] hover:text-[#1c1917] p-1 rounded-lg hover:bg-[rgba(28,25,23,0.06)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono text-xl font-bold text-[#1c1917]">
              {item.skill}
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs uppercase font-semibold text-[#78716c] bg-[#f1ede4] px-2 py-0.5 rounded">
                Tier: {item.tier}
              </span>
              <span className="text-xs font-mono text-[#57534e]">
                Method: {item.match_type}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-[#78716c] block">
              Match confidence
            </span>
            <span className="font-mono text-lg font-bold text-[#2f5d50] num-tabular">
              {Math.round(item.confidence * 100)}%
            </span>
          </div>
        </div>

        {/* Evidence Source & Snippet Box */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#57534e] block">
            {isSimulated ? "Scenario source:" : "Profile source:"}
          </label>
          <div className="font-mono text-xs font-bold text-[#1c1917] bg-[#f8f6f1] border border-[rgba(28,25,23,0.09)] px-3 py-2 rounded-xl">
            {item.evidence_source}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#57534e] block">
            {isSimulated ? "Projected evidence:" : "Profile details used:"}
          </label>
          <div className="text-xs text-[#24493f] bg-[#eaf1ee] border border-[#2f5d50]/20 p-3.5 rounded-xl leading-relaxed whitespace-pre-wrap font-sans">
            {item.evidence_snippet}
          </div>
        </div>

        <p className="text-xs text-[#78716c] leading-relaxed">
          {isSimulated
            ? "Hypothetical only; this does not change your profile."
            : "This shows matched profile text; claims are not independently verified."}
        </p>

        <div className="pt-2 border-t border-[rgba(28,25,23,0.08)] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#f1ede4] hover:bg-[#e7e1d5] text-xs font-semibold text-[#1c1917] rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
