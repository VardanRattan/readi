export function Footer() {
  return (
    <footer className="site-footer relative w-full overflow-hidden bg-white select-none border-t border-[rgba(28,25,23,0.08)]">
      {/* Landscape background photo matching Hydras */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/landing/hero-poster.jpg"
        alt="Landscape atmospheric background"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover object-bottom pointer-events-none opacity-50"
      />
      {/* Gradient overlay transitioning from page background to translucent */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#f8f6f1] via-[#f8f6f1]/60 to-transparent pointer-events-none" />

      {/* Giant Hydras-style bottom watermark SVG wordmark touching the bottom edge */}
      <div
        className="relative block w-full overflow-hidden pointer-events-none select-none leading-none -mb-1"
        aria-hidden="true"
      >
        <svg
          viewBox="0 50 1000 150"
          className="relative block w-full align-bottom"
        >
          <text
            x="500"
            y="200"
            textAnchor="middle"
            textLength="980"
            lengthAdjust="spacingAndGlyphs"
            fontSize="210"
            fontWeight="800"
            fill="rgba(47, 93, 80, 0.22)"
            fontFamily="'Newsreader', Georgia, serif"
          >
            Readi
          </text>
        </svg>
      </div>
    </footer>
  );
}
