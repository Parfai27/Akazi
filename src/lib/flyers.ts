import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { AsyncResource } from "node:async_hooks";
import { forgetStoredFile, hookReady, readStoredFile, storeFile } from "@/lib/record-log";

/**
 * Advertisers' flyers: an image, a link, a format and the days it runs. The lasting record store keeps them across
 * deploys (the server's own disk is wiped on each one); this server keeps a copy of each image so a flyer is read from
 * the store once, not on every page view.
 *
 * The store only accepts a few list names and keeps records in a small space that fills up, so flyers live in its
 * Drive folder instead, saved the way uploaded CVs are: one file per image, one for the list and one for the counts.
 */

export type FlyerFormat = "portrait" | "banner";

export const FLYER_FORMATS: Record<
  FlyerFormat,
  { label: string; size: string; maxWidth: number; maxHeight: number; minRatio: number; maxRatio: number; hint: string }
> = {
  portrait: {
    label: "Portrait flyer",
    size: "1080 × 1350",
    maxWidth: 1080,
    maxHeight: 1350,
    minRatio: 0.6,
    maxRatio: 1.05,
    hint: "The Instagram post size. Shows beside job adverts, on the Internships page, and on phones.",
  },
  banner: {
    label: "Wide banner",
    size: "1200 × 300",
    maxWidth: 1600,
    maxHeight: 500,
    minRatio: 2.5,
    maxRatio: 8,
    hint: "Shows inside the job list on the board on tablets and computers.",
  },
};

export type Flyer = {
  id: string;
  advertiser: string;
  href: string;
  alt: string;
  format: FlyerFormat;
  /** First and last day it shows, as YYYY-MM-DD in Kigali. An empty end means it runs until removed. */
  start: string;
  end: string;
  paused: boolean;
  width: number;
  height: number;
  chunks: number;
  createdAt: string;
};

export type FlyerStatus = "live" | "scheduled" | "ended" | "paused";

/** The list of flyers and their counts are two small files beside the images. */
const INDEX_FILE = "flyer-index";
const STATS_FILE = "flyer-stats";
/** Daily counts older than this are folded into one "earlier" total so each flyer's row stays small. */
const KEEP_DAYS = 60;
const EARLIER = "0000-00-00";
const LOCAL_DIR = path.join(process.cwd(), "data", "flyers");
const LOCAL_INDEX = path.join(LOCAL_DIR, "index.json");
const LOCAL_STATS = path.join(LOCAL_DIR, "stats.json");

const imageFile = (id: string) => `flyer-image-${id}`;
const imagePath = (id: string) => path.join(LOCAL_DIR, `${id}.webp`);

export function kigaliDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kigali",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function flyerStatus(flyer: Flyer, today = kigaliDay()): FlyerStatus {
  if (flyer.paused) return "paused";
  if (flyer.start && today < flyer.start) return "scheduled";
  if (flyer.end && today > flyer.end) return "ended";
  return "live";
}

function parseFlyer(payload: string): Flyer | null {
  try {
    const row = JSON.parse(payload) as Partial<Flyer>;
    if (!row || typeof row.id !== "string" || !/^[a-z0-9]{8,24}$/.test(row.id)) return null;
    if (row.format !== "portrait" && row.format !== "banner") return null;
    if (typeof row.href !== "string" || !/^https?:\/\//.test(row.href)) return null;
    return {
      id: row.id,
      advertiser: String(row.advertiser ?? ""),
      href: row.href,
      alt: String(row.alt ?? ""),
      format: row.format,
      start: String(row.start ?? ""),
      end: String(row.end ?? ""),
      paused: Boolean(row.paused),
      width: Number(row.width) || 1080,
      height: Number(row.height) || 1350,
      chunks: Number(row.chunks) || 0,
      createdAt: String(row.createdAt ?? ""),
    };
  } catch {
    return null;
  }
}

function readLocalIndex(): Flyer[] {
  try {
    const rows = JSON.parse(fs.readFileSync(LOCAL_INDEX, "utf8")) as unknown[];
    return rows.map((row) => parseFlyer(JSON.stringify(row))).filter((row): row is Flyer => Boolean(row));
  } catch {
    return [];
  }
}

function writeLocalIndex(flyers: Flyer[]) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(LOCAL_INDEX, JSON.stringify(flyers));
}

// ---- The list of flyers ------------------------------------------------------------------------------------------

type DayCount = { v: number; c: number };

/**
 * Pages and route handlers are bundled apart, each with its own copy of this module, so the state they must share
 * (the list, and counts not yet saved) lives on the process.
 */
