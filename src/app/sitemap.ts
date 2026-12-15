import type { MetadataRoute } from "next";
import { isMainProfilePage } from "@/lib/employers";
import { GUIDES } from "@/lib/guides";
import { listCompanies } from "@/lib/jobs";
import { CANONICAL_ORIGIN } from "@/lib/site";

type Entry = {
  path: string;
  changeFrequency: "hourly" | "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
  lastModified?: string;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths: Entry[] = [
    { path: "/", changeFrequency: "hourly" as const, priority: 1 },
    { path: "/about", changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/contact", changeFrequency: "monthly" as const, priority: 0.5 },
    { path: "/internships", changeFrequency: "daily" as const, priority: 0.8 },
    { path: "/remote", changeFrequency: "daily" as const, priority: 0.7 },
    { path: "/guides", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/companies", changeFrequency: "daily" as const, priority: 0.6 },
    { path: "/alerts", changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/terms", changeFrequency: "yearly" as const, priority: 0.3 },
  ];
  const guides: Entry[] = GUIDES.map((guide) => ({
    path: `/guides/${guide.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.7,
    lastModified: guide.reviewed,
  }));
  // Only employers Akazi has written about: their other pages are kept out of search.
  const companies: Entry[] = (await listCompanies())
    .filter((company) => isMainProfilePage(company.slug))
    .map((company) => ({ path: `/companies/${company.slug}`, changeFrequency: "daily" as const, priority: 0.5 }));

  return [...staticPaths, ...guides, ...companies].map((item) => ({
    url: item.path === "/" ? CANONICAL_ORIGIN : `${CANONICAL_ORIGIN}${item.path}`,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
    ...(item.lastModified ? { lastModified: item.lastModified } : {}),
  }));
}
