import { and, eq, getTableColumns, isNull } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db, sqlite } from "../db";
import { jobs, notifications, subscribers, type JobRecord, type SubscriberRecord } from "../db/schema";
import { describePrefs, readPrefs } from "./alert-prefs";
import { duplicateOf, roleKeys } from "./duplicates";
import { loadJobArchive, type ArchivedJob } from "./job-archive";
import { matcherFor } from "./match";
import { compareOpenings, deadlineOpen, shelfOf } from "./organize";
import { forgetSent, keptSentFor, rememberMail, rememberSent, restoreStudyRecords, ROLE_KEY, sentHistoryRestored } from "./record-log";
import { requirementsIn, studiedBy, studiedLabels } from "./study-fields";
import { manageLink, unsubscribeLink } from "./unsubscribe";
import { deadlineLabel } from "./url";

export type AlertResult = {
  /** New roles found for the person. */
  matched: number;
  sent: number;
  failed: boolean;
};

const NOTHING: AlertResult = { matched: 0, sent: 0, failed: false };

/** The mail service answered and said no, so the email certainly did not go out. */
class MailRefused extends Error {}

function hookReady() {
  return Boolean(process.env.MAIL_HOOK_URL && process.env.MAIL_HOOK_SECRET);
}

export function mailConfigured() {
  return hookReady() || Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
}

function siteUrl() {
  return (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/$/, "");
}

async function deliverViaHook(to: string, subject: string, text: string, html: string) {
  const response = await fetch(process.env.MAIL_HOOK_URL!, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      secret: process.env.MAIL_HOOK_SECRET,
      to,
      subject,
      text,
      html,
    }),
    redirect: "follow",
    signal: AbortSignal.timeout(20_000),
  });
  const reply = await response.text();
  if (!response.ok || !reply.includes("ok")) {
    throw new MailRefused(reply.replace(/\s+/g, " ").slice(0, 180) || "The alert email could not be sent.");
  }
}

async function deliverViaSmtp(to: string, subject: string, text: string, html: string, unsubscribe?: string) {
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    requireTLS: port === 587,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS?.replaceAll(" ", "") }
      : undefined,
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text,
    html,
    // Lets mail apps show their own Unsubscribe button; it opens the same page as the link in the email.
    ...(unsubscribe ? { headers: { "List-Unsubscribe": `<${unsubscribe}>` } } : {}),
  });
}

async function deliver(to: string, subject: string, text: string, html: string, unsubscribe?: string) {
  if (hookReady()) return deliverViaHook(to, subject, text, html);
  await deliverViaSmtp(to, subject, text, html, unsubscribe);
}

function remember(subscriberId: number, jobId: number, status: string, detail: string | null, now: string) {
  db.insert(notifications)
    .values({ subscriberId, jobId, status, detail, createdAt: now })
    .onConflictDoUpdate({
      target: [notifications.subscriberId, notifications.jobId],
      set: { status, detail },
    })
    .run();
}

async function rememberKept(
  person: Pick<SubscriberRecord, "email" | "name">,
  job: Pick<JobRecord, "sourceId" | "externalId" | "title" | "company">,
  status: string,
  detail: string | null,
  now: string,
) {
  await rememberMail({
    email: person.email,
    name: person.name,
    sourceId: job.sourceId,
    externalId: job.externalId,
    title: job.title,
    company: job.company,
    status,
    detail: detail ?? "",
    createdAt: now,
  });
}