type SharedState = {
  listed: { flyers: Flyer[]; at: number; ok: boolean } | null;
  listing: Promise<{ flyers: Flyer[]; ok: boolean }> | null;
  savedCounts: Map<string, DayCount> | null;
  loadingCounts: Promise<Map<string, DayCount> | null> | null;
  unsaved: Map<string, DayCount>;
  flushTimer: NodeJS.Timeout | null;
  reading: Map<string, Promise<Buffer | null>>;
  /** Goes up with every save, so a list read that started before a save cannot put the old list back. */
  version: number;
};
const shared: SharedState = ((globalThis as { __akaziFlyers?: SharedState }).__akaziFlyers ??= {
  listed: null,
  listing: null,
  savedCounts: null,
  loadingCounts: null,
  unsaved: new Map(),
  flushTimer: null,
  reading: new Map(),
  version: 0,
});
shared.version ??= 0;
const refreshContext = new AsyncResource("flyer-list-refresh");
const LIST_FRESH_MS = 60_000;

async function fetchList(): Promise<{ flyers: Flyer[]; ok: boolean }> {
  if (!hookReady()) return { flyers: readLocalIndex(), ok: true };
  const result = await readStoredFile(INDEX_FILE);
  if (result.state === "failed") return { flyers: shared.listed?.flyers ?? readLocalIndex(), ok: false };
  let flyers: Flyer[] = [];
  if (result.state === "found") {
    try {
      const rows = (JSON.parse(result.bytes.toString("utf8")) as { flyers?: unknown[] }).flyers ?? [];
      flyers = rows.map((row) => parseFlyer(JSON.stringify(row))).filter((row): row is Flyer => Boolean(row));
    } catch {
      return { flyers: shared.listed?.flyers ?? readLocalIndex(), ok: false };
    }
  }
  writeLocalIndex(flyers);
  return { flyers, ok: true };
}

/** Saves the whole list as one file, after reading the store's copy so a list another server saved is not lost. */
async function saveList(change: (flyers: Flyer[]) => Flyer[]) {
  const current = hookReady() ? await fetchList() : { flyers: readLocalIndex(), ok: true };
  if (!current.ok) return false;
  const next = change(current.flyers);
  if (hookReady()) {
    const bytes = Buffer.from(JSON.stringify({ flyers: next }), "utf8");
    if (!(await storeFile(INDEX_FILE, "flyers.json", "application/json", bytes))) return false;
  }
  remember(next);
  return true;
}

function refreshList() {
  if (shared.listing) return shared.listing;
  const started = shared.version;
  shared.listing = fetchList()
    .then((value) => {
      // A save while this read was on its way is newer than what it brought back.
      if (started === shared.version) shared.listed = { ...value, at: Date.now() };
      return shared.listed ?? value;
    })
    .finally(() => {
      shared.listing = null;
    });
  return shared.listing;
}

/** Every flyer, newest first. Answers from memory and refreshes in the background once a minute. */
export async function listFlyers(): Promise<{ flyers: Flyer[]; ok: boolean }> {
  if (!shared.listed) {
    const seed = readLocalIndex();
    if (seed.length > 0) shared.listed = { flyers: seed, ok: true, at: 0 };
    else await refreshList();
  }
  if (shared.listed && Date.now() - shared.listed.at > LIST_FRESH_MS) refreshContext.runInAsyncScope(() => void refreshList().catch(() => {}));
  const current = shared.listed ?? { flyers: [], ok: false };
  return { flyers: [...current.flyers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), ok: current.ok };
}

export async function liveFlyers(format: FlyerFormat) {
  const today = kigaliDay();
  const { flyers } = await listFlyers();
  return flyers.filter((flyer) => flyer.format === format && flyerStatus(flyer, today) === "live");
}

export async function findFlyer(id: string) {
  if (!/^[a-z0-9]{8,24}$/.test(id)) return null;
  const { flyers } = await listFlyers();
  return flyers.find((flyer) => flyer.id === id) ?? null;
}

function remember(flyers: Flyer[]) {
  shared.version += 1;
  shared.listed = { flyers, ok: true, at: Date.now() };
  writeLocalIndex(flyers);
}

// ---- Adding, changing and removing -------------------------------------------------------------------------------

export type NewFlyer = {
  advertiser: string;
  href: string;
  alt: string;
  format: FlyerFormat;
  start: string;
  end: string;
  image: Uint8Array;
};

