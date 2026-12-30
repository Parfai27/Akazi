import { AsyncResource } from "node:async_hooks";
import { sqlite } from "@/db";
import { staleCache } from "@/lib/stale-cache";

export type KeptSubscriber = {
  name: string;
  email: string;
  studies: string;
  cvText: string;
  consentAt: string;
  createdAt: string;
  updatedAt: string;
  /** Jobs already emailed, as `sourceId` + tab + `externalId`. */
  sent?: string[];
  /** Set when the person unsubscribed; cleared when they sign up again. */
  unsubscribedAt?: string | null;
  unsubscribeReason?: string;
  /** What they asked their alerts to be, as JSON. Missing for people who signed up before it. */
  prefs?: string;
  /** When their last alert email went out. Kept in the sent file, not in the signup record. */
  lastAlertAt?: string | null;
};

export type KeptMail = {
  email: string;
  name?: string;
  sourceId: string;
  externalId: string;
  title: string;
  company: string;
  status: string;
  detail: string;
  createdAt: string;
};

type KeptBundle = {
  subscribers: KeptSubscriber[];
  mail: KeptMail[];
  reviewed: string[];
  /** False when the roles already emailed could not all be read, so nobody should be emailed from this copy. */
  sentComplete: boolean;
};

export function hookReady() {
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
  if (!response.ok || !reply.startsWith("ok")) return "";
  return reply;
}

function decodeLine(line: string) {
  try {
    const json = Buffer.from(line, "base64").toString("utf8");
    const row = JSON.parse(json) as { key?: unknown; payload?: unknown };
    if (!row || typeof row.key !== "string" || typeof row.payload !== "string") return null;
    return { key: row.key, payload: row.payload };
  } catch {
    return null;
  }
}

export type BucketRow = { key: string; payload: string };

export async function readBucket(bucket: string, timeoutMs = 20_000): Promise<{ ok: true; rows: BucketRow[] } | { ok: false }> {
  try {
    const reply = await postHook({ kind: "records", bucket }, timeoutMs);
    if (!reply.startsWith("ok")) return { ok: false };
    const rows: BucketRow[] = [];
    for (const line of reply.split("\n").slice(1)) {
      if (!line.trim()) continue;
      const decoded = decodeLine(line.trim());
      if (decoded) rows.push(decoded);
    }
    return { ok: true, rows };
  } catch {
    return { ok: false };
  }
}

export async function saveRecord(bucket: string, key: string, payload: string) {
  if (!hookReady()) return false;
  try {
    const reply = await postHook({ kind: "record", bucket, key, payload }, 20_000);
    return reply.startsWith("ok");
  } catch {
    return false;
  }
}

/** The old mail log stored one row per role and filled the only lasting store. */
/**
 * Files too large for a record (flyer images) go in the store's Drive folder, through the same calls as uploaded CVs.
 * The store names each file by `name`, so names must not look like an email address.
 */
export async function storeFile(name: string, filename: string, mime: string, bytes: Uint8Array) {
  if (!hookReady()) return false;
  try {
    const reply = await postHook(
      { kind: "cv", email: name, filename, mime, data: Buffer.from(bytes).toString("base64") },
      45_000,
    );
    return reply.includes("stored");
  } catch {
    return false;
  }
}

/** "missing" when the store answers that no such file exists; "failed" when it could not be asked or broke. */
export async function readStoredFile(
  name: string,
): Promise<{ state: "found"; bytes: Buffer } | { state: "missing" } | { state: "failed" }> {
  if (!hookReady()) return { state: "failed" };
  try {
    const response = await fetch(process.env.MAIL_HOOK_URL!, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret: process.env.MAIL_HOOK_SECRET, kind: "cv-read", email: name }),
      redirect: "follow",
      signal: AbortSignal.timeout(45_000),
    });
    const reply = await response.text();
    if (!response.ok) return { state: "failed" };
    if (reply.trim() === "no") return { state: "missing" };
    const lines = reply.split("\n");
    if (lines[0] !== "ok" || lines[1] !== "stored" || lines.length < 5) return { state: "failed" };
    return { state: "found", bytes: Buffer.from(lines.slice(4).join("\n"), "base64") };
  } catch {
    return { state: "failed" };
  }
}