function subjectLine(openings: JobRecord[]) {
  const total = openings.length;
  const opening = openings[0];
  if (!opening) return "New roles on Akazi";
  if (total === 1) return `${opening.title} at ${opening.company}`;
  return `${opening.title} and ${total - 1} more ${total === 2 ? "role" : "roles"} for you`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Few enough to read in a minute. Any others come in the next email. */
const ROLE_LIMIT = { daily: 8, weekly: 15 };

/** What the person's alerts look for, in words they will recognise. */
function lookingFor(person: Pick<SubscriberRecord, "studies" | "cvText" | "prefs">) {
  return studiedLabels(studiedBy(person));
}

type AlertPerson = Pick<SubscriberRecord, "name" | "email" | "studies" | "cvText" | "prefs">;

function alertMessage(person: AlertPerson, openings: FittingRole[], more = 0) {
  const home = siteUrl();
  const prefs = readPrefs(person.prefs);
  const studied = lookingFor(person);
  const reason =
    studied.length > 0 && studied.length <= 3
      ? `Each one is for people who studied ${studied.join(" or ")}.`
      : "Each one matches what you told us.";
  const heading = openings.length === 1 ? "1 new role for you" : `${openings.length} new roles for you`;
  const often = prefs.frequency === "weekly" ? "You get this email once a week." : "You get at most one of these emails a day.";
  const leave = unsubscribeLink(home, person.email);
  const manage = manageLink(home, person.email);
  const later = more === 1 ? "1 more new role fits you. It comes in your next email." : `${more} more new roles fit you. They come in your next email.`;
  const roles = openings.map(({ job, asksFor }) => {
    const mode = job.workMode === "remote" ? "Remote" : job.workMode === "hybrid" ? "Hybrid" : "";
    const place = job.location || "Location not listed";
    const where = [place, mode && !place.toLowerCase().includes(mode.toLowerCase()) ? mode : ""].filter(Boolean).join(", ");
    return { asksFor: asksFor ? `The advert asks for ${asksFor}` : "", title: job.title, company: job.company, where, deadline: deadlineLabel(job.deadlineAt), href: `${home}/jobs/${job.publicId}` };
  });

  const text = [
    `Hello ${person.name},`,
    "",
    `${heading}. ${reason}`,
    "",
    roles.map((role) => `${role.title} at ${role.company}\n${role.where}. ${role.deadline}.${role.asksFor ? ` ${role.asksFor}.` : ""}\n${role.href}`).join("\n\n"),
    "",
    more > 0 ? later : "",
    "",
    `${often} Your alerts: ${describePrefs(prefs, studied)}.`,
    "",
    "Change what you get:",
    manage,
    "",
    "Stop these emails:",
    leave,
  ].filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n");

  const font = "font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const html = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light" /></head>
  <body style="margin:0;padding:0;background:#eef6f2;color:#171a21;${font}">
    <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(roles.slice(0, 3).map((role) => `${role.title}, ${role.company}`).join(" · "))}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef6f2;"><tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden;">
        <tr><td style="background:#0f3a30;padding:28px 24px;">
          <p style="margin:0;font-size:15px;line-height:20px;font-weight:800;color:#f5b942;">Akazi</p>
          <h1 style="margin:12px 0 0;font-size:26px;line-height:32px;font-weight:800;color:#ffffff;">${escapeHtml(heading)}</h1>
          <p style="margin:8px 0 0;font-size:15px;line-height:22px;color:#d6e8e0;">Hello ${escapeHtml(person.name)}. ${escapeHtml(reason)}</p>
        </td></tr>
        ${roles
          .map(
            (role) => `<tr><td style="padding:20px 24px;border-bottom:1px solid #e4eae7;">
          <a href="${role.href}" style="font-size:17px;line-height:24px;font-weight:700;color:#171a21;text-decoration:none;">${escapeHtml(role.title)}</a>
          <p style="margin:4px 0 0;font-size:14px;line-height:20px;font-weight:600;color:#1e6b58;">${escapeHtml(role.company)}</p>
          <p style="margin:4px 0 12px;font-size:14px;line-height:20px;color:#5b6762;">${escapeHtml(role.where)}<br />${escapeHtml(role.deadline)}${role.asksFor ? `<br />${escapeHtml(role.asksFor)}` : ""}</p>
          <a href="${role.href}" style="display:inline-block;padding:10px 18px;border-radius:12px;background:#1e6b58;color:#ffffff;font-size:14px;line-height:20px;font-weight:700;text-decoration:none;">See this role</a>
        </td></tr>`,
          )
          .join("")}
        ${more > 0 ? `<tr><td style="padding:20px 24px;border-bottom:1px solid #e4eae7;font-size:15px;line-height:22px;color:#5b6762;">${later}</td></tr>` : ""}
        <tr><td style="padding:20px 24px;background:#f7f9f8;font-size:13px;line-height:20px;color:#5b6762;">
          <p style="margin:0 0 10px;">${escapeHtml(often)} Not quite right? Tell us what you want instead.</p>
          <p style="margin:0;"><a href="${manage}" style="color:#1e6b58;font-weight:700;">Change what you get</a> &nbsp;·&nbsp; <a href="${leave}" style="color:#5b6762;">Unsubscribe</a></p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:12px;line-height:18px;color:#5b6762;">You get this because you signed up for job alerts on <a href="${home}" style="color:#5b6762;">akazi.co.rw</a></p>
    </td></tr></table>
  </body>
</html>`;

  return { text, html, unsubscribe: leave };
}

function sentKeys(roles: FittingRole[]) {
  return roles.flatMap(({ job }) => [`${job.sourceId}\t${job.externalId}`, ...roleKeys(job).map((key) => `${ROLE_KEY}${key}`)]);
}

async function recordAndSend(person: SubscriberRecord, found: FittingRole[]): Promise<AlertResult> {
  if (found.length === 0 || !mailConfigured()) return NOTHING;
  const now = new Date().toISOString();
  const listed = found.slice(0, ROLE_LIMIT[readPrefs(person.prefs).frequency]);
  const keys = sentKeys(listed);
  // Written down before sending. An email that cannot be written down is not sent, so no role ever goes out twice.
  if (hookReady() && !(await rememberSent(person.email, keys, now))) return { matched: found.length, sent: 0, failed: true };

  const sample = listed[0]!.job;
  try {
    const message = alertMessage(person, listed, found.length - listed.length);
    await deliver(person.email, subjectLine(listed.map((role) => role.job)), message.text, message.html, message.unsubscribe);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const reason = (detail === "error" ? "The mail service could not send this note." : detail).slice(0, 300);
    for (const role of listed) remember(person.id, role.job.id, "failed", reason, now);
    // When there was no clear answer the email may have gone out, so its roles stay on the list and are not repeated.
    if (error instanceof MailRefused) await forgetSent(person.email, keys, person.lastAlertAt);
    await rememberKept(person, sample, "failed", reason, now);
    return { matched: found.length, sent: 0, failed: true };
  }

  const addRole = sqlite().prepare("INSERT OR IGNORE INTO sent_roles (email, role_key) VALUES (?, ?)");
  for (const role of listed) {
    remember(person.id, role.job.id, "sent", null, now);
    for (const key of roleKeys(role.job)) addRole.run(person.email.toLowerCase(), key);
  }
  db.update(subscribers).set({ lastAlertAt: now }).where(eq(subscribers.id, person.id)).run();
  await rememberKept(person, sample, "sent", listed.length > 1 ? `${listed.length} roles in this note` : "", now);
  return { matched: found.length, sent: listed.length, failed: false };
}

type OpenRole = JobRecord & { requirements: string };
type FittingRole = { job: OpenRole; asksFor: string | null };

type OpenRoles = {
  /** One posting per opening. Only the study requirements are kept from each description, to save memory. */
  listed: OpenRole[];
  /** Every other posting of an opening, by the id of the one listed. */
  copies: Map<number, number[]>;
};

function openRoles(): OpenRoles {
  const { description, ...columns } = getTableColumns(jobs);
  void description;
  const requirements = new Map<number, string>();
  for (const row of sqlite().prepare("SELECT id, description FROM jobs WHERE is_active = 1").iterate() as Iterable<{ id: number; description: string }>) {
    requirements.set(row.id, requirementsIn(row.description));
  }
  const open = db
    .select(columns)
    .from(jobs)
    .where(eq(jobs.isActive, true))
    .all()
    .filter((job) => deadlineOpen(job.deadlineAt))
    .map((job) => ({ ...job, description: "", requirements: requirements.get(job.id) ?? "" }));
  const repeats = duplicateOf(open);
  const idOf = new Map(open.map((job) => [job.publicId, job.id]));
  const copies = new Map<number, number[]>();
  for (const [repeat, shown] of repeats) {
    const id = idOf.get(shown);
    const copy = idOf.get(repeat);
    if (id !== undefined && copy !== undefined) copies.set(id, [...(copies.get(id) ?? []), copy]);
  }
  // One employer sometimes posts the same job twice on its own board; to a reader those are one role too.
  const listed: OpenRole[] = [];
  const firstOf = new Map<string, number>();
  for (const job of open) {
    if (repeats.has(job.publicId)) continue;
    const key = [job.company, job.title].join("\n").toLowerCase();
    const first = firstOf.get(key);
    if (first === undefined) {
      firstOf.set(key, job.id);
      listed.push(job);
    } else {
      copies.set(first, [...(copies.get(first) ?? []), job.id]);
    }
  }
  return { listed, copies };
}

function fitting(list: OpenRole[], person: Pick<SubscriberRecord, "studies" | "cvText" | "prefs">): FittingRole[] {
  const match = matcherFor(person);
  return list
    .flatMap((job) => {
      const found = match(job);
      return found ? [{ job, asksFor: found.asksFor, score: found.score }] : [];
    })
    .sort((a, b) => b.score - a.score || compareOpenings(a.job, b.job));
}

/** A little over a week, so someone on a weekly email misses nothing. */
const NEW_DAYS = 8;

/**
 * Whether a role is new. The job database is rebuilt on every deploy, so the day Akazi first saw a role comes from the
 * lasting history. The employer's own posting date counts too: a role found late is still an old one.
 */
function isNewRole(job: JobRecord, history: Map<string, ArchivedJob>, now = Date.now()) {
  const oldest = now - NEW_DAYS * 24 * HOUR;
  if (job.postedAt && Date.parse(job.postedAt) < oldest) return false;
  const kept = history.get(`${job.sourceId}\t${job.externalId}`);
  if (kept) return Date.parse(kept.firstSeen) >= oldest;
  // Without the history, a role is only known to be new when the employer dated it.
  return hookReady() ? Boolean(job.postedAt) : Date.parse(job.firstSeenAt) >= oldest;
}

/** New roles that fit this person and that they were never emailed, in any copy or from any source, best first. */
async function unseenMatches(person: SubscriberRecord, { listed, copies, history }: NewRoles) {
  const already = new Set(
    db
      .select({ jobId: notifications.jobId })
      .from(notifications)
      .where(and(eq(notifications.subscriberId, person.id), eq(notifications.status, "sent")))
      .all()
      .map((row) => row.jobId),
  );
  const emailed = new Set(
    (sqlite().prepare("SELECT role_key AS key FROM sent_roles WHERE email = ?").all(person.email.toLowerCase()) as { key: string }[]).map(
      (row) => row.key,
    ),
  );
  // Roles emailed before openings were remembered by name: the history still knows what they were called.
  for (const key of (await keptSentFor(person.email)) ?? []) {
    const role = history.get(key);
    if (role) for (const name of roleKeys(role)) emailed.add(name);
  }
  return fitting(
    listed.filter(
      (job) =>
        !already.has(job.id) &&
        !(copies.get(job.id) ?? []).some((id) => already.has(id)) &&
        !roleKeys(job).some((key) => emailed.has(key)),
    ),
    person,
  );
}

type NewRoles = OpenRoles & { history: Map<string, ArchivedJob> };

async function newRoles(): Promise<NewRoles> {
  const { listed, copies } = openRoles();
  const history = await loadJobArchive();
  return { listed: listed.filter((job) => isNewRole(job, history)), copies, history };
}

let previewRoles: { at: number; roles: OpenRole[] } | null = null;

/** Every open role that fits these answers, for showing on the sign-up page. The role list is reused for five minutes. */
export function previewMatches(person: { studies: string; cvText?: string; prefs: string }) {
  if (!previewRoles || Date.now() - previewRoles.at > 5 * 60_000) previewRoles = { at: Date.now(), roles: openRoles().listed };
  const matches = fitting(previewRoles.roles, { ...person, cvText: person.cvText ?? "" });
  return { total: matches.length, inRwanda: matches.filter(({ job }) => shelfOf(job) !== "remote").length, best: matches.slice(0, 3) };
}

const HOUR = 3_600_000;

/**
 * Whether this person may be emailed now. Crawls run every six hours and after every deploy, so without this someone
 * could get several emails a day. The windows are a little short of a day and a week so a slightly early crawl counts.
 */
export function alertDue(person: Pick<SubscriberRecord, "prefs" | "lastAlertAt">, now = Date.now()) {
  const prefs = readPrefs(person.prefs);
  if (prefs.pausedUntil && Date.parse(prefs.pausedUntil) > now) return false;
  if (!person.lastAlertAt) return true;
  return now - Date.parse(person.lastAlertAt) >= (prefs.frequency === "weekly" ? 6.5 * 24 * HOUR : 20 * HOUR);
}

/** People whose email is being put together, so a sign-up and a crawl at the same moment cannot both send one. */
const sending = new Set<number>();

async function alertPerson(person: SubscriberRecord, roles: NewRoles): Promise<AlertResult> {
  if (sending.has(person.id)) return NOTHING;
  sending.add(person.id);
  try {
    return await recordAndSend(person, await unseenMatches(person, roles));
  } finally {
    sending.delete(person.id);
  }
}

/** The first email after signing up. Someone signing up again the same day waits like everyone else. */
export async function matchSubscriber(subscriberId: number): Promise<AlertResult> {
  // Without the record of what was already emailed, a returning person could get the same roles again.
  await restoreStudyRecords();
  if (!sentHistoryRestored()) return NOTHING;
  const person = db.select().from(subscribers).where(eq(subscribers.id, subscriberId)).get();
  if (!person || person.unsubscribedAt || !alertDue(person)) return NOTHING;
  return alertPerson(person, await newRoles());
}

/**
 * Emails each subscribed person the new roles that fit them, as often as they asked for: at most once a day, or once a
 * week. Run after each crawl; roles found between two emails wait for the next one.
 */
export async function notifyMatches() {
  if (!mailConfigured()) return "";
  const people = db
    .select()
    .from(subscribers)
    .where(isNull(subscribers.unsubscribedAt))
    .all()
    .filter((person) => alertDue(person));
  if (people.length === 0) return "";
  const roles = await newRoles();
  let sent = 0;
  let emails = 0;
  for (const person of people) {
    const result = await alertPerson(person, roles);
    sent += result.sent;
    if (result.sent > 0) emails += 1;
  }
  if (sent === 0) return "";
  return `Alerts: ${sent} matching role${sent === 1 ? "" : "s"} sent in ${emails} email${emails === 1 ? "" : "s"}`;
}
