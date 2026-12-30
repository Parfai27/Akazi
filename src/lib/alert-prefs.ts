import { JOB_FUNCTIONS, functionLabel, functionPhrase, type JobFunction } from "@/lib/organize";

/** What a person asked their job alerts to be. Safe to use in the browser. */
export type AlertPlace = "rwanda" | "remote";
export type AlertExperience = "" | "new" | "some" | "senior";
export type AlertFrequency = "daily" | "weekly";

export type AlertPrefs = {
  /** Kinds of work they picked. Empty means Akazi works it out from their studies or CV. */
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

/** Kinds of work a person can pick. AI training gigs are left out of guesses, so they are only sent when picked. */
export const ALERT_KINDS = JOB_FUNCTIONS.filter((item) => item.id !== "other");
export const MAX_KINDS = 5;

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

/** What a course of study leads to. One course can lead to several kinds of work. */
const STUDY_KINDS: { id: JobFunction; pattern: RegExp }[] = [
  {
    id: "tech",
    pattern:
      /\b(software|comput\w*|information (technology|systems?|security)|informatics|ict|it|programming|developer|cyber\w*|network(s|ing)?|web|data (science|engineering)|artificial intelligence|machine learning|telecom\w*|embedded)\b/i,
  },
  {
    id: "engineering",
    pattern:
      /\b(civil|mechanic\w*|electric\w*|electronic\w*|mechatronic\w*|construction|architecture|survey\w*|quantity|mining|metallurg\w*|geolog\w*|industrial|chemical engineering|water|energy|renewable|automotive|plumb\w*|weld\w*|(?<!software |computer |data |network |security )engineering)\b/i,
  },
  { id: "finance", pattern: /\b(account\w*|financ\w*|bank\w*|audit\w*|tax\w*|econom\w*|insurance|actuar\w*|cpa|acca|bookkeep\w*)\b/i },
  {
    id: "health",
    pattern:
      /\b(nurs\w*|medic(al|ine)|pharma\w*|health|midwi\w*|clinical|dent\w*|laborator\w*|nutrition\w*|physiotherap\w*|biomedical|surgery|radiolog\w*|an(a)?esthe\w*|epidemiolog\w*)\b/i,
  },
  { id: "education", pattern: /\b(educat\w*|teach\w*|pedagog\w*|linguist\w*|translat\w*|languages?|literature)\b/i },
  {
    id: "research",
    pattern: /\b(statist\w*|data|econom\w*|mathemat\w*|physics|chemistry|biolog\w*|biotechnolog\w*|demograph\w*|research|monitoring|m&e)\b/i,
  },
  {
    id: "management",
    pattern: /\b(business (administration|management|studies)|management(?! information)|mba|entrepreneur\w*|strategy|leadership)\b/i,
  },
  { id: "admin", pattern: /\b(administrati\w*|secretar\w*|office|public administration)\b/i },
  { id: "hr", pattern: /\b(human resources?|hr|hrm|labou?r relations)\b/i },
  { id: "legal", pattern: /\b(law|legal|llb|llm|compliance)\b/i },
  { id: "sales", pattern: /\b(sales|commerce|business development|marketing)\b/i },
  { id: "marketing", pattern: /\b(marketing|communications?|journalis\w*|media|public relations|advertis\w*|branding)\b/i },
  { id: "customer", pattern: /\b(customer (service|care|support)|call cent(re|er))\b/i },
  { id: "design", pattern: /\b(design\w*|graphics?|multimedia|fine arts?|animation|creative|film|photograph\w*)\b/i },
  { id: "logistics", pattern: /\b(logistic\w*|procurement|supply chain|transport\w*|aviation|warehous\w*)\b/i },
  {
    id: "agriculture",
    pattern: /\b(agri\w*|agro\w*|veterinar\w*|environment\w*|forest\w*|crops?|soil|food science|animal|climate|horticultur\w*|rural development)\b/i,
  },
  {
    id: "programmes",
    pattern:
      /\b(development studies|sociolog\w*|social (work|sciences?|studies)|international (relations|development)|gender|humanitarian|political science|psycholog\w*|programmes?|community|project management)\b/i,
  },
  { id: "hospitality", pattern: /\b(hotel\w*|hospitality|touris\w*|culinary|travel|chef)\b/i },
  { id: "security", pattern: /\b(military|defen[cs]e|(?<!cyber |information )security (studies|and|management))\b/i },
];

/** The kinds of work these studies lead to, best guess first. */
export function kindsFromStudies(studies: string): JobFunction[] {
  const text = studies.trim();
  if (!text) return [];
  const named = ALERT_KINDS.filter((item) =>
    [item.label.toLowerCase(), functionPhrase(item.id).toLowerCase()].includes(text.toLowerCase()),
  ).map((item) => item.id);
  if (named.length > 0) return named;
  return STUDY_KINDS.filter((rule) => rule.pattern.test(text))
    .map((rule) => rule.id)
    .slice(0, MAX_KINDS);
}

/** The one or two kinds of work a CV talks about most. A CV mentions many things in passing, so single hits are ignored. */
export function kindsFromCv(cvText: string): JobFunction[] {
  const text = cvText.slice(0, 8000);
  const scored = STUDY_KINDS.map((rule) => ({
    id: rule.id,
    hits: (text.match(new RegExp(rule.pattern.source, "gi")) ?? []).length,
  }))
    .filter((item) => item.hits >= 2)
    .sort((a, b) => b.hits - a.hits);
  const best = scored[0]?.hits ?? 0;
  return scored.filter((item) => item.hits >= best * 0.6).slice(0, 2).map((item) => item.id);
}

/** The kinds a person's alerts cover: what they picked, else what their studies lead to, else what their CV shows. */
export function wantedKinds(prefs: AlertPrefs, studies: string, cvText: string): JobFunction[] {
  if (prefs.kinds.length > 0) return prefs.kinds;
  const studied = kindsFromStudies(studies);
  return studied.length > 0 ? studied : kindsFromCv(cvText);
}

function listed(items: string[]) {
  if (items.length < 2) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The preferences in one line, for the person and for staff. */
export function describePrefs(prefs: AlertPrefs, kinds: JobFunction[] = prefs.kinds) {
  const work = kinds.length > 0 ? listed(kinds.map((id) => functionLabel(id))) : "Any role that fits their studies";
  const where = prefs.places.length === 2 ? "Rwanda and remote" : prefs.places[0] === "remote" ? "remote only" : "Rwanda only";
  const level = ALERT_EXPERIENCE.find((item) => item.id === prefs.experience && item.id)?.label.toLowerCase();
  const often = prefs.frequency === "weekly" ? "once a week" : "at most once a day";
  return [work, where, level, often].filter(Boolean).join(" · ");
}
