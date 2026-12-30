import { createHmac, timingSafeEqual } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { readPrefs, type AlertPrefs } from "@/lib/alert-prefs";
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

function signedQuery(email: string) {
  const who = Buffer.from(email.trim().toLowerCase(), "utf8").toString("base64url");
  return `e=${who}&t=${signature(email, secrets()[0] ?? "")}`;
}

export function unsubscribeLink(siteUrl: string, email: string) {
  return `${siteUrl}/alerts/unsubscribe?${signedQuery(email)}`;
}

/** Opens the page where a person changes what they get. It only travels in emails to them, like the unsubscribe link. */
export function manageLink(siteUrl: string, email: string) {
  return `${siteUrl}/alerts/manage?${signedQuery(email)}`;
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

/** The signup behind an email address, or undefined when staff have removed it. */
export async function findSubscriber(email: string) {
  // A server that just started may not have the kept signups yet.
  await restoreStudyRecords();
  return db
    .select()
    .from(subscribers)
    .where(sql`lower(${subscribers.email}) = ${email.trim().toLowerCase()}`)
    .get();
}

/**
 * Saves what a person asked their alerts to be, where it survives deploys. `resume` also turns alerts back on for
 * someone who had unsubscribed. False when it could not be saved.
 */
export async function savePreferences(email: string, prefs: AlertPrefs, options: { studies?: string; resume?: boolean } = {}) {
  const person = await findSubscriber(email);
  if (!person) return false;
  const now = new Date().toISOString();
  const change = {
    prefs: JSON.stringify(prefs),
    updatedAt: now,
    ...(options.studies === undefined ? {} : { studies: options.studies }),
    ...(options.resume ? { unsubscribedAt: null, unsubscribeReason: "", consentAt: now } : {}),
  };
  db.update(subscribers).set(change).where(eq(subscribers.id, person.id)).run();
  return rememberSubscriber({ ...person, ...change });
}

export const PAUSE_DAYS = 90;

/** What someone about to unsubscribe can choose instead. */
export async function softenAlerts(email: string, choice: "weekly" | "pause") {
  const person = await findSubscriber(email);
  if (!person) return false;
  const prefs = readPrefs(person.prefs);
  return savePreferences(
    email,
    choice === "weekly"
      ? { ...prefs, frequency: "weekly" }
      : { ...prefs, pausedUntil: new Date(Date.now() + PAUSE_DAYS * 86_400_000).toISOString() },
  );
}

/** Stops alerts to this person and keeps the change where it survives deploys. False when it could not be saved. */
export async function unsubscribe(email: string, reason: string) {
  const person = await findSubscriber(email);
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
