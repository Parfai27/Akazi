import { isAdmin } from "@/lib/admin-auth";
import { addFlyer, FLYER_FORMATS, kigaliDay, type FlyerFormat } from "@/lib/flyers";

const MAX_UPLOAD = 8 * 1024 * 1024;

/** Back to the flyers page. A relative address, so it stays on the public host behind Render's proxy. */
function back(query: Record<string, string>) {
  return new Response(null, {
    status: 303,
    headers: { location: `/admin/flyers?${new URLSearchParams(query).toString()}`, "cache-control": "no-store" },
  });
}

function cleanLink(raw: string) {
  const value = raw.trim();
  const digits = value.replace(/[\s()+-]/g, "");
  // A bare phone number becomes a WhatsApp chat.
  if (/^\d{9,15}$/.test(digits)) return `https://wa.me/${digits.startsWith("0") ? `250${digits.slice(1)}` : digits}`;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return new Response(null, { status: 303, headers: { location: "/admin" } });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return back({ error: "The upload did not arrive. Try again." });
  }

  const advertiser = String(form.get("advertiser") ?? "").trim().slice(0, 80);
  const href = cleanLink(String(form.get("href") ?? ""));
  const alt = String(form.get("alt") ?? "").trim().slice(0, 240);
  const format = String(form.get("format") ?? "") as FlyerFormat;
  const start = String(form.get("start") ?? "").trim() || kigaliDay();
  const end = String(form.get("end") ?? "").trim();
  const file = form.get("image");

  if (!advertiser) return back({ error: "Add the advertiser's name." });
  if (!href) return back({ error: "Add a working link: a website address, or a phone number for WhatsApp." });
  if (!(format in FLYER_FORMATS)) return back({ error: "Choose a format." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || (end && (!/^\d{4}-\d{2}-\d{2}$/.test(end) || end < start))) {
    return back({ error: "Check the dates: the last day cannot come before the first." });
  }
  if (!(file instanceof File) || file.size === 0) return back({ error: "Choose the flyer image." });
  if (file.size > MAX_UPLOAD) return back({ error: "The image is over 8 MB. Export a smaller JPG or PNG." });
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return back({ error: "Upload a JPG, PNG or WebP image." });

  const result = await addFlyer({
    advertiser,
    href,
    alt: alt || `Advert from ${advertiser}`,
    format,
    start,
    end,
    image: new Uint8Array(await file.arrayBuffer()),
  });
  return result.ok ? back({ saved: advertiser }) : back({ error: result.error });
}
