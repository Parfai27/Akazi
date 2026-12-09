import * as cheerio from "cheerio";
import { extractDeadline } from "../url";
import { fetchText, sleep } from "./http";
import { postingsFromHtml } from "./jsonld";
import type { RawJob } from "./types";

/** More pages than any board here has; the listing shows ten roles a page. */
const PAGE_LIMIT = 10;
/** The site answers 429 to quick bursts but is fine with one request a second. */
const REQUEST_GAP = 1200;
const RATE_LIMIT_WAIT = 15_000;
const RATE_LIMIT_RETRIES = 2;

/**
 * A board hosted on careers-page.com, such as right-seat-2.careers-page.com. The listing is paged with
 * ?page=N and links to /jobs/{id}; each role page carries schema.org JobPosting data.
 *
 * Recruiters post for their clients as "WASAC - Senior Data Analyst" with "Organization: WASAC" in the
 * advert, so the client becomes the company and the prefix leaves the title. The feed's end date is a
 * default a month out, so the deadline written in the advert comes first.
 */
export async function readCareersPage(site: string): Promise<RawJob[]> {
  const base = `https://${site}.careers-page.com`;
  const links: string[] = [];
  const seenLinks = new Set<string>();

  for (let page = 1; page <= PAGE_LIMIT; page += 1) {
    const html = await politeFetch(`${base}/?page=${page}`);
    const found = jobLinks(html, base).filter((link) => !seenLinks.has(link));
    if (found.length === 0) break;
    for (const link of found) {
      seenLinks.add(link);
      links.push(link);
    }
  }

  const jobs: RawJob[] = [];
  for (const link of links) {
    try {
      const html = await politeFetch(link);
      const posting = postingsFromHtml(html, link)[0];
      if (posting) jobs.push(fromPosting(posting, link));
    } catch (error) {
      // A role taken down since the listing loaded is simply gone. Any other failure fails the whole board,
      // because a role missing from a finished read is treated as closed and removed from Akazi.
      if (error instanceof Error && error.message.startsWith("404 ")) continue;
      throw error;
    }
  }
  return jobs;
}

async function politeFetch(url: string): Promise<string> {
  for (let attempt = 0; ; attempt += 1) {
    await sleep(REQUEST_GAP);
    try {
      return await fetchText(url, "text/html");
    } catch (error) {
      const limited = error instanceof Error && error.message.startsWith("429 ");
      if (!limited || attempt >= RATE_LIMIT_RETRIES) throw error;
      await sleep(RATE_LIMIT_WAIT);
    }
  }
}

function jobLinks(html: string, base: string): string[] {
  const $ = cheerio.load(html);
  const found = new Set<string>();
  $("a[href]").each((_, element) => {
    const href = $(element).attr("href") ?? "";
    const match = /^(?:https?:\/\/[^/]+)?\/jobs\/([0-9a-f-]{36})\/?$/i.exec(href);
    if (match) found.add(`${base}/jobs/${match[1].toLowerCase()}`);
  });
  return [...found];
}

export function fromPosting(posting: RawJob, link: string): RawJob {
  const id = /\/jobs\/([0-9a-f-]{36})$/i.exec(link)?.[1] ?? link;
  const client = /\bOrgani[sz]ation\s*:\s*([^\n]{2,80}?)\s*(?:\n|Entity\s*:|Location\s*:|Reports to\s*:|$)/i
    .exec(posting.description)?.[1]
    ?.trim();
  let title = posting.title;
  let company: string | undefined;
  if (client) {
    company = client;
    const prefix = new RegExp(`^${escapeRegExp(client)}\\s*[-–—:]\\s*`, "i");
    title = title.replace(prefix, "").trim() || title;
  } else {
    // No "Organization:" line: a short capitalised name before a dash, as in "RAIA - Head of ...", is the client.
    const named = /^([A-Z][A-Z0-9&]{1,9})\s*[-–—]\s*(.+)$/.exec(title);
    if (named) [, company, title] = named;
  }
  title = title.replace(/\s+/g, " ").replace(/\s+,/g, ",").replace(/[.\s]+$/, "").trim() || posting.title;
  const deadlineAt = extractDeadline(`${title}\n${posting.description}`) ?? posting.deadlineAt ?? null;
  return {
    ...posting,
    externalId: id,
    title,
    company,
    // The boards here are Rwandan recruiters that often leave the place blank.
    location: posting.location.replace(/[;,\s]+/g, " ").trim() ? posting.location : "Rwanda",
    applyUrl: link,
    sourceUrl: link,
    deadlineAt,
  };
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