export async function forgetStoredFile(name: string) {
  if (!hookReady()) return;
  try {
    await postHook({ kind: "cv-forget", email: name }, 12_000);
  } catch {
    // An orphaned file only takes space in the Drive folder.
  }
}

async function dropMailLog() {
  try {
    const reply = await postHook({ kind: "drop", bucket: "mail" }, 25_000);
    return reply.startsWith("ok");
  } catch {
    return false;
  }
}

export async function forgetRecord(bucket: string, key: string) {
  if (!hookReady()) return;
  try {
    await postHook({ kind: "forget", bucket, key }, 12_000);
  } catch {
    // A later save replaces the stored copy.
  }
}

function cleanText(value: string, limit: number) {
  return value.replace(/\u0000/g, "").slice(0, limit);
}

function subscriberPayload(row: KeptSubscriber) {
  const sent = (row.sent ?? []).filter((key) => key.includes("\t")).slice(0, 2000);
  const body = {
    name: cleanText(row.name || row.email, 80),
    email: row.email,
    studies: cleanText(row.studies || "", 4000),
    cvText: cleanText(row.cvText || "", 20000),
    consentAt: row.consentAt || row.createdAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt || row.createdAt,
    unsubscribedAt: row.unsubscribedAt || null,
    unsubscribeReason: row.unsubscribedAt ? cleanText(row.unsubscribeReason || "", 500) : "",
    prefs: cleanText(row.prefs || "", 1000),
    sent,
  };
  let payload = JSON.stringify(body);
  if (payload.length > 60_000) {
    body.sent = sent.slice(0, 400);
    payload = JSON.stringify(body);
  }
  if (payload.length > 60_000) {
    body.cvText = body.cvText.slice(0, 4000);
    body.studies = body.studies.slice(0, 1500);
    payload = JSON.stringify(body);
  }
  return payload;
}

function sameSignup(row: KeptSubscriber, saved: BucketRow) {
  if (saved.key.toLowerCase() !== row.email.toLowerCase()) return false;
  try {
    const parsed = JSON.parse(saved.payload) as { email?: string };
    return parsed.email?.toLowerCase() === row.email.toLowerCase();
  } catch {
    return false;
  }
}

/** Save the signup where it survives a restart. False when that copy was not stored. */
export async function rememberSubscriber(row: KeptSubscriber) {
  if (!row.email || !row.createdAt) return false;
  if (!hookReady()) return process.env.RENDER !== "true";
  // A signup from the form has no sent list; keep the one already stored rather than saving an empty one over it.
  const sent = row.sent ?? (await keptSentFor(row.email)) ?? undefined;
  const payload = subscriberPayload({ ...row, sent });
  let saved = await saveRecord("subscriber", row.email, payload);
  for (let attempt = 0; !saved && attempt < 4; attempt += 1) {
    if (!(await dropMailLog())) break;
    saved = await saveRecord("subscriber", row.email, payload);
  }
  invalidateStudyRecords();
  if (!saved) return false;
  const listed = await readBucket("subscriber");
  if (!listed.ok) return true;
  return listed.rows.some((item) => sameSignup(row, item));
}

export async function forgetSubscriber(email: string) {
  await forgetRecord("subscriber", email);
  await forgetCv(email);
  invalidateStudyRecords();
}

export type StoredCv = { name: string; type: string; bytes: Buffer };

function readLocalCv(email: string): StoredCv | null {
  const row = sqlite()
    .prepare("SELECT cv_name AS name, cv_type AS type, cv_file AS bytes FROM subscribers WHERE email = ?")
    .get(email) as { name: string; type: string; bytes: Buffer | null } | undefined;
  if (!row?.bytes || row.bytes.length === 0) return null;
  return { name: row.name || "cv", type: row.type || "application/octet-stream", bytes: row.bytes };
}

function writeLocalCv(email: string, file: StoredCv) {
  sqlite()
    .prepare("UPDATE subscribers SET cv_name = ?, cv_type = ?, cv_file = ? WHERE email = ?")
    .run(file.name, file.type, file.bytes, email);
}

