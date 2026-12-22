/**
 * The end-of-year look: a greeting strip, a string of lights under the top bar, and a star on the logo.
 *
 * Pages are cached, so the visitor's clock decides whether it shows. The script sets `data-festive` on <html> before
 * the first paint, and the styles in globals.css keep every `akazi-festive` element hidden without it. Nothing needs
 * deploying for the season to end. Once it has, this file, its uses and its styles can be deleted.
 */

/** Midnight in Kigali at the start of 2027, when the greeting changes. */
const NEW_YEAR = "2027-01-01T00:00:00+02:00";
/** The end of 4 January 2027 in Kigali. */
const SEASON_END = "2027-01-05T00:00:00+02:00";

const SEASON_SCRIPT = `{const n=Date.now();if(n<Date.parse("${SEASON_END}"))document.documentElement.dataset.festive=n<Date.parse("${NEW_YEAR}")?"holidays":"newyear"}`;

/** Goes first in <body>. <html> needs suppressHydrationWarning, since this adds an attribute to it. */
export function FestiveSeason() {
  return <script dangerouslySetInnerHTML={{ __html: SEASON_SCRIPT }} />;
}

const STAR = "M8 0.8l2.1 4.5 4.9.6-3.6 3.4.9 4.9L8 11.8l-4.3 2.4.9-4.9L1 5.9l4.9-.6z";

function Star({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d={STAR} fill="#f5b942" />
    </svg>
  );
}

export function FestiveStrip() {
  return (
    <div className="akazi-festive akazi-festive-strip bg-[#0f3a30] text-white print:hidden">
      <p className="mx-auto flex min-h-10 w-full max-w-6xl items-center justify-center gap-2.5 px-4 py-2 text-center text-sm font-semibold sm:px-6">
        <Star className="size-3.5 shrink-0" />
        <span className="akazi-festive-holidays">Happy holidays from all of us at Akazi</span>
        <span className="akazi-festive-newyear">Happy New Year 2027 from all of us at Akazi</span>
        <Star className="size-3.5 shrink-0" />
      </p>
    </div>
  );
}

const SPAN = 240;
// Enough lengths of wire for a very wide screen; the rest is clipped.
const LENGTHS = Array.from({ length: 16 }, (_, index) => index);
const BULBS = [
  { x: 30, y: 10.5, color: "#f5b942" },
  { x: 90, y: 17.5, color: "#ffffff" },
  { x: 150, y: 17.5, color: "#5fbf99" },
  { x: 210, y: 10.5, color: "#f5b942" },
];

/** Hangs over the top of the page without taking space, and scrolls away with it. */
export function FestiveLights() {
  return (
    <div aria-hidden="true" className="akazi-festive pointer-events-none relative z-10 h-0 print:hidden">
      <div className="absolute inset-x-0 top-0 flex h-9 overflow-hidden">
        {LENGTHS.map((length) => (
          <svg key={length} viewBox={`0 0 ${SPAN} 36`} width={SPAN} height={36} className="shrink-0">
            <path d={`M0 0Q${SPAN / 2} 38 ${SPAN} 0`} fill="none" stroke="#2f8a72" strokeWidth="1.5" />
            {BULBS.map((bulb, index) => (
              <g key={bulb.x} className={`akazi-bulb akazi-bulb-${index % 3}`}>
                <circle cx={bulb.x} cy={bulb.y + 7} r="9" fill={bulb.color} fillOpacity="0.2" />
                <rect x={bulb.x - 2} y={bulb.y - 1.5} width="4" height="4" rx="1" fill="#2f8a72" />
                <ellipse cx={bulb.x} cy={bulb.y + 7} rx="3.6" ry="5" fill={bulb.color} />
              </g>
            ))}
          </svg>
        ))}
      </div>
    </div>
  );
}

/** Sits on the tallest bar of the logo mark. The parent must be positioned. */
export function FestiveLogoStar() {
  return (
    <svg viewBox="-1 -1 18 18" aria-hidden="true" className="akazi-festive pointer-events-none absolute -top-2 left-4 size-5">
      <path d={STAR} fill="#f5b942" stroke="#fff" strokeWidth="2" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}
