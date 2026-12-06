import { io } from "next/cache";
import { connection } from "next/server";
import { sqlite } from "@/db";
import { loadJobArchive } from "@/lib/job-archive";
import { viewerCounts, viewKey } from "@/lib/record-log";
import type { ReportQuery } from "@/lib/report-range";
import { placeLabel } from "@/lib/tag";

export type ReportRow = {
  title: string;
  company: string;
  listedOn: string;
  place: string;
  status: "Open" | "Closed";
  views: number;
};

type JobSql = {
  publicId: string;
  title: string;
  company: string;
  place: string;
  sourceId: string;
  externalId: string;
  listedAt: string;
  isActive: number;
};

export async function reportOpenings(query: ReportQuery): Promise<ReportRow[]> {
  await connection();
  await io();
  const jobs = sqlite()
    .prepare(
      `SELECT public_id AS publicId, title, company, place, source_id AS sourceId, external_id AS externalId,
              COALESCE(posted_at, first_seen_at) AS listedAt, is_active AS isActive
       FROM jobs
       WHERE substr(COALESCE(posted_at, first_seen_at), 1, 10) >= ? AND substr(COALESCE(posted_at, first_seen_at), 1, 10) <= ?
       ORDER BY COALESCE(posted_at, first_seen_at) DESC, title`,
    )
    .all(query.from, query.to) as JobSql[];
  // Roles that have closed since the last deploy are only in the lasting history, so they are added from there.
  const archive = await loadJobArchive();
  const inDatabase = new Set(jobs.map((job) => viewKey(job.sourceId, job.externalId)));
  for (const job of archive.values()) {
    if (inDatabase.has(viewKey(job.sourceId, job.externalId))) continue;
    if (job.day < query.from || job.day > query.to) continue;
    jobs.push({
      publicId: job.publicId,
      title: job.title,
      company: job.company,
      place: job.place,
      sourceId: job.sourceId,
      externalId: job.externalId,
      listedAt: job.day,
      isActive: job.closed ? 0 : 1,
    });
  }
  jobs.sort((a, b) => b.listedAt.slice(0, 10).localeCompare(a.listedAt.slice(0, 10)) || a.title.localeCompare(b.title));
  const chosen = jobs.filter((job) => {
    if (query.status === "open" && !job.isActive) return false;
    if (query.status === "closed" && job.isActive) return false;
    if (query.place !== "all" && job.place !== query.place) return false;
    return true;
  });
  const counted = sqlite()
    .prepare("SELECT path, COUNT(DISTINCT visitor) AS total FROM visits GROUP BY path")
    .all() as { path: string; total: number }[];
  const local = new Map(counted.map((row) => [row.path, row.total]));
  const keptCounts = await viewerCounts();
  const rows: ReportRow[] = [];
  for (const job of chosen) {
    const kept = keptCounts?.get(viewKey(job.sourceId, job.externalId));
    rows.push({
      title: job.title,
      company: job.company,
      listedOn: job.listedAt.slice(0, 10),
      place: placeLabel(job.place),
      status: job.isActive ? "Open" : "Closed",
      views: Math.max(kept ?? 0, local.get(`/jobs/${job.publicId}`) ?? 0),
    });
  }
  return rows;
}
