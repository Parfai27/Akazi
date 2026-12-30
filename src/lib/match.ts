import { readPrefs, type AlertPrefs } from "@/lib/alert-prefs";
import { jobFunction, jobLevel, shelfOf, type JobLevel } from "@/lib/organize";
import { studiedBy, studyFit } from "@/lib/study-fields";

/**
 * Decides whether a role may be emailed to someone. Nothing is guessed: the job title must name their profession, or
 * the advert's own requirements must name what they studied. It must also be in a place and at a level they want.
 */

export type MatchJob = { title: string; place: string; workMode: string; requirements: string };
export type MatchPerson = { studies: string; cvText: string; prefs?: string | null };
export type Match = {
  /** Higher is better, for putting the best roles first. */
  score: number;
  /** The studies the advert asks for, when that is why it fits. Null when the title itself names the profession. */
  asksFor: string | null;
};

const LEVELS: Record<Exclude<AlertPrefs["experience"], "">, JobLevel[]> = {
  new: ["intern", "junior", "mid"],
  some: ["junior", "mid", "senior", "manager"],
  senior: ["mid", "senior", "manager", "director"],
};

/** Reads a person once, so checking them against every role stays quick. */
export function matcherFor(person: MatchPerson): (job: MatchJob) => Match | null {
  const prefs = readPrefs(person.prefs);
  const studied = studiedBy(person);
  const known = studied.fields.length > 0 || studied.words.length > 0;
  return (job) => {
    const remote = shelfOf(job) === "remote";
    if (!prefs.places.includes(remote ? "remote" : "rwanda")) return null;
    if (prefs.experience && !LEVELS[prefs.experience].includes(jobLevel(job.title))) return null;
    const near = remote ? 0 : 2;
    if (!known) {
      // Only people who picked kinds of work and gave no studies: their pick is the exact thing they asked for.
      return prefs.kinds.includes(jobFunction(job.title)) ? { score: 1 + near, asksFor: null } : null;
    }
    const fit = studyFit(job, studied);
    if (!fit) return null;
    return { score: 1 + near + (fit.by === "title" ? 4 : 0), asksFor: fit.by === "advert" ? fit.label : null };
  };
}
