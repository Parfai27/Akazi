import { staleCache } from "@/lib/stale-cache";

type VisitRow = {
  day: string;
  visitor: string;
  path: string;
  jobFunction: string | null;
};

function hookReady() {
  return Boolean(process.env.MAIL_HOOK_URL && process.env.MAIL_HOOK_SECRET);
}

async function postHook(body: Record<string, string>, timeoutMs: number) {
  const response = await fetch(process.env.MAIL_HOOK_URL!, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret: process.env.MAIL_HOOK_SECRET, ...body }),
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const reply = await response.text();
  if (!response.ok || !reply.includes("ok")) return "";
  return reply;
}

/** Keep one page view where a restart cannot wipe it. Failures stay in the local database. */
export async function rememberVisit(row: VisitRow) {
  if (!hookReady()) return;
  try {
    await postHook(
      {
        kind: "visit",
        day: row.day,
        visitor: row.visitor,
        path: row.path,
        jobFunction: row.jobFunction ?? "",
      },
      5_000,
    );
  } catch {
    // The local row still counts until a later visit is saved.
  }
}

const visitCache = staleCache(fetchRememberedVisits, { freshMs: 60_000, keepMs: 6 * 60 * 60_000 });

/** The last list that arrived, so a slow or failed read shows the older counts instead of none. */
let lastGood: VisitRow[] = [];

/** Kept visits, answered from a recent copy while a newer one loads in the background. */
export async function loadRememberedVisits(): Promise<VisitRow[]> {
  if (!hookReady()) return [];
  try {
    lastGood = await visitCache.get();
  } catch (error) {
    console.warn(`[visits] could not read the kept visits: ${error instanceof Error ? error.message : error}`);
  }
  return lastGood;
}

/**
 * Reads every kept visit. The list grows each day and the record store can be slow to answer while it saves new
 * visits, so it is given time and one second try. A failed read throws, so the cache keeps its older copy rather
 * than an empty list that would show the console's counts as zero.
 */
async function fetchRememberedVisits(): Promise<VisitRow[]> {
  let problem = "";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(process.env.MAIL_HOOK_URL!, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret: process.env.MAIL_HOOK_SECRET, kind: "visits" }),
        redirect: "follow",
        signal: AbortSignal.timeout(30_000),
      });
      const reply = await response.text();
      if (!response.ok) {
        problem = `status ${response.status}`;
        continue;
      }
      const rows = parseVisits(reply);
      if (rows.length > 0 || /^\s*(ok)?\s*$/i.test(reply)) return rows;
      problem = `unexpected reply: ${reply.slice(0, 120)}`;
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(problem || "no reply");
}

function parseVisits(reply: string): VisitRow[] {
  const rows: VisitRow[] = [];
  for (const line of reply.split("\n")) {
    const [day, visitor, path, role = ""] = line.trim().split("|");
    if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    if (!visitor || !/^[a-f0-9]{32}$/.test(visitor)) continue;
    if (/^(.)\1{31}$/.test(visitor)) continue;
    if (!path || !path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) continue;
    rows.push({ day, visitor, path, jobFunction: /^[a-z]{1,20}$/.test(role) ? role : null });
  }
  return rows;
}

export function mergeVisits(local: VisitRow[], remembered: VisitRow[]) {
  const merged = new Map<string, VisitRow>();
  for (const row of [...remembered, ...local]) {
    const key = `${row.day}|${row.visitor}|${row.path}`;
    const previous = merged.get(key);
    if (!previous) merged.set(key, row);
    else if (!previous.jobFunction && row.jobFunction) merged.set(key, { ...previous, jobFunction: row.jobFunction });
  }
  return [...merged.values()];
}
