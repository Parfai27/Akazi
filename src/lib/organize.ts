export type Shelf = "kigali" | "country" | "remote";
export type JobFunction =
  | "aitraining"
  | "health"
  | "agriculture"
  | "security"
  | "legal"
  | "hr"
  | "tech"
  | "engineering"
  | "finance"
  | "logistics"
  | "research"
  | "design"
  | "marketing"
  | "customer"
  | "hospitality"
  | "sales"
  | "admin"
  | "education"
  | "programmes"
  | "management"
  | "other";

export const SHELVES: { id: Shelf; label: string; hint: string }[] = [
  { id: "kigali", label: "In Kigali", hint: "On-site and hybrid" },
  { id: "country", label: "Elsewhere in Rwanda", hint: "On-site and hybrid" },
  { id: "remote", label: "Remote", hint: "Anywhere" },
];

/**
 * Kinds of work, named the way job seekers search. "other" is for titles no rule recognises: public pages show no
 * kind for those rather than a vague label.
 */
export const JOB_FUNCTIONS: { id: JobFunction; label: string }[] = [
  { id: "tech", label: "IT & Software" },
  { id: "engineering", label: "Engineering & Construction" },
  { id: "finance", label: "Finance & Accounting" },
  { id: "health", label: "Health & Medical" },
  { id: "education", label: "Education & Training" },
  { id: "research", label: "Research & Data" },
  { id: "management", label: "Management & Strategy" },
  { id: "admin", label: "Administration" },
  { id: "hr", label: "Human Resources" },
  { id: "legal", label: "Legal & Compliance" },
  { id: "sales", label: "Sales & Business Development" },
  { id: "marketing", label: "Marketing & Communications" },
  { id: "customer", label: "Customer Service" },
  { id: "design", label: "Design & Creative" },
  { id: "logistics", label: "Logistics & Procurement" },
  { id: "agriculture", label: "Agriculture & Environment" },
  { id: "programmes", label: "Programmes & Community" },
  { id: "hospitality", label: "Hospitality & Tourism" },
  { id: "security", label: "Security & Defence" },
  { id: "aitraining", label: "AI training" },
  { id: "other", label: "Other" },
];

/**
 * Checked in order and the first match wins, so a specific kind comes before a broad one: "Head of Legal" is legal
 * work before it is management, and "Software Engineer" is IT before it is engineering.
 */
