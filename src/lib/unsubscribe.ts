import { createHmac, timingSafeEqual } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { rememberSubscriber, restoreStudyRecords } from "@/lib/record-log";

/**
 * Signs unsubscribe links so only the person the email went to can stop their alerts. New links use the first secret
 * that is set: UNSUBSCRIBE_SECRET (generated on Render), else MAIL_HOOK_SECRET, else ADMIN_PASSWORD. A link is accepted
 * if any of them signed it, so links from emails sent before UNSUBSCRIBE_SECRET existed keep working.
 */
function secrets() {
  return [process.env.UNSUBSCRIBE_SECRET, process.env.MAIL_HOOK_SECRET, process.env.ADMIN_PASSWORD]
    .map((value) => (value ?? "").trim())
    .filter(Boolean);
}

function signature(email: string, secret: string) {
  return createHmac("sha256", secret).update(`akazi-unsubscribe-v1\n${email.trim().toLowerCase()}`).digest("base64url").slice(0, 32);
}

export function unsubscribeLink(siteUrl: string, email: string) {
  const who = Buffer.from(email.trim().toLowerCase(), "utf8").toString("base64url");
  return `${siteUrl}/alerts/unsubscribe?e=${who}&t=${signature(email, secrets()[0] ?? "")}`;
}

/** The email address a link was made for, or null when the link is incomplete or was not signed by this site. */
export function readUnsubscribeLink(who: string | undefined, token: string | undefined) {
  const keys = secrets();
  if (!who || !token || keys.length === 0) return null;
  const email = Buffer.from(who, "base64url").toString("utf8");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const actual = Buffer.from(token);
  return keys.some((key) => {
    const expected = Buffer.from(signature(email, key));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  })
    ? email
    : null;
}

export const UNSUBSCRIBE_REASONS = [
  "I get too many emails",
  "The roles don't match what I studied",
  "I found a job",
  "I'm not looking for work right now",
  "I didn't sign up for these emails",
] as const;

/** Stops alerts to this person and keeps the change where it survives deploys. False when it could not be saved. */
export async function unsubscribe(email: string, reason: string) {
  // A server that just started may not have the kept signups yet.
  await restoreStudyRecords();
  const person = db
    .select()
    .from(subscribers)
    .where(sql`lower(${subscribers.email}) = ${email.trim().toLowerCase()}`)
    .get();
  // Someone already removed by staff has nothing left to stop.
  if (!person) return true;
  const now = new Date().toISOString();
  // Unsubscribing again keeps the first date and only updates the reason.
  const unsubscribedAt = person.unsubscribedAt ?? now;
  const unsubscribeReason = reason.replace(/\s+/g, " ").trim().slice(0, 500);
  db.update(subscribers)
    .set({ unsubscribedAt, unsubscribeReason, updatedAt: now })
    .where(eq(subscribers.id, person.id))
    .run();
  return rememberSubscriber({ ...person, unsubscribedAt, unsubscribeReason, updatedAt: now });
}
