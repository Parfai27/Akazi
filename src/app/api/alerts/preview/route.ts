import { NextResponse } from "next/server";
import { cleanPrefs } from "@/lib/alert-prefs";
import { previewMatches } from "@/lib/alerts";

/** What someone's alerts would hold today, shown while they fill in the sign-up form. Nothing sent here is kept. */
export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }
  const studies = typeof body?.studies === "string" ? body.studies.trim().slice(0, 200) : "";
  const prefs = cleanPrefs(body?.prefs);
  if (studies.length < 2) return NextResponse.json({ total: 0, inRwanda: 0, best: [] });
  const { total, inRwanda, best } = previewMatches({ studies, prefs: JSON.stringify(prefs) });
  return NextResponse.json({
    total,
    inRwanda,
    best: best.map(({ job, asksFor }) => ({ id: job.publicId, title: job.title, company: job.company, location: job.location, asksFor })),
  });
}
