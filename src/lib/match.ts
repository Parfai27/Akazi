import { readPrefs, wantedKinds, type AlertPrefs } from "@/lib/alert-prefs";
import { jobFunction, jobLevel, postedRecently, shelfOf, type JobLevel } from "@/lib/organize";

/**
 * Decides whether a role is worth emailing someone about. A wrong role costs more than a missed one: people leave
 * when alerts do not fit what they studied. So a role must be the right kind of work, in a place and at a level they
 * want, and must not name a different profession, such as a mechanical post for someone who studied civil engineering.
 */

export type MatchJob = { title: string; place: string; workMode: string; postedAt: string | null };
export type MatchPerson = { studies: string; cvText: string; prefs?: string | null };

/** Professions that share a kind of work but not a qualification. */
const PROFESSIONS: { study: RegExp; title: RegExp }[] = [
  // Engineering
  {
    study: /\b(civil|structural|construction|architecture|survey\w*|quantity|building|water|road)\b/i,
    title: /\b(civil|structur\w*|construction|architect\w*|survey\w*|quantity|building|roads?|bridges?|site engineer|water|sanitation|irrigation|hydr\w*)\b/i,
  },
  {
    study: /\b(mechanic\w*|mechatronic\w*|automotive|manufactur\w*|weld\w*)\b/i,
    title: /\b(mechanic\w*|mechatronic\w*|automotive|vehicles?|ev|diagnostics?|hvac|aircraft|aviation|maintenance|weld\w*|manufactur\w*|machin\w*|elevator|plumb\w*)\b/i,
  },
  {
    study: /\b(electric\w*|electronic\w*|mechatronic\w*|energy|renewable|power|telecom\w*)\b/i,
    title: /\b(electric\w*|electronic\w*|ev|batter(y|ies)|maintenance|power|energy|solar|scada|automation|instrument\w*|telecom\w*|hardware)\b/i,
  },
  { study: /\b(mining|metallurg\w*|geolog\w*|minerals?)\b/i, title: /\b(mining|mines?|metallurg\w*|geolog\w*|minerals?|materials)\b/i },
  // Health
  { study: /\b(nurs\w*|midwi\w*)\b/i, title: /\b(nurs\w*|midwi\w*)\b/i },
  {
    study: /\b(medicine|medical doctor|surgery|mbbs|mbchb|physician)\b/i,
    title: /\b(doctors?|physicians?|medical officer|surge\w*|\w*(onco|radio|patho|dermato|endocrino|nephro|rheumato|ophthalmo|gyneco|cardio|neuro|uro|hemato|anesthesio)log\w*|intensivist|hospitalist)\b/i,
  },
  { study: /\bpharma\w*/i, title: /\bpharma\w*/i },
  { study: /\b(laborator\w*|biomedical|lab)\b/i, title: /\b(laborator\w*|biomedical|lab|phlebotom\w*)\b/i },
  { study: /\bdent\w*/i, title: /\bdent\w*/i },
  { study: /\bphysiotherap\w*/i, title: /\b(physiotherap\w*|physical therap\w*)\b/i },
  {
    study: /\b(veterinar\w*|animal)\b/i,
    title: /\b(veterinar\w*|animal|poultry|livestock|planetary)\b/i,
  },
  { study: /\b(public health|epidemiolog\w*|global health|community health)\b/i, title: /\b(public health|epidemiolog\w*|global health|community health)\b/i },
];

const LEVELS: Record<Exclude<AlertPrefs["experience"], "">, JobLevel[]> = {
  new: ["intern", "junior", "mid"],
  some: ["junior", "mid", "senior", "manager"],
  senior: ["mid", "senior", "manager", "director"],
};

/** Words found in many courses, which say little about the profession. */
const COMMON = new Set([
  "and", "bachelor", "business", "degree", "development", "diploma", "engineering", "general", "honours", "information",
  "international", "management", "master", "public", "science", "sciences", "social", "studies", "technology", "university", "with",
]);

function words(text: string) {
  return (text.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((word) => word.replace(/s$/, ""));
}

function professionsOf(studies: string) {
  return PROFESSIONS.filter((item) => item.study.test(studies));
}

function otherProfession(title: string, studies: string, remote: boolean) {
  const mine = professionsOf(studies);
  if (mine.length === 0) return false;
  if (mine.some((item) => item.title.test(title))) return false;
  if (PROFESSIONS.some((item) => item.title.test(title))) return true;
  // "Engineer" alone on a remote role is nearly always software work.
  return remote && jobFunction(title) === "engineering";
}

/** 0 when the role does not fit. Otherwise higher is better, for putting the best roles first. */
export function matchScore(job: MatchJob, person: MatchPerson): number {
  const prefs = readPrefs(person.prefs);
  const remote = shelfOf(job) === "remote";
  if (!prefs.places.includes(remote ? "remote" : "rwanda")) return 0;
  if (prefs.experience && !LEVELS[prefs.experience].includes(jobLevel(job.title))) return 0;

  const titleWords = new Set(words(job.title));
  const named = words(person.studies).filter((word) => !COMMON.has(word) && titleWords.has(word)).length;
  const kinds = wantedKinds(prefs, person.studies, person.cvText);
  if (kinds.length > 0) {
    if (!kinds.includes(jobFunction(job.title))) return 0;
    if (otherProfession(job.title, person.studies, remote)) return 0;
  } else if (named === 0) {
    // Studies no rule recognises, such as theology, match only roles that name them.
    return 0;
  }
  // A role in the person's own profession goes above one that is only the right kind of work.
  const own = professionsOf(person.studies).some((item) => item.title.test(job.title));
  return 1 + (own ? 4 : 0) + Math.min(named, 2) * 3 + (remote ? 0 : 4) + (postedRecently(job) ? 1 : 0);
}
