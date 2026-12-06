"use client";

import { useId, useState } from "react";

const GREEN = "var(--color-forest)";
const MINT = "var(--color-mint-400)";
const GRID = "var(--color-sage-200)";
const AXIS = "var(--color-sage-400)";

/** A smooth path through the points (monotone-ish Catmull-Rom). */
function smooth(points: [number, number][]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`;
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[Math.max(0, i - 1)];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const [x3, y3] = points[Math.min(points.length - 1, i + 2)];
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += ` C${c1x},${Math.min(Math.max(c1y, Math.min(y1, y2)), Math.max(y1, y2))} ${c2x},${Math.min(Math.max(c2y, Math.min(y1, y2)), Math.max(y1, y2))} ${x2},${y2}`;
  }
  return d;
}

function niceMax(value: number) {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((n) => n * power >= value / 4) ?? 10;
  return Math.ceil(value / (step * power)) * step * power;
}

export function Sparkline({ values, tone = GREEN }: { values: number[]; tone?: string }) {
  const id = useId().replace(/:/g, "");
  const w = 96;
  const h = 36;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, h - 3 - (v / max) * (h - 8)] as [number, number]);
  const line = smooth(pts);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`s${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={tone} stopOpacity="0.22" />
          <stop offset="1" stopColor={tone} stopOpacity="0" />
        </linearGradient>
      </defs>
      {pts.length > 1 ? <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#s${id})`} /> : null}
      <path d={line} fill="none" stroke={tone} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function AreaChart({
  points,
  series,
}: {
  points: { label: string; a: number; b: number }[];
  series: { a: string; b: string };
}) {
  const id = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const w = 720;
  const h = 260;
  const left = 34;
  const right = 12;
  const top = 14;
  const bottom = 30;
  const max = niceMax(Math.max(1, ...points.map((p) => Math.max(p.a, p.b))));
  const plotW = w - left - right;
  const plotH = h - top - bottom;
  const x = (i: number) => left + (i / Math.max(1, points.length - 1)) * plotW;
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const a = points.map((p, i) => [x(i), y(p.a)] as [number, number]);
  const b = points.map((p, i) => [x(i), y(p.b)] as [number, number]);
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
  const active = hover === null ? null : points[hover];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-label={`${series.a} and ${series.b} over time`}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const px = ((event.clientX - box.left) / box.width) * w;
          const index = Math.round(((px - left) / plotW) * (points.length - 1));
          setHover(Math.min(points.length - 1, Math.max(0, index)));
        }}
      >
        <defs>
          <linearGradient id={`b${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={MINT} stopOpacity="0.28" />
            <stop offset="1" stopColor={MINT} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`a${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={GREEN} stopOpacity="0.3" />
            <stop offset="1" stopColor={GREEN} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={left} x2={w - right} y1={y(tick)} y2={y(tick)} stroke={GRID} strokeDasharray={tick === 0 ? "" : "4 4"} />
            <text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill={AXIS}>
              {Math.round(tick)}
            </text>
          </g>
        ))}
        <path d={`${smooth(b)} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#b${id})`} />
        <path d={smooth(b)} fill="none" stroke={MINT} strokeWidth="2.5" strokeLinecap="round" />
        <path d={`${smooth(a)} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#a${id})`} />
        <path d={smooth(a)} fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" />
        {points.map((p, i) => (
          <text key={`${p.label}-${i}`} x={x(i)} y={h - 8} textAnchor="middle" fontSize="11" fill={hover === i ? "var(--color-ink)" : AXIS}>
            {p.label}
          </text>
        ))}
        {hover !== null ? (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={top} y2={top + plotH} stroke="var(--color-sage-300)" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(points[hover].b)} r="5" fill="var(--color-card)" stroke={MINT} strokeWidth="2.5" />
            <circle cx={x(hover)} cy={y(points[hover].a)} r="5" fill="var(--color-card)" stroke={GREEN} strokeWidth="2.5" />
          </g>
        ) : null}
      </svg>
      {active && hover !== null ? (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-36 -translate-x-1/2 rounded-xl border border-sage-200 bg-white/95 px-3 py-2 text-xs backdrop-blur"
          style={{ left: `clamp(4.5rem, ${(x(hover) / w) * 100}%, calc(100% - 4.5rem))` }}
        >
          <p className="font-bold text-ink">{active.label}</p>
          <p className="mt-1 flex items-center justify-between gap-4 text-sage-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: GREEN }} />
              {series.a}
            </span>
            <span className="font-bold text-ink tabular-nums">{active.a}</span>
          </p>
          <p className="mt-0.5 flex items-center justify-between gap-4 text-sage-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: MINT }} />
              {series.b}
            </span>
            <span className="font-bold text-ink tabular-nums">{active.b}</span>
          </p>
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-sage-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-1 w-4 rounded-full" style={{ background: GREEN }} />
          {series.a}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-1 w-4 rounded-full" style={{ background: MINT }} />
          {series.b}
        </span>
      </div>
      <ul className="sr-only">
        {points.map((p, i) => (
          <li key={`${p.label}-sr-${i}`}>
            {p.label}: {p.a} {series.a.toLowerCase()}, {p.b} {series.b.toLowerCase()}
          </li>
        ))}
      </ul>
    </div>
  );
}