export async function addFlyer(input: NewFlyer): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const spec = FLYER_FORMATS[input.format];
  const sharp = (await import("sharp")).default;
  let webp: Buffer;
  let width: number;
  let height: number;
  try {
    const source = sharp(input.image, { failOn: "error" }).rotate();
    const meta = await source.metadata();
    const ratio = (meta.autoOrient?.width ?? meta.width ?? 0) / (meta.autoOrient?.height ?? meta.height ?? 1);
    if (!ratio || ratio < spec.minRatio || ratio > spec.maxRatio) {
      return {
        ok: false,
        error: `This image does not have the shape of a ${spec.label.toLowerCase()} (${spec.size}). Pick the other format or resize it.`,
      };
    }
    let quality = 82;
    const resized = source.resize({ width: spec.maxWidth, height: spec.maxHeight, fit: "inside", withoutEnlargement: true });
    ({ data: webp, info: { width, height } } = await resized.clone().webp({ quality }).toBuffer({ resolveWithObject: true }));
    // Keep each flyer light for phones on mobile data, and quick to read back from the store.
    while (webp.length > 260_000 && quality > 50) {
      quality -= 8;
      ({ data: webp, info: { width, height } } = await resized.clone().webp({ quality }).toBuffer({ resolveWithObject: true }));
    }
  } catch {
    return { ok: false, error: "That file could not be read as an image. Upload a JPG, PNG or WebP." };
  }

  const id = randomBytes(8).toString("hex");
  const flyer: Flyer = {
    id,
    advertiser: input.advertiser,
    href: input.href,
    alt: input.alt,
    format: input.format,
    start: input.start,
    end: input.end,
    paused: false,
    width,
    height,
    chunks: 1,
    createdAt: new Date().toISOString(),
  };

  if (hookReady()) {
    let stored = await storeFile(imageFile(id), `${id}.webp`, "image/webp", webp);
    if (!stored) stored = await storeFile(imageFile(id), `${id}.webp`, "image/webp", webp);
    if (!stored) return { ok: false, error: "The record store did not accept the image. Nothing was saved; try again in a minute." };
  }
  if (!(await saveList((flyers) => [flyer, ...flyers.filter((item) => item.id !== id)]))) {
    if (hookReady()) await forgetStoredFile(imageFile(id));
    return { ok: false, error: "The record store did not accept the flyer. Nothing was saved; try again in a minute." };
  }
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(imagePath(id), webp);
  return { ok: true, id };
}

export async function setFlyerPaused(id: string, paused: boolean) {
  const flyer = await findFlyer(id);
  if (!flyer) return false;
  return saveList((flyers) => flyers.map((item) => (item.id === id ? { ...item, paused } : item)));
}

export async function removeFlyer(id: string) {
  const flyer = await findFlyer(id);
  if (!flyer) return false;
  if (!(await saveList((flyers) => flyers.filter((item) => item.id !== id)))) return false;
  // The image file is tidied away in the background: the flyer is already gone from the list, so nobody waits on it.
  if (hookReady()) void forgetStoredFile(imageFile(id)).catch(() => {});
  fs.rmSync(imagePath(id), { force: true });
  return true;
}

// ---- Images ------------------------------------------------------------------------------------------------------

const reading = shared.reading;

async function fetchImage(flyer: Flyer): Promise<Buffer | null> {
  if (!hookReady()) return null;
  const result = await readStoredFile(imageFile(flyer.id));
  if (result.state !== "found" || result.bytes.length === 0) return null;
  const bytes = result.bytes;
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(imagePath(flyer.id), bytes);
  return bytes;
}

export async function flyerImage(id: string): Promise<Buffer | null> {
  const flyer = await findFlyer(id);
  if (!flyer) return null;
  try {
    return fs.readFileSync(imagePath(id));
  } catch {
    // Not on this server yet: read it from the store once.
  }
  let pending = reading.get(id);
  if (!pending) {
    pending = fetchImage(flyer).finally(() => reading.delete(id));
    reading.set(id, pending);
  }
  return pending;
}

// ---- Views and clicks --------------------------------------------------------------------------------------------

/** Saved counts by `${id}:${day}`. Counts not yet saved wait in `unsaved` and are written at most once a minute. */
const unsaved = shared.unsaved;
const flushContext = new AsyncResource("flyer-stats-flush");

function readLocalStats(): Map<string, DayCount> {
  try {
    const rows = JSON.parse(fs.readFileSync(LOCAL_STATS, "utf8")) as Record<string, DayCount>;
    return new Map(Object.entries(rows));
  } catch {
    return new Map();
  }
}

async function loadCounts(): Promise<Map<string, DayCount> | null> {
  if (shared.savedCounts) return shared.savedCounts;
  if (!hookReady()) {
    shared.savedCounts = readLocalStats();
    return shared.savedCounts;
  }
  if (!shared.loadingCounts) {
    shared.loadingCounts = (async () => {
      const result = await readStoredFile(STATS_FILE);
      if (result.state === "failed") return null;
      const map = new Map<string, DayCount>();
      if (result.state === "found") {
        try {
          const counts = (JSON.parse(result.bytes.toString("utf8")) as { counts?: Record<string, Record<string, [number, number]>> }).counts ?? {};
          for (const [id, days] of Object.entries(counts)) {
            for (const [day, pair] of Object.entries(days)) {
              if (Array.isArray(pair)) map.set(`${id}:${day}`, { v: Number(pair[0]) || 0, c: Number(pair[1]) || 0 });
            }
          }
        } catch {
          // A damaged file would wipe the counts if saved over, so treat it as out of reach.
          return null;
        }
      }
      shared.savedCounts = map;
      return map;
    })().finally(() => {
      shared.loadingCounts = null;
    });
  }
  return shared.loadingCounts;
}

