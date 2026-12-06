import { io } from "next/cache";
import { connection } from "next/server";
import { sqlite } from "@/db";
import { JOB_FUNCTIONS, jobFunction, type JobFunction } from "@/lib/organize";
import { countRoleViewers, rememberJobViewer, restoreStudyRecords } from "@/lib/record-log";
import { listSignups } from "@/lib/staff-directory";
import { loadRememberedVisits, mergeVisits, rememberVisit } from "@/lib/visit-log";

const ZONE = "Africa/Kigali";

export type VisitTotals = { people: number; visits: number };

export type StaffStats = {
  all: VisitTotals;
  today: VisitTotals;
  week: VisitTotals;
  month: VisitTotals;
  /** The same stretch one period earlier, for the change badges. */
  yesterday: VisitTotals;
  lastWeek: VisitTotals;
  lastMonth: VisitTotals;
  /** The last 14 days, oldest first. */
  days: { label: string; people: number; visits: number }[];
  signupsLastMonth: number;
  weeks: { label: string; people: number; visits: number }[];
  months: { label: string; people: number; visits: number }[];
  functions: { id: JobFunction; label: string; visits: number; share: number }[];
  signupsThisMonth: number;
  signupsTotal: number;
  signupMonths: { label: string; count: number }[];
  /** All-time records and averages for the Numbers page. */
  records: {
    firstDay: string | null;
    daysCounted: number;
    bestDay: { label: string; visits: number } | null;
    avgDailyVisits30: number;
    visits30: number;
    jobOpensAll: number;
    jobOpensMonth: number;
    returningPeople: number;
  };
};

type VisitRow = { day: string; visitor: string; path: string; jobFunction: string | null };

function kigaliDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDays(ymd: string, days: number) {
  const [year, month, day] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function mondayOf(ymd: string) {
  const [year, month, day] = ymd.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return addDays(ymd, weekday === 0 ? -6 : 1 - weekday);
}

function shiftMonth(ym: string, delta: number) {
  const [year, month] = ym.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

function shortDay(ymd: string) {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function longDay(ymd: string) {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function shortMonth(ym: string) {
  const [year, month] = ym.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-GB", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).replace("Sept", "Sep");
}

function tally(rows: VisitRow[], from: string, to: string): VisitTotals {
  const people = new Set<string>();
  let visits = 0;
  for (const row of rows) {
    if (row.day < from || row.day > to) continue;
    visits += 1;
    people.add(row.visitor);
  }
  return { people: people.size, visits };
}

export async function recordVisit(visitor: string, path: string): Promise<number | null> {
  const day = kigaliDay();
  let role: JobFunction | null = null;
  const match = /^\/jobs\/([0-9a-f]{16})$/.exec(path);
  let viewed: { sourceId: string; externalId: string } | null = null;
  if (match) {
    const job = sqlite()
      .prepare("SELECT title, source_id AS sourceId, external_id AS externalId FROM jobs WHERE public_id = ?")
      .get(match[1]) as { title: string; sourceId: string; externalId: string } | undefined;
    if (job) {
      role = jobFunction(job.title);
      viewed = { sourceId: job.sourceId, externalId: job.externalId };
    }
  }
  sqlite()
    .prepare(
      `INSERT INTO visits (day, visitor, path, job_function, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(day, visitor, path) DO NOTHING`,
    )
    .run(day, visitor, path, role, new Date().toISOString());
  await rememberVisit({ day, visitor, path, jobFunction: role });
  if (!match) return null;
  if (viewed) await rememberJobViewer(viewed.sourceId, viewed.externalId, visitor);
  return countRoleViewers(match[1], viewed);
}

export async function getStaffStats(): Promise<StaffStats> {
  await connection();
  await io();
  const [, remembered] = await Promise.all([restoreStudyRecords(), loadRememberedVisits()]);
  const today = kigaliDay();
  const weekStart = mondayOf(today);
  const monthStart = `${today.slice(0, 7)}-01`;
  const weekChartStart = mondayOf(addDays(today, -7 * 7));
  const lastWeekStart = addDays(weekStart, -7);
  const lastWeekEnd = addDays(today, -7);
  const lastMonthKey = shiftMonth(today.slice(0, 7), -1);
  const lastMonthEnd = `${lastMonthKey}-${today.slice(8, 10)}`;
  const monthKeys = Array.from({ length: 6 }, (_, index) => shiftMonth(today.slice(0, 7), index - 5));
  const queryStart = `${monthKeys[0]}-01` < weekChartStart ? `${monthKeys[0]}-01` : weekChartStart;

  const local = sqlite()
    .prepare("SELECT day, visitor, path, job_function AS jobFunction FROM visits")
    .all() as VisitRow[];
  const stored = mergeVisits(local, remembered);
  const rows = stored.filter((row) => row.day >= queryStart);

  const weeks = Array.from({ length: 8 }, (_, index) => {
    const start = addDays(weekChartStart, index * 7);
    const end = addDays(start, 6);
    const totals = tally(rows, start, end > today ? today : end);
    return { label: shortDay(start), ...totals };
  });

  const months = monthKeys.map((key) => {
    const end = key === today.slice(0, 7) ? today : `${key}-31`;
    return { label: shortMonth(key), ...tally(rows, `${key}-01`, end) };
  });

  const functionCounts = Object.fromEntries(JOB_FUNCTIONS.map((item) => [item.id, 0])) as Record<JobFunction, number>;
  for (const row of rows) {
    if (row.day < monthStart || row.day > today || !row.jobFunction) continue;
    if (row.jobFunction in functionCounts) functionCounts[row.jobFunction as JobFunction] += 1;
  }
  const functionTotal = Object.values(functionCounts).reduce((sum, count) => sum + count, 0);
  const functions = JOB_FUNCTIONS.map((item) => ({
    id: item.id,
    label: item.label,
    visits: functionCounts[item.id],
    share: functionTotal === 0 ? 0 : Math.round((functionCounts[item.id] / functionTotal) * 100),
  })).sort((a, b) => b.visits - a.visits || a.label.localeCompare(b.label));

  const people = new Set(stored.map((row) => row.visitor));
  const all: VisitTotals = { people: people.size, visits: stored.length };

  const byDay = new Map<string, number>();
  const daysPerPerson = new Map<string, Set<string>>();
  let jobOpensAll = 0;
  let jobOpensMonth = 0;
  for (const row of stored) {
    byDay.set(row.day, (byDay.get(row.day) ?? 0) + 1);
    const seen = daysPerPerson.get(row.visitor) ?? new Set<string>();
    seen.add(row.day);
    daysPerPerson.set(row.visitor, seen);
    if (row.path.startsWith("/jobs/")) {
      jobOpensAll += 1;
      if (row.day >= monthStart && row.day <= today) jobOpensMonth += 1;
    }
  }
  const days = [...byDay.keys()].sort();
  let bestDay: { label: string; visits: number } | null = null;
  for (const [day, visits] of byDay) {
    if (!bestDay || visits > bestDay.visits) bestDay = { label: longDay(day), visits };
  }
  const last30Start = addDays(today, -29);
  const visits30 = stored.filter((row) => row.day >= last30Start && row.day <= today).length;
  const records = {
    firstDay: days[0] ? longDay(days[0]) : null,
    daysCounted: days.length,
    bestDay,
    avgDailyVisits30: Math.round((visits30 / 30) * 10) / 10,
    visits30,
    jobOpensAll,
    jobOpensMonth,
    // People who came back on at least one other day.
    returningPeople: [...daysPerPerson.values()].filter((set) => set.size > 1).length,
  };
  const signups = await listSignups();
  const signupCounts = new Map(monthKeys.map((key) => [key, 0]));
  for (const row of signups) {
    const date = new Date(row.createdAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = kigaliDay(date).slice(0, 7);
    if (signupCounts.has(key)) signupCounts.set(key, (signupCounts.get(key) ?? 0) + 1);
  }

  return {
    all: { people: Number(all.people ?? 0), visits: Number(all.visits ?? 0) },
    today: tally(rows, today, today),
    yesterday: tally(rows, addDays(today, -1), addDays(today, -1)),
    lastWeek: tally(rows, lastWeekStart, lastWeekEnd),
    lastMonth: tally(rows, `${lastMonthKey}-01`, lastMonthEnd),
    days: Array.from({ length: 14 }, (_, index) => {
      const day = addDays(today, index - 13);
      return { label: shortDay(day), ...tally(rows, day, day) };
    }),
    signupsLastMonth: signupCounts.get(lastMonthKey) ?? 0,
    records,
    week: tally(rows, weekStart, today),
    month: tally(rows, monthStart, today),
    weeks,
    months,
    functions,
    signupsThisMonth: signupCounts.get(today.slice(0, 7)) ?? 0,
    signupsTotal: signups.length,
    signupMonths: monthKeys.map((key) => ({ label: shortMonth(key), count: signupCounts.get(key) ?? 0 })),
  };
}