const DONUT_COLORS = [
  "var(--color-forest)",
  "var(--color-mint-400)",
  "var(--color-amber-400)",
  "var(--color-blue-400)",
  "var(--color-violet-400)",
  "var(--color-sage-300)",
];

export function Donut({ rows, centerLabel }: { rows: { label: string; value: number }[]; centerLabel: string }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const radius = 62;
  const stroke = 18;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 160 160" className="size-40 -rotate-90" role="img" aria-label={`${centerLabel}: ${total}`}>
          <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--color-sage-100)" strokeWidth={stroke} />
          {total > 0
            ? rows.map((row, index) => {
                const length = (row.value / total) * circumference;
                const gap = rows.filter((r) => r.value > 0).length > 1 ? 3 : 0;
                const piece = (
                  <circle
                    key={row.label}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={DONUT_COLORS[index % DONUT_COLORS.length]}
                    strokeWidth={stroke}
                    strokeDasharray={`${Math.max(0, length - gap)} ${circumference}`}
                    strokeDashoffset={-offset}
                    strokeLinecap="butt"
                  />
                );
                offset += length;
                return row.value > 0 ? piece : null;
              })
            : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">{total}</span>
          <span className="text-[11px] font-semibold text-sage-500">{centerLabel}</span>
        </div>
      </div>
      <ul className="grid w-full min-w-0 gap-2.5">
        {rows.map((row, index) => (
          <li key={row.label} className="flex items-center gap-3 text-sm">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: DONUT_COLORS[index % DONUT_COLORS.length] }} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink">{row.label}</span>
            <span className="font-bold tabular-nums text-ink">{row.value}</span>
            <span className="w-10 text-right text-xs text-sage-500 tabular-nums">
              {total === 0 ? "0%" : `${Math.round((row.value / total) * 100)}%`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Bars({ points, label }: { points: { label: string; value: number }[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(1, ...points.map((p) => p.value)));
  return (
    <div>
      <div className="flex h-44 items-end gap-2 sm:gap-3" role="img" aria-label={label}>
        {points.map((point, index) => {
          const pct = (point.value / max) * 100;
          const last = index === points.length - 1;
          return (
            <div
              key={`${point.label}-${index}`}
              className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              onPointerEnter={() => setHover(index)}
              onPointerLeave={() => setHover(null)}
            >
              {hover === index ? (
                <span className="absolute -top-1 z-10 -translate-y-full rounded-xl bg-ink px-2 py-1 text-xs font-bold whitespace-nowrap text-white tabular-nums">
                  {point.value}
                </span>
              ) : null}
              <div className="flex h-full w-full max-w-10 items-end rounded-t-xl bg-sage-100">
                <div
                  className={`w-full rounded-t-xl ${last ? "bg-forest" : hover === index ? "bg-mint-500" : "bg-mint-300"}`}
                  style={{ height: `${Math.max(pct, point.value ? 4 : 0)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {points.map((point, index) => (
          <span key={`${point.label}-l-${index}`} className="min-w-0 flex-1 truncate text-center text-[11px] text-sage-500">
            {point.label}
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {points.map((point, index) => (
          <li key={`${point.label}-sr-${index}`}>
            {point.label}: {point.value}
          </li>
        ))}
      </ul>
    </div>
  );
}