const FUNCTION_RULES: { id: JobFunction; pattern: RegExp }[] = [
  {
    id: "aitraining",
    pattern: /\b(ai trainers?|ai training|evaluators?|annotat\w*|contributors?|prompt|mathlib|lean 4)\b|\((swe|ml engineering)\)/i,
  },
  {
    id: "health",
    pattern:
      /\b(physicians?|doctors?|nurs\w*|medic\w*|clinic\w*|pharma\w*|surge\w*|(onco|radio|patho|dermato|endocrino|nephro|rheumato|ophthalmo|otolaryngo|gyneco|cardio|neuro|uro|hemato|anesthesio|epidemio)log\w*|hospitals?|hospitalists?|inpatient|intensivist|midwi\w*|dentist|health\w*|epidemiolog\w*|nutrition\w*|patients?|caregivers?)\b/i,
  },
  {
    id: "agriculture",
    pattern: /\b(agri\w*|agronom\w*|farm\w*|seeds?|livestock|veterinar\w*|environment\w*|climate|forest\w*|outgrow\w*|crops?|food science)\b/i,
  },
  {
    id: "security",
    pattern:
      /\b(military|defen[cs]e|combat|weapons?|intelligence|special forces|sigint|veterans?|national security|security (guards?|officers?|advisor|risk)|fire officer|fighter pilot|irregular warfare|surveillance)\b/i,
  },
  {
    id: "legal",
    pattern:
      /\b(legal|lawyers?|attorneys?|counsel|litigation|compliance|regulatory|paralegal|contracts? (managers?|management|officers?|counsel)|contract management|investigat\w*|risk|data protection)\b/i,
  },
  {
    id: "hr",
    pattern:
      /\b(human resources?|hr|recruit\w*|talent|payroll|compensation|people partner|learning (and|&) development|training (and|&) development|organi[sz]ational (development|effectiveness))\b/i,
  },
  // Capitals only, so the word "it" in a title is not read as IT.
  { id: "tech", pattern: /\b(IT|ICT|CUDA|QA)\b/ },
  {
    id: "tech",
    pattern:
      /\b(software|developers?|programmers?|devops|site reliability|cloud|network\w*|system(s)? administrators?|administrators?|data cent(re|er)|data engineer\w*|data platform|mobile|information systems|databases?|distributed systems|containers?|containeri[sz]w*|virtuali[sz]w*|sdk|embedded|platform|infrastructure security|productivity engineer|sustaining operations|front[- ]?end|back[- ]?end|full[- ]stack|ubuntu|linux|kernel|python|golang|rust|java\w*|kubernetes|k8s|engineering (managers?|directors?|leads?)|product (managers?|lead)|salesforce|netsuite|jira|solutions? architect\w*|architecture manager|cyber\w*|information security|iot|digital officer|it service|technology|tech)\b/i,
  },
  {
    id: "engineering",
    pattern:
      /\b(engineer\w*|construction|civil|electric\w*|mechanic\w*|technicians?|maintenance|architects?|surveyors?|water|scada|(industrial|plant) automation|automation engineer\w*|production|plumb\w*|hvac|ventilation|weld\w*|metallurg\w*|ndt|inspectors?|inspection|energy|elevator|manufactur\w*|cam|materials|aerodynamics|hardware)\b/i,
  },
  {
    id: "finance",
    pattern:
      /\b(accountants?|accounting|accounts|financ\w*|audit\w*|tax|bookkeep\w*|treasur\w*|credit|loans?|bank\w*|tellers?|cashiers?|invest\w*|actuar\w*|billing|revenue|reconciliation|settlements?|trader|rates|m&a|debt|insurance|economist|cost)\b/i,
  },
  {
    id: "logistics",
    pattern:
      /\b(procurement|purchas\w*|supply chain|logistic\w*|store ?keepers?|warehouse|inventory|drivers?|fleet|transport\w*|cargo|freight|deliver\w*|shipping|aviation|flight|loading|parcel|assets?|ma(r)?sh?aller)\b/i,
  },
  {
    id: "customer",
    pattern:
      /\b(customer (service|support|care|experience|success)|customer relationship\w*|clients? service|call cent(re|er)|support specialist|care officers?|relationship officers?|passport|help ?desk|claims)\b/i,
  },
  {
    id: "hospitality",
    pattern: /\b(hotel\w*|hospitality|chefs?|cooks?|waiters?|waitress\w*|touris\w*|travel|tour guides?|housekeep\w*|barista|catering|restaurant)\b/i,
  },
  {
    id: "sales",
    pattern:
      /\b(sales|business development|bdr|sdr|account executives?|account managers?|growth|commercial|alliances?|partnerships?|channels?|agents?|ventas|ventes|shoppers?|retail|category manager|portfolio development|gifts|fundrais\w*|advancement|store associate)\b/i,
  },
  {
    id: "marketing",
    pattern:
      /\b(market\w*|communicat\w*|coomunication|public relations|pr|comms|media|brand\w*|content|campaigns?|ads|advertis\w*|storytelling|narrative|journalis\w*|editors?|writers?|authors?|copy\w*|crm)\b/i,
  },
  {
    id: "research",
    pattern:
      /\b(data(?! entry)|analytics?|analysts?|research\w*|scien\w*|statistic\w*|biostatist\w*|m&e|monitoring|evaluation|physics|chemistry|mathematic\w*|math|biolog\w*|bioinformatic\w*|insights?|stem|neuroscien\w*|computational)\b/i,
  },
  {
    id: "design",
    pattern: /\b(design\w*|graphics?|ux|ui|animat\w*|motion|photo\w*|video|artists?|illustrat\w*|creative|3d)\b/i,
  },
  {
    id: "admin",
    pattern: /\b(administrative|admin|assistants?|secretar\w*|receptionists?|clerks?|office (manager|assistant)|executive assistant|data entry|coordinators?)\b/i,
  },
  {
    id: "education",
    pattern:
      /\b(teach\w*|lecturers?|tutors?|professors?|schools?|curricul\w*|education\w*|learning|academ\w*|students?|admissions?|coach\w*|trainers?|training|facilitators?|instructors?|adjuncts?|provosts?|enroll\w*|language|translat\w*|interpret\w*|linguist\w*)\b/i,
  },
  {
    id: "programmes",
    pattern:
      /\b(program(me)?s?|projects? (officer|assistant|associate)|community|humanitarian|social work\w*|protection|gender|youth|field officer|outreach|impact|foundation)\b/i,
  },
  {
    id: "management",
    pattern:
      /\b(managers?|management|directors?|head|chief|ceo|cfo|coo|vp|vice president|strategy|strategic|planning|project (manager|leader)|operations|executive|leads?|leaders?|leadership|supervisors?|deputy|advisor)\b/i,
  },
];

export function shelfOf(job: { place: string; workMode: string }): Shelf {
  if (job.workMode === "remote") return "remote";
  if (job.place === "kigali") return "kigali";
  return "country";
}

export function jobFunction(title: string): JobFunction {
  const match = FUNCTION_RULES.find((rule) => rule.pattern.test(title));
  return match?.id ?? "other";
}

export function functionLabel(id: string) {
  return JOB_FUNCTIONS.find((item) => item.id === id)?.label ?? "Other";
}

