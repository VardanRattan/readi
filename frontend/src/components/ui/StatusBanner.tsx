import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

interface StatusBannerProps {
  type: "success" | "error" | "info";
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export function StatusBanner({
  type,
  message,
  onDismiss,
  className = "",
}: StatusBannerProps) {
  const styles = {
    success: "bg-[#eaf1ee] border-[#2f5d50]/30 text-[#24493f]",
    error: "bg-[#fee2e2] border-[#b91c1c]/30 text-[#991b1b]",
    info: "bg-[#f1ede4] border-[rgba(28,25,23,0.15)] text-[#57534e]",
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#2f5d50] shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-[#b91c1c] shrink-0" />,
    info: <Info className="w-4 h-4 text-[#57534e] shrink-0" />,
  };

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-sm transition-all shadow-2xs ${styles[type]} ${className}`}
    >
      <div className="flex items-center gap-2.5">
        {icons[type]}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-inherit hover:opacity-75 cursor-pointer p-0.5 rounded"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