/** Keep the uploaded CV where it survives a restart. The reply must name the stored file, not a mail send. */
export async function rememberCv(email: string, file: { name: string; type: string; bytes: Uint8Array }) {
  if (!email) return false;
  if (!hookReady()) return process.env.RENDER !== "true";
  try {
    const reply = await postHook(
      {
        kind: "cv",
        email,
        filename: file.name,
        mime: file.type,
        data: Buffer.from(file.bytes).toString("base64"),
      },
      45_000,
    );
    return reply.includes("stored");
  } catch {
    return false;
  }
}

async function forgetCv(email: string) {
  if (!hookReady() || !email) return;
  try {
    await postHook({ kind: "cv-forget", email }, 12_000);
  } catch {
    // The signup row is already removed. A later upload replaces the file.
  }
}

async function loadRemoteCv(email: string): Promise<StoredCv | null> {
  if (!hookReady()) return null;
  try {
    const reply = await postHook({ kind: "cv-read", email }, 45_000);
    const lines = reply.split("\n");
    if (lines[1] !== "stored" || lines.length < 5) return null;
    const bytes = Buffer.from(lines.slice(4).join("\n"), "base64");
    if (bytes.length === 0) return null;
    return { name: lines[2] || "cv", type: lines[3] || "application/octet-stream", bytes };
  } catch {
    return null;
  }
}

/** The original uploaded CV, from this server or the lasting copy. */
export async function signupCv(email: string): Promise<StoredCv | null> {
  const local = readLocalCv(email);
  if (local) return local;
  const remote = await loadRemoteCv(email);
  if (!remote) return null;
  writeLocalCv(email, remote);
  return remote;
}

export async function rememberMail(row: KeptMail) {
  const key = `${row.email}\t${row.sourceId}\t${row.externalId}`;
  await saveRecord(
    "mail",
    key,
    JSON.stringify({
      email: row.email,
      name: cleanText(row.name || "", 80),
      sourceId: row.sourceId,
      externalId: row.externalId,
      title: cleanText(row.title, 200),
      company: cleanText(row.company, 160),
      status: row.status,
      detail: cleanText(row.detail, 300),
      createdAt: row.createdAt,
    }),
  );
  invalidateStudyRecords();
}

export async function rememberReviewed(keys: string[]) {
  if (!hookReady() || keys.length === 0) return;
  try {
    const current = new Set((await loadBundle()).reviewed);
    for (const key of keys) current.add(key);
    await saveRecord("seen", "all", JSON.stringify([...current]));
  } catch {
    // The local review still applies for this run of the server.
  }
  invalidateStudyRecords();
}

const bundleCache = staleCache(fetchBundle, { freshMs: 60_000, keepMs: 30 * 60_000 });

function invalidateStudyRecords() {
  bundleCache.clear();
}

async function loadBundle(): Promise<KeptBundle> {
  const empty = { subscribers: [], mail: [], reviewed: [], sentComplete: true };
  if (!hookReady()) return empty;
  return bundleCache.get();
}

async function fetchBundle(): Promise<KeptBundle> {
  // The three lists are independent, so they are asked for at the same time.
  const [subscribers, mailListed, seenListed, sentFile] = await Promise.all([
    readBucket("subscriber"),
    readBucket("mail"),
    readBucket("seen"),
    readSentFile(),
  ]);
  if (!subscribers.ok && !mailListed.ok) throw new Error("record list failed");
  const mailRows = mailListed.ok ? mailListed.rows : [];
  const seenRows = seenListed.ok ? seenListed.rows : [];
  const people: KeptSubscriber[] = [];
  for (const row of subscribers.ok ? subscribers.rows : []) {
    try {
      const parsed = JSON.parse(row.payload) as KeptSubscriber;
      if (!parsed?.email || parsed.email.toLowerCase() !== row.key.toLowerCase()) continue;
      if (!Array.isArray(parsed.sent)) parsed.sent = [];
      people.push(parsed);
    } catch {
      // Skip a damaged row.
    }
  }
  const mail: KeptMail[] = [];
  for (const row of mailRows) {
    try {
      const parsed = JSON.parse(row.payload) as KeptMail;
      if (!parsed?.email || !parsed.sourceId || !parsed.externalId) continue;
      mail.push(parsed);
    } catch {
      // Skip a damaged row.
    }
  }
  let reviewed: string[] = [];
  const seen = seenRows.find((row) => row.key === "all");
  if (seen) {
    try {
      const parsed = JSON.parse(seen.payload) as unknown;
      if (Array.isArray(parsed)) reviewed = parsed.filter((item) => typeof item === "string");
    } catch {
      reviewed = [];
    }
  }
  // The sent file holds the full lists; older lists inside each signup record are merged in until every person has
  // been written to the file at least once.
  for (const person of people) {
    const filed = sentFile?.sent.get(person.email.toLowerCase()) ?? [];
    person.lastAlertAt = sentFile?.last.get(person.email.toLowerCase()) ?? null;
    if (filed.length > 0) person.sent = [...new Set([...(person.sent ?? []), ...filed])];
  }
  return { subscribers: people, mail, reviewed, sentComplete: subscribers.ok && sentFile !== null };
}

