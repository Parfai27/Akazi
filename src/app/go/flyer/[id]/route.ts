import { countFlyer, findFlyer, isLikelyBot } from "@/lib/flyers";

/** A click on a flyer: counted for the advertiser's report, then sent on to their link. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const flyer = await findFlyer(id);
  if (!flyer) return new Response(null, { status: 302, headers: { location: "/", "cache-control": "no-store" } });
  if (!isLikelyBot(request.headers.get("user-agent"))) countFlyer(flyer.id, "click");
  return new Response(null, {
    status: 302,
    headers: { location: flyer.href, "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" },
  });
}