/** The kind of work to show on public pages, or null when no rule recognised the title. */
export function shownFunction(title: string): string | null {
  const id = jobFunction(title);
  return id === "other" ? null : functionLabel(id);
}

/** The kind of work inside a sentence, as in "a remote IT and software role". */
export function functionPhrase(id: string) {
  return functionLabel(id)
    .replace(" & ", " and ")
    .replace(/\b(?!IT\b|AI\b)([A-Z])/g, (letter) => letter.toLowerCase());
}

export function shelfLabel(id: string) {
  return SHELVES.find((item) => item.id === id)?.label ?? id;
}

type Dated = { deadlineAt: string | null; postedAt: string | null; firstSeenAt: string };

function time(iso: string | null) {
  if (!iso) return Number.NaN;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? Number.NaN : value;
}

export function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.getTime();
}

export function deadlineKind(iso: string | null, today = startOfToday()): "soon" | "later" | "passed" | "none" {
  const end = time(iso);
  if (Number.isNaN(end)) return "none";
  if (end < today) return "passed";
  return end - today <= 21 * 86_400_000 ? "soon" : "later";
}

export function deadlineOpen(iso: string | null, today = startOfToday()): boolean {
  return deadlineKind(iso, today) !== "passed";
}

/** A role posted within this window is New. */
export const NEW_WINDOW_MS = 7 * 86_400_000;

export function postedRecently(job: { postedAt: string | null }, now = Date.now()) {
  const posted = time(job.postedAt);
  if (Number.isNaN(posted)) return false;
  const age = now - posted;
  return age >= -86_400_000 && age <= NEW_WINDOW_MS;
}

/** Newest posting first. A role with no post date follows dated ones. */
export function compareOpenings<T extends Dated>(a: T, b: T) {
  const rank = (job: Dated) => {
    const posted = time(job.postedAt);
    return Number.isNaN(posted) ? Number.NEGATIVE_INFINITY : posted;
  };
  const posted = rank(b) - rank(a);
  if (posted !== 0) return posted;
  const endA = time(a.deadlineAt);
  const endB = time(b.deadlineAt);
  const left = Number.isNaN(endA) ? Number.POSITIVE_INFINITY : endA;
  const right = Number.isNaN(endB) ? Number.POSITIVE_INFINITY : endB;
  return left - right;
}

/**
 * Internships, apprenticeships, trainee and graduate schemes. "Internal" and "international" do not count, and
 * "Graduate" only counts at the start of a title ("Graduate Software Engineer", not "Post Graduate Admissions").
 */
const INTERNSHIP_PATTERN =
  /\b(intern|interns|internships?|trainees?|traineeships?|apprentices?|apprenticeships?|industrial attachments?|attach[eé]s?|young talent|graduate (programme|program|scheme|trainee)s?)\b|^\s*graduate\b/i;

export function isInternship(title: string) {
  return INTERNSHIP_PATTERN.test(title);
}

export type JobLevel = "intern" | "junior" | "mid" | "senior" | "manager" | "director";

export const JOB_LEVELS: { id: JobLevel; label: string }[] = [
  { id: "intern", label: "Internship" },
  { id: "junior", label: "Entry level" },
  { id: "mid", label: "Mid level" },
  { id: "senior", label: "Senior" },
  { id: "manager", label: "Manager" },
  { id: "director", label: "Director" },
];

const LEVEL_RULES: { id: JobLevel; pattern: RegExp }[] = [
  { id: "intern", pattern: INTERNSHIP_PATTERN },
  { id: "director", pattern: /\b(directors?|heads? of|chief|vp|vice president|country representative)\b/i },
  { id: "manager", pattern: /\b(managers?|lead|leads|supervisors?|coordinators?|team leader)\b/i },
  { id: "senior", pattern: /\b(senior|sr\.?|principal|staff|expert)\b/i },
  { id: "junior", pattern: /\b(junior|jr\.?|assistants?|associates?|entry[- ]level|officer ii|clerks?|volunteers?)\b/i },
];

/** A best guess from the title; titles without a cue count as mid level. */
export function jobLevel(title: string): JobLevel {
  return LEVEL_RULES.find((rule) => rule.pattern.test(title))?.id ?? "mid";
}

export function levelLabel(id: string) {
  return JOB_LEVELS.find((item) => item.id === id)?.label ?? "Mid level";
}

/** Whole days from today until the deadline, or null when there is none. */
export function daysLeft(iso: string | null, today = startOfToday()): number | null {
  const end = time(iso);
  if (Number.isNaN(end)) return null;
  return Math.floor((end - today) / 86_400_000);
}

export const POSTED_WINDOWS = [1, 3, 7, 14] as const;

export function postedWithin(job: { postedAt: string | null }, days: number, now = Date.now()) {
  const posted = time(job.postedAt);
  if (Number.isNaN(posted)) return false;
  const age = now - posted;
  return age >= -86_400_000 && age <= days * 86_400_000;
}
