import React from "react";

type BadgeVariant =
  "strong" | "weak" | "missing" | "neutral" | "coach" | "outline";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({
  children,
  variant = "neutral",
  className = "",
}: BadgeProps) {
  const variantStyles: Record<BadgeVariant, string> = {
    strong:
      "bg-[#eaf1ee] text-[#2f5d50] border border-[#2f5d50]/20 font-medium",
    weak: "bg-[#fbf3e6] text-[#96601b] border border-[#96601b]/20 font-medium",
    missing:
      "bg-[#faeceb] text-[#9c433b] border border-[#9c433b]/20 font-medium",
    coach: "bg-[#ebf2f2] text-[#2e4f4f] border border-[#2e4f4f]/20 font-medium",
    neutral:
      "bg-[#f1ede4] text-[#57534e] border border-[rgba(28,25,23,0.09)] font-medium",
    outline:
      "border border-[rgba(28,25,23,0.18)] text-[#57534e] bg-transparent font-medium",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs transition-colors num-tabular ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
