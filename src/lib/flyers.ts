import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { AsyncResource } from "node:async_hooks";
import { forgetRecord, hookReady, readBucket, saveRecord, saveRecordExplained } from "@/lib/record-log";

/**
 * Advertisers' flyers: an image, a link, a format and the days it runs. The lasting record store keeps them across
 * deploys (the server's own disk is wiped on each one); this server keeps a copy of each image so a flyer is read from
 * the store once, not on every page view.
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

const META_BUCKET = "flyers";
const STATS_BUCKET = "flyer-stats";
const CHUNK = 20_000;
const LOCAL_DIR = path.join(process.cwd(), "data", "flyers");
const LOCAL_INDEX = path.join(LOCAL_DIR, "index.json");
const LOCAL_STATS = path.join(LOCAL_DIR, "stats.json");

const imageBucket = (id: string) => `flyer-image-${id}`;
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
};
const shared: SharedState = ((globalThis as { __akaziFlyers?: SharedState }).__akaziFlyers ??= {
  listed: null,
  listing: null,
  savedCounts: null,
  loadingCounts: null,
  unsaved: new Map(),
  flushTimer: null,
  reading: new Map(),
});
const refreshContext = new AsyncResource("flyer-list-refresh");
const LIST_FRESH_MS = 60_000;

async function fetchList(): Promise<{ flyers: Flyer[]; ok: boolean }> {
  if (!hookReady()) return { flyers: readLocalIndex(), ok: true };
  const result = await readBucket(META_BUCKET);
  if (!result.ok) {
    // The store answers "no such list" until the first flyer is saved, so an empty copy here is not an error.
    return { flyers: shared.listed?.flyers ?? readLocalIndex(), ok: false };
  }
  const flyers = result.rows.map((row) => parseFlyer(row.payload)).filter((row): row is Flyer => Boolean(row));
  writeLocalIndex(flyers);
  return { flyers, ok: true };
}

function refreshList() {
  if (shared.listing) return shared.listing;
  shared.listing = fetchList()
    .then((value) => {
      shared.listed = { ...value, at: Date.now() };
      return value;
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
  const encoded = webp.toString("base64");
  const chunks = Math.ceil(encoded.length / CHUNK);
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
    chunks,
    createdAt: new Date().toISOString(),
  };

  if (hookReady()) {
    for (let index = 0; index < chunks; index += 1) {
      const piece = encoded.slice(index * CHUNK, (index + 1) * CHUNK);
      let saved = await saveRecordExplained(imageBucket(id), String(index), piece);
      if (!saved.ok) saved = await saveRecordExplained(imageBucket(id), String(index), piece);
      if (!saved.ok) {
        for (let undo = 0; undo < index; undo += 1) await forgetRecord(imageBucket(id), String(undo));
        return {
          ok: false,
          error: `The record store did not accept part ${index + 1} of ${chunks} of the image (${saved.why}). Nothing was saved; try again in a minute.`,
        };
      }
    }
    if (!(await saveRecord(META_BUCKET, id, JSON.stringify(flyer)))) {
      for (let undo = 0; undo < chunks; undo += 1) await forgetRecord(imageBucket(id), String(undo));
      return { ok: false, error: "The record store did not accept the flyer. Nothing was saved; try again in a minute." };
    }
  }
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(imagePath(id), webp);
  const { flyers } = await listFlyers();
  remember([flyer, ...flyers.filter((item) => item.id !== id)]);
  return { ok: true, id };
}

export async function setFlyerPaused(id: string, paused: boolean) {
  const flyer = await findFlyer(id);
  if (!flyer) return false;
  const next = { ...flyer, paused };
  if (hookReady() && !(await saveRecord(META_BUCKET, id, JSON.stringify(next)))) return false;
  const { flyers } = await listFlyers();
  remember(flyers.map((item) => (item.id === id ? next : item)));
  return true;
}

export async function removeFlyer(id: string) {
  const flyer = await findFlyer(id);
  if (!flyer) return false;
  if (hookReady()) {
    await forgetRecord(META_BUCKET, id);
    for (let index = 0; index < flyer.chunks; index += 1) await forgetRecord(imageBucket(id), String(index));
  }
  fs.rmSync(imagePath(id), { force: true });
  const { flyers } = await listFlyers();
  remember(flyers.filter((item) => item.id !== id));
  return true;
}

// ---- Images ------------------------------------------------------------------------------------------------------

const reading = shared.reading;

async function fetchImage(flyer: Flyer): Promise<Buffer | null> {
  if (!hookReady()) return null;
  const result = await readBucket(imageBucket(flyer.id), 45_000);
  if (!result.ok) return null;
  const parts = new Map(result.rows.map((row) => [Number(row.key), row.payload]));
  let encoded = "";
  for (let index = 0; index < flyer.chunks; index += 1) {
    const part = parts.get(index);
    if (part === undefined) return null;
    encoded += part;
  }
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length === 0) return null;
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
      const result = await readBucket(STATS_BUCKET);
      if (result.ok) {
        const map = new Map<string, DayCount>();
        for (const row of result.rows) {
          try {
            const value = JSON.parse(row.payload) as Partial<DayCount>;
            map.set(row.key, { v: Number(value.v) || 0, c: Number(value.c) || 0 });
          } catch {
            // A damaged row counts as zero.
          }
        }
        shared.savedCounts = map;
        return map;
      }
      // The store has no list until the first count is saved. If it can read the flyer list, the counts are only
      // missing, so they start at zero; if it cannot, it is out of reach and nothing is overwritten.
      if (!(await readBucket(META_BUCKET)).ok) return null;
      shared.savedCounts = new Map();
      return shared.savedCounts;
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
  for (const [key, delta] of batch) {
    const before = saved.get(key) ?? { v: 0, c: 0 };
    const after = { v: before.v + delta.v, c: before.c + delta.c };
    const ok = hookReady() ? await saveRecord(STATS_BUCKET, key, JSON.stringify(after)) : true;
    if (ok) {
      saved.set(key, after);
    } else {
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
