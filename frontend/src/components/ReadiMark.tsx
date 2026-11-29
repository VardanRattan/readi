interface ReadiMarkProps {
  className?: string;
  size?: number;
}

export function ReadiMark({ className, size = 32 }: ReadiMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Precision squircle base */}
      <rect
        x="1.5"
        y="1.5"
        width="45"
        height="45"
        rx="13"
        fill="#ffffff"
        stroke="#2f5d50"
        strokeWidth="1.5"
        strokeOpacity="0.18"
      />
      {/* Subtle inner highlight bezel */}
      <rect
        x="3"
        y="3"
        width="42"
        height="42"
        rx="11.5"
        fill="url(#readi-glass-sheen)"
        fillOpacity="0.6"
      />
      {/* Precision architectural 'r' stem */}
      <rect x="15" y="15" width="4" height="18" rx="2" fill="#2f5d50" />
      {/* Precision architectural 'r' arch */}
      <path
        d="M17 21.5C18.5 17.8 21.5 16 25.5 16C29 16 31.8 17.8 33 20.8"
        stroke="#2f5d50"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* Optical proof aperture focal point */}
      <circle cx="33" cy="29" r="3.2" fill="#b45309" />
      <circle cx="33" cy="29" r="1.2" fill="#ffffff" />
      <defs>
        <linearGradient
          id="readi-glass-sheen"
          x1="3"
          y1="3"
          x2="45"
          y2="45"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#edf3ef" stopOpacity="0.2" />
        </linearGradient>
      </defs>
    </svg>
  );
}