// ---- Roles already emailed ---------------------------------------------------------------------------------------
//
// One file in the store's Drive folder maps each email address to every role it was sent. These lists used to live
// inside each signup record, where they were cut to 2,000 roles, and to 400 once the record passed 60 KB; the cut
// roles were emailed again on the next build.

const SENT_FILE = "alert-sent";
const SENT_SAVE_ATTEMPTS = 3;

/** Marks a kept key that names an opening by employer and title instead of by source and id. */
export const ROLE_KEY = "=role\t";

function cleanSentKeys(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.indexOf("\t") > 0);
}

type SentFile = { sent: Map<string, string[]>; last: Map<string, string> };

/**
 * Every person's sent roles, and when their last alert went out, by lower-case email. Empty when no file exists yet;
 * null when it cannot be read.
 */
async function readSentFile(): Promise<SentFile | null> {
  const file = await readStoredFile(SENT_FILE);
  if (file.state === "failed") return null;
  const kept: SentFile = { sent: new Map(), last: new Map() };
  if (file.state === "missing") return kept;
  try {
    const parsed = JSON.parse(file.bytes.toString("utf8")) as { sent?: Record<string, unknown>; last?: Record<string, unknown> };
    for (const [email, keys] of Object.entries(parsed.sent ?? {})) kept.sent.set(email.toLowerCase(), cleanSentKeys(keys));
    for (const [email, at] of Object.entries(parsed.last ?? {})) {
      if (typeof at === "string" && !Number.isNaN(Date.parse(at))) kept.last.set(email.toLowerCase(), at);
    }
    return kept;
  } catch {
    // Saving over a damaged file would lose every list, so treat it as out of reach.
    return null;
  }
}

/** Reads the sent file, changes it and writes it back. False when that did not work after a few tries. */
async function changeSentFile(change: (file: SentFile) => void) {
  for (let attempt = 0; attempt < SENT_SAVE_ATTEMPTS; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 2_000 * attempt));
    const current = await readSentFile();
    if (!current) continue;
    change(current);
    const bytes = Buffer.from(
      JSON.stringify({ sent: Object.fromEntries(current.sent), last: Object.fromEntries(current.last) }),
      "utf8",
    );
    if (await storeFile(SENT_FILE, "alert-sent.json", "application/json", bytes)) {
      invalidateStudyRecords();
      return true;
    }
  }
  console.error(`Could not save the roles already emailed to one subscriber after ${SENT_SAVE_ATTEMPTS} tries`);
  return false;
}

/**
 * Adds roles to the list of what this person was sent, and the time as their last alert. Done before the email goes
 * out: if this cannot be saved nothing is sent, so a lost record never leads to the same role twice. The file is read
 * again right before each write and merged, so another server's additions are kept.
 */
export async function rememberSent(email: string, keys: string[], at?: string) {
  if (!hookReady() || !email) return false;
  const additions = cleanSentKeys(keys);
  if (additions.length === 0) return true;
  const person = email.toLowerCase();
  return changeSentFile((file) => {
    file.sent.set(person, [...new Set([...(file.sent.get(person) ?? []), ...additions])]);
    if (at) file.last.set(person, at);
  });
}