async function flushCounts() {
  shared.flushTimer = null;
  if (unsaved.size === 0) return;
  const saved = await loadCounts();
  if (!saved) {
    scheduleFlush();
    return;
  }
  const batch = [...unsaved.entries()];
  unsaved.clear();
  const next = new Map(saved);
  for (const [key, delta] of batch) {
    const before = next.get(key) ?? { v: 0, c: 0 };
    next.set(key, { v: before.v + delta.v, c: before.c + delta.c });
  }
  const ids = new Set([...next.keys()].map((key) => key.slice(0, key.lastIndexOf(":"))));
  const counts: Record<string, Record<string, [number, number]>> = {};
  for (const id of ids) counts[id] = statsRow(next, id);
  const ok = hookReady()
    ? await storeFile(STATS_FILE, "flyer-stats.json", "application/json", Buffer.from(JSON.stringify({ counts }), "utf8"))
    : true;
  if (ok) {
    saved.clear();
    for (const [id, days] of Object.entries(counts)) {
      for (const [day, [v, c]] of Object.entries(days)) saved.set(`${id}:${day}`, { v, c });
    }
  } else {
    for (const [key, delta] of batch) {
      const waiting = unsaved.get(key) ?? { v: 0, c: 0 };
      unsaved.set(key, { v: waiting.v + delta.v, c: waiting.c + delta.c });
    }
  }
  if (!hookReady()) {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
    fs.writeFileSync(LOCAL_STATS, JSON.stringify(Object.fromEntries(saved)));
  }
  if (unsaved.size > 0) scheduleFlush();
}

/** One flyer's counts as a single row: recent days one by one, older days added into one "earlier" total. */
function statsRow(counts: Map<string, DayCount>, id: string) {
  const cutoff = kigaliDay(new Date(Date.now() - KEEP_DAYS * 86_400_000));
  const row: Record<string, [number, number]> = {};
  let earlier: [number, number] = [0, 0];
  for (const [key, value] of counts) {
    if (!key.startsWith(`${id}:`)) continue;
    const day = key.slice(id.length + 1);
    if (day === EARLIER || day < cutoff) earlier = [earlier[0] + value.v, earlier[1] + value.c];
    else row[day] = [value.v, value.c];
  }
  if (earlier[0] || earlier[1]) row[EARLIER] = earlier;
  return row;
}

function scheduleFlush() {
  if (shared.flushTimer) return;
  flushContext.runInAsyncScope(() => {
    shared.flushTimer = setTimeout(() => void flushCounts().catch(() => {}), hookReady() ? 60_000 : 2_000);
    shared.flushTimer.unref?.();
  });
}

export function countFlyer(id: string, kind: "view" | "click") {
  const key = `${id}:${kigaliDay()}`;
  const current = unsaved.get(key) ?? { v: 0, c: 0 };
  unsaved.set(key, kind === "view" ? { ...current, v: current.v + 1 } : { ...current, c: current.c + 1 });
  scheduleFlush();
}

export type FlyerTotals = { views: number; clicks: number; recentViews: number; recentClicks: number };

/** Lifetime counts and the last 30 days, per flyer, including counts not yet saved. */
export async function flyerTotals(): Promise<{ totals: Map<string, FlyerTotals>; ok: boolean }> {
  const saved = await loadCounts();
  const since = kigaliDay(new Date(Date.now() - 29 * 86_400_000));
  const totals = new Map<string, FlyerTotals>();
  const add = (key: string, value: DayCount) => {
    const split = key.lastIndexOf(":");
    const id = key.slice(0, split);
    const day = key.slice(split + 1);
    const row = totals.get(id) ?? { views: 0, clicks: 0, recentViews: 0, recentClicks: 0 };
    row.views += value.v;
    row.clicks += value.c;
    if (day >= since) {
      row.recentViews += value.v;
      row.recentClicks += value.c;
    }
    totals.set(id, row);
  };
  for (const [key, value] of saved ?? []) add(key, value);
  for (const [key, value] of unsaved) add(key, value);
  return { totals, ok: Boolean(saved) };
}

export function isLikelyBot(userAgent: string | null) {
  return !userAgent || /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse/i.test(userAgent);
}
