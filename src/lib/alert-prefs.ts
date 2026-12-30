import { JOB_FUNCTIONS, functionLabel, type JobFunction } from "@/lib/organize";

/** What a person asked their job alerts to be. Safe to use in the browser. */
export type AlertPlace = "rwanda" | "remote";
export type AlertExperience = "" | "new" | "some" | "senior";
export type AlertFrequency = "daily" | "weekly";

export type AlertPrefs = {
  /** Kinds of work picked at sign-up on 30 and 31 December 2026. Used only for someone who gave no studies. */
  kinds: JobFunction[];
  places: AlertPlace[];
  experience: AlertExperience;
  frequency: AlertFrequency;
  /** No emails before this moment. */
  pausedUntil: string | null;
};

export const ALERT_PLACES: { id: AlertPlace; label: string; hint: string }[] = [
  { id: "rwanda", label: "In Rwanda", hint: "On-site and hybrid work" },
  { id: "remote", label: "Remote", hint: "Often with companies abroad" },
];

export const ALERT_EXPERIENCE: { id: AlertExperience; label: string; hint: string }[] = [
  { id: "new", label: "Student or new graduate", hint: "Internships and first jobs" },
  { id: "some", label: "Some experience", hint: "About 1 to 4 years" },
  { id: "senior", label: "Experienced", hint: "5 years or more" },
  { id: "", label: "Show me every level", hint: "From internships to directors" },
];

export const ALERT_FREQUENCY: { id: AlertFrequency; label: string; hint: string }[] = [
  { id: "daily", label: "Once a day at most", hint: "Nothing on days without a match" },
  { id: "weekly", label: "Once a week", hint: "The week's best matches together" },
];

const ALERT_KINDS = JOB_FUNCTIONS.filter((item) => item.id !== "other");
const MAX_KINDS = 5;

export function defaultPrefs(): AlertPrefs {
  return { kinds: [], places: ["rwanda", "remote"], experience: "", frequency: "daily", pausedUntil: null };
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function pickList<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(value)) return [];
  return allowed.filter((item) => value.includes(item));
}

/** Turns anything, such as a form or a stored record, into preferences that make sense. */
export function cleanPrefs(value: unknown): AlertPrefs {
  const base = defaultPrefs();
  if (!value || typeof value !== "object") return base;
  const raw = value as Record<string, unknown>;
  const places = pickList(raw.places, ["rwanda", "remote"] as const);
  const paused = typeof raw.pausedUntil === "string" && !Number.isNaN(Date.parse(raw.pausedUntil)) ? raw.pausedUntil : null;
  return {
    kinds: pickList(raw.kinds, ALERT_KINDS.map((item) => item.id)).slice(0, MAX_KINDS),
    places: places.length > 0 ? places : base.places,
    experience: pick(raw.experience, ["", "new", "some", "senior"] as const, base.experience),
    frequency: pick(raw.frequency, ["daily", "weekly"] as const, base.frequency),
    pausedUntil: paused,
  };
}

/** Preferences from their stored form. People who signed up before these existed get the defaults. */
export function readPrefs(stored: string | null | undefined): AlertPrefs {
  if (!stored) return defaultPrefs();
  try {
    return cleanPrefs(JSON.parse(stored));
  } catch {
    return defaultPrefs();
  }
}

function listed(items: string[]) {
  if (items.length < 2) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The preferences in one line, for the person and for staff. `studied` is what their alerts look for. */
export function describePrefs(prefs: AlertPrefs, studied: string[]) {
  const work =
    studied.length > 0 ? listed(studied) : prefs.kinds.length > 0 ? listed(prefs.kinds.map((id) => functionLabel(id))) : "No studies given yet";
  const where = prefs.places.length === 2 ? "Rwanda and remote" : prefs.places[0] === "remote" ? "remote only" : "Rwanda only";
  const level = ALERT_EXPERIENCE.find((item) => item.id === prefs.experience && item.id)?.label.toLowerCase();
  const often = prefs.frequency === "weekly" ? "once a week" : "at most once a day";
  return [work, where, level, often].filter(Boolean).join(" · ");
}
