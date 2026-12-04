import Link from "next/link";
import type { ReactNode } from "react";
import { TrendIcon } from "@/components/console/icons";

/** Shared look for the staff console: soft canvas, white cards, one green accent. */
export const field =
  "h-11 w-full rounded-xl border border-[#e2e8e5] bg-white px-3.5 text-[15px] text-ink outline-none placeholder:text-[#9aa5a0] focus-visible:border-forest focus-visible:ring-4 focus-visible:ring-forest/12";

export const buttonPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.15)_inset,0_6px_16px_-6px_rgba(30,107,88,0.6)] hover:bg-forest-deep disabled:opacity-50";

export const buttonQuiet =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e2e8e5] bg-white px-4 text-sm font-semibold text-ink hover:border-forest/40 hover:bg-[#f6faf8] disabled:opacity-50";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? <p className="text-xs font-semibold tracking-[0.14em] text-forest uppercase">{eyebrow}</p> : null}
        <h1 className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-ink sm:text-[32px]">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5f6b66]">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`min-w-0 rounded-[20px] border border-[#e6ece9] bg-white shadow-[0_1px_2px_rgba(16,24,20,0.04),0_8px_24px_-12px_rgba(16,24,20,0.08)] ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="text-base font-bold tracking-[-0.01em] text-ink">{title}</h2>
        {description ? <p className="mt-1 text-[13px] leading-5 text-[#6b7772]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[13px] font-semibold text-forest hover:bg-[#eef6f2]"
    >
      {children}
    </Link>
  );
}

export function Delta({ now, before, suffix = "vs last period" }: { now: number; before: number; suffix?: string }) {
  if (before === 0 && now === 0) return <span className="text-xs text-[#8a9690]">No activity yet</span>;
  const change = before === 0 ? 100 : Math.round(((now - before) / before) * 100);
  const down = change < 0;
  const flat = change === 0;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-[#6b7772]">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-bold tabular-nums ${
          flat ? "bg-[#f1f4f2] text-[#5f6b66]" : down ? "bg-[#fdecea] text-[#b42318]" : "bg-[#e5f5ee] text-[#137a52]"
        }`}
      >
        {flat ? null : <TrendIcon down={down} className="size-3 shrink-0" />}
        {flat ? "0%" : `${down ? "" : "+"}${change}%`}
      </span>
      {suffix}
    </span>
  );
}

export function Kpi({
  label,
  value,
  icon,
  footer,
  chart,
  tone = "green",
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  footer?: ReactNode;
  chart?: ReactNode;
  tone?: "green" | "amber" | "blue" | "violet" | "red";
}) {
  const tones = {
    red: "bg-[#fdecea] text-[#b42318]",
    green: "bg-[#e5f5ee] text-[#137a52]",
    amber: "bg-[#fff3dc] text-[#b45309]",
    blue: "bg-[#e7f0fe] text-[#2856c5]",
    violet: "bg-[#f0ebfd] text-[#6941c6]",
  } as const;
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-semibold text-[#5f6b66]">{label}</p>
        <span className={`inline-flex size-9 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="text-[32px] leading-none font-extrabold tracking-[-0.03em] text-ink tabular-nums">
          {typeof value === "number" ? value.toLocaleString("en-GB") : value}
        </p>
        {chart ? <div className="w-24 shrink-0">{chart}</div> : null}
      </div>
      {footer ? <div className="mt-3">{footer}</div> : null}
    </Card>
  );
}

const AVATAR_TONES = [
  "bg-[#e5f5ee] text-[#137a52]",
  "bg-[#fff3dc] text-[#b45309]",
  "bg-[#e7f0fe] text-[#2856c5]",
  "bg-[#f0ebfd] text-[#6941c6]",
  "bg-[#fde8f0] text-[#c11574]",
  "bg-[#e0f6f9] text-[#0e7490]",
];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const clean = name.trim() || "?";
  const parts = clean.split(/[\s@._-]+/).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? (parts[1]?.[0] ?? "") : "")).toUpperCase();
  let hash = 0;
  for (const char of clean) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const sizes = { sm: "size-8 text-[11px]", md: "size-9 text-xs", lg: "size-14 text-lg" } as const;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${sizes[size]} ${AVATAR_TONES[hash % AVATAR_TONES.length]}`}
    >
      {initials}
    </span>
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "green" | "amber" | "red" | "gray" | "blue";
  children: ReactNode;
}) {
  const tones = {
    green: "bg-[#e5f5ee] text-[#137a52] [--dot:#16a34a]",
    amber: "bg-[#fff3dc] text-[#a15c07] [--dot:#f59e0b]",
    red: "bg-[#fdecea] text-[#b42318] [--dot:#ef4444]",
    gray: "bg-[#f1f4f2] text-[#5f6b66] [--dot:#9aa5a0]",
    blue: "bg-[#e7f0fe] text-[#2856c5] [--dot:#3b82f6]",
  } as const;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>
      <span className="size-1.5 rounded-full bg-[var(--dot)]" />
      {children}
    </span>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#f1f4f2] text-[#8a9690]">{icon}</span>
      <p className="mt-4 text-sm font-bold text-ink">{title}</p>
      {children ? <p className="mt-1 max-w-sm text-[13px] leading-5 text-[#6b7772]">{children}</p> : null}
    </div>
  );
}

/** A table with a quiet header row; wrap rows in <tbody>. */
export function DataTable({ head, children, minWidth = "44rem" }: { head: ReactNode; children: ReactNode; minWidth?: string }) {
  return (
    // relative keeps screen-reader-only labels inside the scrolling box instead of widening the page.
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead className="text-[11px] font-semibold tracking-[0.08em] text-[#7b8782] uppercase">
          <tr className="border-y border-[#eef2f0] bg-[#fafcfb]">{head}</tr>
        </thead>
        {children}
      </table>
    </div>
  );
}

export const th = "px-5 py-3 font-semibold first:pl-6 last:pr-6";
export const td = "px-5 py-3.5 align-middle first:pl-6 last:pr-6";
export const tr = "border-b border-[#f0f3f1] last:border-0 hover:bg-[#fafcfb]";
