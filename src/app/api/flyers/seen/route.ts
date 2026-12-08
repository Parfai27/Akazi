import { countFlyer, findFlyer, isLikelyBot } from "@/lib/flyers";

/** A flyer that was on screen for a visitor. Sent once per flyer per page view. */
export async function POST(request: Request) {
  if (isLikelyBot(request.headers.get("user-agent"))) return new Response(null, { status: 204 });
  let id = "";
  try {
    const body = (await request.json()) as { id?: unknown };
    id = typeof body.id === "string" ? body.id : "";
  } catch {
    return new Response(null, { status: 400 });
  }
  const flyer = await findFlyer(id);
  if (flyer) countFlyer(flyer.id, "view");
  return new Response(null, { status: 204 });
}