/** Takes roles back off the list when the mail service refused the email, so they can go in a later one. */
export async function forgetSent(email: string, keys: string[], lastAlertAt: string | null) {
  if (!hookReady() || !email) return false;
  const person = email.toLowerCase();
  const gone = new Set(keys);
  return changeSentFile((file) => {
    file.sent.set(person, (file.sent.get(person) ?? []).filter((key) => !gone.has(key)));
    if (lastAlertAt) file.last.set(person, lastAlertAt);
    else file.last.delete(person);
  });
}

function applyBundle(bundle: KeptBundle) {
  const db = sqlite();
  const upsertPerson = db.prepare(
    `INSERT INTO subscribers (name, email, studies, cv_text, consent_at, created_at, updated_at, unsubscribed_at, unsubscribe_reason, prefs)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       name = excluded.name,
       studies = excluded.studies,
       cv_text = excluded.cv_text,
       consent_at = excluded.consent_at,
       updated_at = excluded.updated_at,
       unsubscribed_at = excluded.unsubscribed_at,
       unsubscribe_reason = excluded.unsubscribe_reason,
       prefs = excluded.prefs
     WHERE excluded.updated_at >= subscribers.updated_at`,
  );
  const markAlerted = db.prepare(
    "UPDATE subscribers SET last_alert_at = ? WHERE email = ? AND COALESCE(last_alert_at, '') < ?",
  );
  const findPerson = db.prepare("SELECT id FROM subscribers WHERE email = ?");
  const findJob = db.prepare("SELECT id FROM jobs WHERE source_id = ? AND external_id = ?");
  const upsertMail = db.prepare(
    `INSERT INTO notifications (subscriber_id, job_id, status, detail, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(subscriber_id, job_id) DO UPDATE SET
       status = excluded.status,
       detail = excluded.detail`,
  );
  const addRole = db.prepare("INSERT OR IGNORE INTO sent_roles (email, role_key) VALUES (?, ?)");
  const markSeen = db.prepare("UPDATE jobs SET is_new = 0 WHERE source_id = ? AND external_id = ?");

  const write = db.transaction(() => {
    for (const person of bundle.subscribers) {
      if (!person.email || !person.createdAt) continue;
      upsertPerson.run(
        cleanText(person.name || "", 80),
        person.email,
        cleanText(person.studies || "", 4000),
        cleanText(person.cvText || "", 20000),
        person.consentAt || person.createdAt,
        person.createdAt,
        person.updatedAt || person.createdAt,
        person.unsubscribedAt || null,
        person.unsubscribedAt ? cleanText(person.unsubscribeReason || "", 500) : "",
        cleanText(person.prefs || "", 1000),
      );
      if (person.lastAlertAt) markAlerted.run(person.lastAlertAt, person.email, person.lastAlertAt);
      const stored = findPerson.get(person.email) as { id: number } | undefined;
      for (const key of person.sent ?? []) {
        const splitAt = key.indexOf("\t");
        if (!stored || splitAt <= 0) continue;
        if (key.startsWith(ROLE_KEY)) {
          addRole.run(person.email.toLowerCase(), key.slice(ROLE_KEY.length));
          continue;
        }
        const job = findJob.get(key.slice(0, splitAt), key.slice(splitAt + 1)) as { id: number } | undefined;
        if (!job) continue;
        upsertMail.run(stored.id, job.id, "sent", null, person.updatedAt || person.createdAt);
      }
    }
    for (const item of bundle.mail) {
      const person = findPerson.get(item.email) as { id: number } | undefined;
      const job = findJob.get(item.sourceId, item.externalId) as { id: number } | undefined;
      if (!person || !job) continue;
      if (item.status !== "sent" && item.status !== "queued" && item.status !== "failed") continue;
      upsertMail.run(person.id, job.id, item.status, item.detail || null, item.createdAt);
    }
    for (const key of bundle.reviewed) {
      const splitAt = key.indexOf("\t");
      if (splitAt <= 0) continue;
      markSeen.run(key.slice(0, splitAt), key.slice(splitAt + 1));
    }
  });
  write();
}

