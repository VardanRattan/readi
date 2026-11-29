export function Footer() {
  return (
    <footer className="site-footer relative w-full overflow-hidden select-none bg-gradient-to-b from-transparent via-[#f8f6f1]/30 to-[#f8f6f1]/55 backdrop-blur-[2px]">
      {/* Landscape background photo: balanced depth with atmospheric fade */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/landing/hero-poster.jpg"
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover object-bottom pointer-events-none opacity-65 filter saturate-[0.92] contrast-[1.02] [mask-image:linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.45)_30%,black_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.45)_30%,black_100%)]"
      />

      {/* Atmospheric hue wash morphing the footer tone into the natural forest canvas */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#f8f6f1]/25 to-[#2f5d50]/15 pointer-events-none" />

      {/* Giant Hydras-style bottom watermark SVG wordmark with rim-light and rich landscape depth */}
      <div
        className="relative block w-full overflow-hidden pointer-events-none select-none leading-none -mb-1 pt-8"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1000 245"
          className="relative block w-full align-bottom overflow-visible"
        >
          <defs>
            {/* Morph gradient: blends from luminous alpine sage to rich deep forest pine */}
            <linearGradient
              id="readi-footer-gradient"
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#285747" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#1e4437" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#142e25" stopOpacity="0.96" />
            </linearGradient>

            {/* Depth filter: subtle luminous rim shadow and soft ambient grounding */}
            <filter
              id="readi-footer-depth"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feDropShadow
                dx="0"
                dy="1"
                stdDeviation="2"
                floodColor="rgba(255, 255, 255, 0.75)"
                floodOpacity="0.8"
              />
              <feDropShadow
                dx="0"
                dy="6"
                stdDeviation="16"
                floodColor="rgba(18, 42, 33, 0.3)"
                floodOpacity="0.6"
              />
            </filter>
          </defs>

          <text
            x="500"
            y="200"
            textAnchor="middle"
            textLength="980"
            lengthAdjust="spacingAndGlyphs"
            fontSize="205"
            fontWeight="800"
            fill="url(#readi-footer-gradient)"
            stroke="rgba(255, 255, 255, 0.6)"
            strokeWidth="1.4"
            style={{ paintOrder: "stroke fill" }}
            filter="url(#readi-footer-depth)"
            fontFamily="'Newsreader', Georgia, serif"
          >
            Readi
          </text>
        </svg>
      </div>
    </footer>
  );
}
