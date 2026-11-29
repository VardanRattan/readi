import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  className = "",
  ...props
}: ButtonProps) {
  const sizeStyles: Record<ButtonSize, string> = {
    sm: "px-3.5 py-1.5 text-xs rounded-xl gap-1.5",
    md: "px-5 py-2.5 text-sm rounded-2xl gap-2",
    lg: "px-7 py-3.5 text-base rounded-2xl gap-2.5",
  };

  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      "bg-[#2f5d50] hover:bg-[#254b40] !text-white shadow-[0_8px_20px_-8px_rgba(47,93,80,0.5)] font-semibold border border-transparent disabled:opacity-50 hover:scale-[1.02]",
    secondary:
      "bg-white hover:bg-[#f8f6f1] text-[#1c1917] border border-black/[0.1] font-semibold shadow-2xs disabled:opacity-50 hover:border-black/[0.18]",
    ghost:
      "bg-transparent hover:bg-black/[0.04] text-[#57534e] hover:text-[#1c1917] border border-transparent font-medium disabled:opacity-50",
    danger:
      "bg-[#fee2e2] hover:bg-[#fecaca] text-[#b91c1c] border border-[#b91c1c]/20 font-medium disabled:opacity-50",
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center transition-all duration-200 ease-out hover:-translate-y-0.5 cursor-pointer select-none active:translate-y-0 active:scale-[0.99] disabled:pointer-events-none disabled:hover:translate-y-0 ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {isLoading && (
        <svg
          className="animate-spin -ml-1 h-4 w-4 text-current"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