function withMailSignups(bundle: KeptBundle): KeptBundle {
  const people = [...bundle.subscribers];
  const seen = new Set(people.map((person) => person.email.toLowerCase()));
  const earliest = new Map<string, KeptMail>();
  for (const item of bundle.mail) {
    const email = item.email.toLowerCase();
    const current = earliest.get(email);
    if (!current || (item.createdAt && item.createdAt < current.createdAt)) earliest.set(email, item);
  }
  for (const item of earliest.values()) {
    if (seen.has(item.email.toLowerCase()) || !item.createdAt) continue;
    people.push({
      name: item.name || item.email,
      email: item.email,
      studies: "",
      cvText: "",
      consentAt: item.createdAt,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    });
  }
  return { ...bundle, subscribers: people };
}

/** Put saved signups, mail history, and reviewed openings back into the local database. */
let appliedBundle: KeptBundle | null = null;
let appliedJobs = "";
let lastRestoreComplete = false;

/**
 * Whether the last restore brought back the full record of roles already emailed. When it did not, emailing new
 * matches would repeat roles people were already sent.
 */
export function sentHistoryRestored() {
  return !hookReady() || lastRestoreComplete;
}

/** Changes whenever roles are added to or removed from the local database. */
function jobsSignature() {
  const row = sqlite().prepare("SELECT COUNT(*) AS total, COALESCE(MAX(id), 0) AS last FROM jobs").get() as {
    total: number;
    last: number;
  };
  return `${row.total}:${row.last}`;
}

export async function restoreStudyRecords(): Promise<Set<string>> {
  if (!hookReady()) return new Set();
  lastRestoreComplete = false;
  try {
    const bundle = await loadBundle();
    lastRestoreComplete = bundle.sentComplete;
    // Skip only when the same kept copy was already applied to the same set of roles. After a deploy the
    // roles arrive after the first restore, and sent alerts can only be matched to them on a later one;
    // skipping that made every matching role look unsent, so alerts went out again.
    const jobsNow = jobsSignature();
    if (bundle === appliedBundle && jobsNow === appliedJobs) return new Set(bundle.reviewed);
    appliedBundle = bundle;
    appliedJobs = jobsNow;
    const merged = withMailSignups(bundle);
    applyBundle(merged);
    const saved = new Set(bundle.subscribers.map((person) => person.email.toLowerCase()));
    for (const person of merged.subscribers) {
      if (!saved.has(person.email.toLowerCase())) await rememberSubscriber(person);
    }
    return new Set(bundle.reviewed);
  } catch {
    return new Set();
  }
}

// ---- Who viewed each role ----------------------------------------------------------------------------------------
//
// Viewers are one file in the store's Drive folder. They used to be one record per role in the store's "views" list,
// which filled its small record space until signups could not be saved; any such records still there are folded into
// the file and then deleted, in the background, to give that space back.

const VIEWS_FILE = "job-views";
const VIEWS_FLUSH_MS = 60_000;

type ViewState = {
  map: Map<string, string[]> | null;
  loading: Promise<Map<string, string[]> | null> | null;
  dirty: boolean;
  timer: NodeJS.Timeout | null;
  clearing: boolean;
};
const viewState: ViewState = ((globalThis as { __akaziViews?: ViewState }).__akaziViews ??= {
  map: null,
  loading: null,
  dirty: false,
  timer: null,
  clearing: false,
});
const viewContext = new AsyncResource("job-views");

function cleanViewers(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && /^[a-f0-9]{32}$/.test(item));
}

async function writeViews(map: Map<string, string[]>) {
  const bytes = Buffer.from(JSON.stringify({ views: Object.fromEntries(map) }), "utf8");
  return storeFile(VIEWS_FILE, "job-views.json", "application/json", bytes);
}

/** Deletes the old per-role records one by one, after their viewers are safely in the file. */
function clearOldViewRecords(keys: string[]) {
  if (viewState.clearing || keys.length === 0) return;
  viewState.clearing = true;
  viewContext.runInAsyncScope(() => {
    void (async () => {
      for (const key of keys) await forgetRecord("views", key);
    })().finally(() => {
      viewState.clearing = false;
    });
  });
}

