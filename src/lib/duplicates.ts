/**
 * The same opening often reaches Akazi through more than one source: an employer's or recruiter's own board,
 * and again through LinkedIn or kigalistore. The board shows one card per opening and keeps the most direct
 * copy. Matching is deliberately strict: two postings are one opening only when they come from different
 * sources, their titles are the same once case, punctuation and plurals are set aside, and their employers are
 * the same once legal suffixes and a bracketed short name are taken into account.
 *
 * Every copy keeps its own page; only the lists and their counts leave the others out.
 */

export type DuplicateCandidate = {
  publicId: string;
  sourceId: string;
  title: string;
  company: string;
  deadlineAt: string | null;
  postedAt: string | null;
  firstSeenAt: string;
};

/**
 * Sources that repeat other boards' adverts. Lower is more direct; any source not named here is an employer's
 * or a recruiter's own board, which is preferred.
 */
const AGGREGATOR_RANK: Record<string, number> = {
  kigalistore: 1,
  linkedin: 2,
};

export function sourceRank(sourceId: string) {
  return AGGREGATOR_RANK[sourceId] ?? 0;
}

/** Words that say what kind of company it is, not which one. */
const COMPANY_NOISE = new Set([
  "ltd",
  "limited",
  "plc",
  "inc",
  "incorporated",
  "llc",
  "co",
  "company",
  "corp",
  "group",
  "sarl",
  "sa",
  "rwanda",
  "the",
]);

/** Small words left out of a name's initials, as in "Rwanda Social Security Board" giving "rssb". */
const INITIALS_SKIP = new Set(["and", "of", "the", "for", "in", "de", "du", "des", "la", "le", "et"]);

function fold(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ");
}

function words(value: string) {
  return value.split(/[^a-z0-9]+/).filter(Boolean);
}

/** "managers" to "manager", "vacancies" to "vacancy"; "business", "status" and short words stay. */
function singular(word: string) {
  if (word.length <= 3 || /(ss|us|is)$/.test(word)) return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (/(ches|shes|xes|sses)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

/** A title reduced to its words: "Branch Managers." and "Branch manager" give the same key. */
export function titleKey(title: string) {
  return words(fold(withoutInitials(title))).map(singular).join(" ");
}

/** "Head of Non Revenue Water (NRW)" says the same thing twice, so the bracket is dropped. "Officer (IT)" keeps its own. */
function withoutInitials(title: string) {
  return title.replace(/\s*\(([A-Za-z]{2,8})\)/g, (bracket, short: string, at: number) => {
    const before = words(fold(title.slice(0, at)));
    const initials = before.slice(-short.length).map((word) => word[0]).join("");
    return initials === short.toLowerCase() ? "" : bracket;
  });
}

/**
 * The names an employer goes by: its full name without legal suffixes, any name in brackets, and the initials
 * of a name of three or more words. "Water and Sanitation Corporations Group Ltd (Wasac)" gives
 * "water and sanitation corporation" and "wasac".
 */
export function employerKeys(company: string): Set<string> {
  const keys = new Set<string>();
  const folded = fold(company);
  const bracketed = [...folded.matchAll(/\(([^)]*)\)/g)].map((match) => match[1]);
  const outside = folded.replace(/\([^)]*\)/g, " ");
  for (const name of [outside, ...bracketed]) {
    const all = words(name).map(singular);
    const kept = all.filter((word) => !COMPANY_NOISE.has(word));
    const full = (kept.length > 0 ? kept : all).join(" ");
    if (full) keys.add(full);
    const initials = all
      .filter((word) => !INITIALS_SKIP.has(word) && !/^(ltd|limited|plc|inc|llc)$/.test(word))
      .map((word) => word[0])
      .join("");
    if (initials.length >= 3 && all.length >= 3) keys.add(initials);
  }
  return keys;
}

type Reading = { employers: Set<string>; title: string };

/** Agencies post for a client as "WASAC - Executive Advisor to the CEO", so the prefix can be the employer. */
const CLIENT_PREFIX = /^\s*([^-–—:|]{2,60}?)\s+[-–—:|]\s+(.{3,})$/;

/** The ways a posting can be read: as written, and with a leading "Client - " taken as the employer. */
export function readings(job: { title: string; company: string }): Reading[] {
  const list: Reading[] = [{ employers: employerKeys(job.company), title: titleKey(job.title) }];
  const prefixed = CLIENT_PREFIX.exec(job.title);
  if (prefixed) {
    const [, client, rest] = prefixed;
    const title = titleKey(rest);
    if (title) list.push({ employers: employerKeys(client), title });
  }
  return list.filter((reading) => reading.title && reading.employers.size > 0);
}

function shareAny(a: Set<string>, b: Set<string>) {
  for (const key of a) if (b.has(key)) return true;
  return false;
}

/** Whether two postings are the same opening. Postings from one source are never merged. */
export function sameOpening(a: DuplicateCandidate, b: DuplicateCandidate) {
  if (a.sourceId === b.sourceId) return false;
  for (const left of readings(a)) {
    for (const right of readings(b)) {
      if (left.title === right.title && shareAny(left.employers, right.employers)) return true;
    }
  }
  return false;
}

/** The copy to show: the most direct source, then the one that names a deadline, then the earliest seen. */
function preferred(a: DuplicateCandidate, b: DuplicateCandidate) {
  return (
    sourceRank(a.sourceId) - sourceRank(b.sourceId) ||
    Number(Boolean(b.deadlineAt)) - Number(Boolean(a.deadlineAt)) ||
    Number(Boolean(b.postedAt)) - Number(Boolean(a.postedAt)) ||
    a.firstSeenAt.localeCompare(b.firstSeenAt) ||
    a.publicId.localeCompare(b.publicId)
  );
}

/**
 * Groups postings of the same opening. Returns, for every posting that repeats another, the publicId of the
 * copy shown in its place. Postings missing from the map are shown as they are.
 */
export function duplicateOf<T extends DuplicateCandidate>(postings: T[]): Map<string, string> {
  const ordered = [...postings].sort(preferred);
  const byTitle = new Map<string, { primary: T; members: T[] }[]>();
  const hidden = new Map<string, string>();

  for (const posting of ordered) {
    const titles = new Set(readings(posting).map((reading) => reading.title));
    let joined: { primary: T; members: T[] } | undefined;
    for (const title of titles) {
      joined = byTitle
        .get(title)
        ?.find(
          (group) =>
            !group.members.some((member) => member.sourceId === posting.sourceId) &&
            group.members.some((member) => sameOpening(member, posting)),
        );
      if (joined) break;
    }
    if (joined) {
      joined.members.push(posting);
      hidden.set(posting.publicId, joined.primary.publicId);
    } else {
      joined = { primary: posting, members: [posting] };
    }
    for (const title of titles) {
      const groups = byTitle.get(title) ?? [];
      if (!groups.includes(joined)) groups.push(joined);
      byTitle.set(title, groups);
    }
  }
  return hidden;
}

/** The postings to list, one per opening, in their original order. */
export function distinctOpenings<T extends DuplicateCandidate>(postings: T[]): T[] {
  const hidden = duplicateOf(postings);
  return postings.filter((posting) => !hidden.has(posting.publicId));
}

/**
 * Names one opening whatever source or id it comes with, so it can be recognised after it closes and is posted again.
 * An employer known by several names gives several keys; any shared key means the same opening.
 */
export function roleKeys(job: { title: string; company: string }): string[] {
  return readings(job).flatMap((reading) => [...reading.employers].map((employer) => `${employer}|${reading.title}`));
}
