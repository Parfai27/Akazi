import { sqlite } from "@/db";
import { forgetRecord, hookReady, readBucket, saveRecord } from "@/lib/record-log";
import { staleCache } from "@/lib/stale-cache";

/**
 * A lasting history of every opening, kept in the same record store as signups and mail. The live job
 * database is rebuilt on each deploy and drops roles once they close, so reports read closed roles from here.
 */

const BUCKET = "jobs";
/** A key in the store's "seen" list, written once the history has been saved for the first time. */
const STARTED_KEY = "jobs-history";
/** Stay well under the 50,000-character cell limit of a spreadsheet-backed store. */
const CHUNK_LIMIT = 40_000;

export type ArchivedJob = {
  sourceId: string;
  externalId: string;
  publicId: string;
  title: string;
  company: string;
  place: string;
  /** The employer's posting date, or the day Akazi first saw the role, as YYYY-MM-DD. */
  day: string;
  firstSeen: string;
  /** The day a successful crawl stopped finding the role, or "" while it is open. */
  closed: string;
};

type Tuple = [string, string, string, string, string, string, string, string, string];

function toTuple(job: ArchivedJob): Tuple {
  return [job.sourceId, job.externalId, job.publicId, job.title, job.company, job.place, job.day, job.firstSeen, job.closed];
}

function fromTuple(value: unknown): ArchivedJob | null {
  if (!Array.isArray(value) || value.length < 9 || !value.every((item) => typeof item === "string")) return null;
  const [sourceId, externalId, publicId, title, company, place, day, firstSeen, closed] = value as Tuple;
  if (!sourceId || !externalId || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  return { sourceId, externalId, publicId, title, company, place, day, firstSeen, closed };
}

const keyOf = (job: { sourceId: string; externalId: string }) => `${job.sourceId}\t${job.externalId}`;

async function readArchive(): Promise<{ jobs: Map<string, ArchivedJob>; payloads: Map<string, string> } | null> {
  const listed = await readBucket(BUCKET, 25_000);
  if (!listed.ok) return null;
  const jobs = new Map<string, ArchivedJob>();
  const payloads = new Map<string, string>();
  for (const row of listed.rows) {
    payloads.set(row.key, row.payload);
    try {
      const parsed = JSON.parse(row.payload) as unknown;
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed) {
        const job = fromTuple(item);
        if (job) jobs.set(keyOf(job), job);
      }
    } catch {
      // Skip a damaged chunk; the next sync rewrites it from the jobs it still knows.
    }
  }
  return { jobs, payloads };
}

const archiveCache = staleCache(
  async () => {
    const read = await readArchive();
    if (!read) throw new Error("job history unavailable");
    return read.jobs;
  },
  { freshMs: 10 * 60_000, keepMs: 6 * 60 * 60_000 },
);

/** Every archived opening, or an empty map when the record store is not set up or cannot be read. */
export async function loadJobArchive(): Promise<Map<string, ArchivedJob>> {
  if (!hookReady()) return new Map();
  try {
    return await archiveCache.get();
  } catch {
    return new Map();
  }
}

function day(iso: string | null | undefined) {
  const value = (iso ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

/**
 * Split the history into records, each small enough for one store cell: one per month for the last year,
 * where most changes happen, and one per year before that, so a sync writes few records.
 */
function chunk(jobs: ArchivedJob[], today: string) {
  const recent = `${Number(today.slice(0, 4)) - 1}${today.slice(4, 7)}`;
  const byMonth = new Map<string, ArchivedJob[]>();
  for (const job of jobs) {
    const month = job.day.slice(0, 7) >= recent ? job.day.slice(0, 7) : job.day.slice(0, 4);
    byMonth.set(month, [...(byMonth.get(month) ?? []), job]);
  }
  const records = new Map<string, string>();
  for (const [month, list] of byMonth) {
    list.sort((a, b) => keyOf(a).localeCompare(keyOf(b)));
    let part: Tuple[] = [];
    let size = 2;
    let index = 0;
    for (const job of list) {
      const tuple = toTuple(job);
      const length = JSON.stringify(tuple).length + 1;
      if (part.length > 0 && size + length > CHUNK_LIMIT) {
        records.set(`${month}#${index}`, JSON.stringify(part));
        part = [];
        size = 2;
        index += 1;
      }
      part.push(tuple);
      size += length;
    }
    if (part.length > 0) records.set(`${month}#${index}`, JSON.stringify(part));
  }
  return records;
}

/**
 * Record every current opening, and mark archived ones closed when a career page was read successfully
 * and no longer lists them. Returns a short note for the crawl log.
 */
export async function syncJobArchive(readSources: Set<string>): Promise<string | null> {
  if (!hookReady()) return null;
  let read = await readArchive();
  let firstSave = false;
  if (!read) {
    // The store answers with an error for a list it has never held. The signup list always exists, so when it
    // reads but the history does not, and no marker says a history was saved, this is the first save. A
    // marker, or a store that cannot be read at all, means a failed read that must not overwrite anything.
    const [signups, seen] = await Promise.all([readBucket("subscriber", 25_000), readBucket("seen", 25_000)]);
    const started = seen.ok && seen.rows.some((row) => row.key === STARTED_KEY);
    if (!signups.ok || started) {
      return "History: the record store could not be read, so nothing was changed.";
    }
    read = { jobs: new Map(), payloads: new Map() };
    firstSave = true;
  }

  const today = new Date().toISOString().slice(0, 10);
  const merged = new Map(read.jobs);
  const current = sqlite()
    .prepare(
      `SELECT source_id AS sourceId, external_id AS externalId, public_id AS publicId, title, company, place,
              posted_at AS postedAt, first_seen_at AS firstSeenAt
       FROM jobs WHERE is_active = 1`,
    )
    .all() as {
    sourceId: string;
    externalId: string;
    publicId: string;
    title: string;
    company: string;
    place: string;
    postedAt: string | null;
    firstSeenAt: string;
  }[];

  const live = new Set<string>();
  for (const job of current) {
    const key = keyOf(job);
    live.add(key);
    const before = merged.get(key);
    const firstSeen = before?.firstSeen && before.firstSeen < day(job.firstSeenAt) ? before.firstSeen : day(job.firstSeenAt);
    merged.set(key, {
      sourceId: job.sourceId,
      externalId: job.externalId,
      publicId: job.publicId,
      title: job.title.slice(0, 160),
      company: job.company.slice(0, 120),
      place: job.place,
      day: day(job.postedAt) || before?.day || firstSeen || today,
      firstSeen: firstSeen || today,
      closed: "",
    });
  }
  let closedNow = 0;
  for (const [key, job] of merged) {
    if (live.has(key) || job.closed || !readSources.has(job.sourceId)) continue;
    merged.set(key, { ...job, closed: today });
    closedNow += 1;
  }

  const records = chunk([...merged.values()], today);
  let written = 0;
  let failed = 0;
  for (const [key, payload] of records) {
    if (read.payloads.get(key) === payload) continue;
    if (await saveRecord(BUCKET, key, payload)) written += 1;
    else failed += 1;
  }
  for (const key of read.payloads.keys()) {
    if (!records.has(key)) await forgetRecord(BUCKET, key);
  }
  if (firstSave && written > 0) await saveRecord("seen", STARTED_KEY, today);
  archiveCache.clear();
  const parts = [
    `History: ${merged.size} roles kept${firstSave ? " (first save)" : ""}`,
    `${closedNow} closed this run`,
    `${written} records updated`,
  ];
  if (failed > 0) parts.push(`${failed} records could not be saved`);
  return parts.join(", ");
}
