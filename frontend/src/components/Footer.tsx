export function Footer() {
  return (
    <footer className="site-footer relative w-full overflow-hidden select-none bg-gradient-to-b from-transparent via-[#f8f6f1]/60 to-[#f8f6f1]">
      {/* Landscape background photo fading in seamlessly with the warm canvas of the page */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/landing/hero-poster.jpg"
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover object-bottom pointer-events-none opacity-45 mix-blend-multiply filter saturate-[0.85] sepia-[0.16] [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_20%,rgba(0,0,0,0.3)_55%,rgba(0,0,0,0.85)_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,transparent_20%,rgba(0,0,0,0.3)_55%,rgba(0,0,0,0.85)_100%)]"
      />
      {/* Atmospheric hue wash seamlessly merging the page background and footer */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#f8f6f1]/40 to-[#2f5d50]/10 pointer-events-none" />

      {/* Giant Hydras-style bottom watermark SVG wordmark touching the bottom edge */}
      <div
        className="relative block w-full overflow-hidden pointer-events-none select-none leading-none -mb-1 pt-6"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1000 230"
          className="relative block w-full align-bottom overflow-visible"
        >
          <text
            x="500"
            y="205"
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