async function readViews(): Promise<Map<string, string[]> | null> {
  const file = await readStoredFile(VIEWS_FILE);
  if (file.state === "failed") return null;
  const map = new Map<string, string[]>();
  if (file.state === "found") {
    try {
      const views = (JSON.parse(file.bytes.toString("utf8")) as { views?: Record<string, unknown> }).views ?? {};
      for (const [key, people] of Object.entries(views)) map.set(key, cleanViewers(people));
    } catch {
      // Saving over a damaged file would lose every count, so treat it as out of reach.
      return null;
    }
  }
  const old = await readBucket("views");
  if (old.ok && old.rows.length > 0) {
    for (const row of old.rows) {
      try {
        const people = new Set([...(map.get(row.key) ?? []), ...cleanViewers(JSON.parse(row.payload))]);
        map.set(row.key, [...people].slice(0, 5000));
      } catch {
        // Skip a damaged row.
      }
    }
    if (await writeViews(map)) clearOldViewRecords(old.rows.map((row) => row.key));
  }
  return map;
}

async function loadViewers(): Promise<Map<string, string[]>> {
  if (!hookReady()) return new Map();
  if (viewState.map) return viewState.map;
  viewState.loading ??= readViews().finally(() => {
    viewState.loading = null;
  });
  const map = await viewState.loading;
  if (!map) throw new Error("viewers unavailable");
  viewState.map ??= map;
  return viewState.map;
}

async function flushViews() {
  viewState.timer = null;
  if (!viewState.dirty || !viewState.map) return;
  viewState.dirty = false;
  if (!(await writeViews(viewState.map))) {
    viewState.dirty = true;
    scheduleViewFlush();
  }
}

function scheduleViewFlush() {
  if (viewState.timer) return;
  viewContext.runInAsyncScope(() => {
    viewState.timer = setTimeout(() => void flushViews().catch(() => {}), VIEWS_FLUSH_MS);
    viewState.timer.unref?.();
  });
}

/** Viewer counts for every role at once, keyed by viewKey. Null when the kept log is unavailable. */
export async function viewerCounts(): Promise<Map<string, number> | null> {
  if (!hookReady()) return null;
  try {
    const map = await loadViewers();
    return new Map([...map].map(([key, people]) => [key, people.length]));
  } catch {
    return null;
  }
}

export function viewKey(sourceId: string, externalId: string) {
  return `${sourceId}\t${externalId}`;
}

/** Remember one person on a role so the eye count survives a rebuild. */
export async function rememberJobViewer(sourceId: string, externalId: string, visitor: string) {
  if (!hookReady() || !/^[a-f0-9]{32}$/.test(visitor)) return;
  if (!sourceId || !externalId || sourceId.includes("\t") || externalId.includes("\t")) return;
  try {
    const key = viewKey(sourceId, externalId);
    const map = await loadViewers();
    const people = new Set(map.get(key) ?? []);
    if (people.has(visitor) || people.size >= 5000) return;
    people.add(visitor);
    const next = [...people];
    map.set(key, next);
    viewState.dirty = true;
    scheduleViewFlush();
  } catch {
    // The local visit still counts until the file can be read.
  }
}

/** People who opened this role. Null when the kept log is not configured. */
export async function jobViewerCount(sourceId: string, externalId: string): Promise<number | null> {
  if (!hookReady()) return null;
  try {
    const map = await loadViewers();
    return (map.get(viewKey(sourceId, externalId)) ?? []).length;
  } catch {
    return null;
  }
}

/** Distinct people for one role, using whichever log currently holds more of them. */
export async function countRoleViewers(publicId: string, job?: { sourceId: string; externalId: string } | null) {
  const local = sqlite()
    .prepare("SELECT COUNT(DISTINCT visitor) AS total FROM visits WHERE path = ?")
    .get(`/jobs/${publicId}`) as { total: number } | undefined;
  const kept = job ? await jobViewerCount(job.sourceId, job.externalId) : null;
  return Math.max(kept ?? 0, Number(local?.total ?? 0));
}

/** Jobs already emailed to this person, from the kept copy that survives deploys. Null when it cannot be read. */
export async function keptSentFor(email: string): Promise<string[] | null> {
  if (!hookReady()) return null;
  try {
    const person = (await loadBundle()).subscribers.find((row) => row.email.toLowerCase() === email.toLowerCase());
    return person?.sent ?? [];
  } catch {
    return null;
  }
}

export async function loadKeptMail(): Promise<KeptMail[] | null> {
  if (!hookReady()) return null;
  try {
    return (await loadBundle()).mail;
  } catch {
    return null;
  }
}
