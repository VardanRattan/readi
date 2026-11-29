import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  well?: boolean;
}

export function Card({
  children,
  className = "",
  well = false,
  ...props
}: CardProps) {
  if (well) {
    return (
      <div
        className={`ui-card ui-card-well bg-[#f8f6f1]/90 border border-black/[0.06] rounded-2xl p-6 backdrop-blur-sm ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={`ui-card bg-white/95 border border-black/[0.07] rounded-3xl p-7 shadow-[0_12px_36px_-18px_rgba(28,25,23,0.06)] backdrop-blur-sm transition-all ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
