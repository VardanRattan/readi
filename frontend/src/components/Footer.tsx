export function Footer() {
  return (
    <footer className="site-footer relative w-full overflow-hidden select-none bg-gradient-to-b from-transparent via-[#f8f6f1]/40 to-[#f8f6f1]/85">
      {/* Giant Hydras-style bottom watermark: Readi wordmark cut out from the video frame itself */}
      <div
        className="relative block w-full overflow-hidden pointer-events-none select-none leading-none -mb-1 pt-8"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1000 245"
          className="relative block w-full align-bottom overflow-visible"
        >
          <defs>
            {/* Cutout clip path defining the Readi letterforms with complete headroom for the dot of the i */}
            <clipPath id="readi-video-frame-cutout">
              <text
                x="500"
                y="200"
                textAnchor="middle"
                textLength="980"
                lengthAdjust="spacingAndGlyphs"
                fontSize="210"
                fontWeight="800"
                fontFamily="'Newsreader', Georgia, serif"
              >
                Readi
              </text>
            </clipPath>
          </defs>

          {/* Video frame image cut directly into the text glyphs — no solid paint, no artificial borders */}
          <image
            href="/landing/hero-poster.jpg"
            x="0"
            y="-60"
            width="1000"
            height="320"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#readi-video-frame-cutout)"
            className="filter saturate-[1.25] contrast-[1.2] brightness-[0.78]"
          />
        </svg>
      </div>
    </footer>
  );
}
