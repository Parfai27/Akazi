import { and, eq, getTableColumns, inArray, isNull, ne } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db } from "../db";
import { jobs, notifications, subscribers, type JobRecord, type SubscriberRecord } from "../db/schema";
import { describePrefs, kindsFromStudies, readPrefs, wantedKinds } from "./alert-prefs";
import { duplicateOf } from "./duplicates";
import { matchScore } from "./match";
import { compareOpenings, deadlineOpen, functionPhrase, shelfOf } from "./organize";
import { rememberMail, rememberSent } from "./record-log";
import { manageLink, unsubscribeLink } from "./unsubscribe";
import { deadlineLabel } from "./url";

export type AlertResult = {
  matched: number;
  sent: number;
  queued: number;
};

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
    throw new Error(reply.replace(/\s+/g, " ").slice(0, 180) || "The alert email could not be sent.");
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

function subjectLine(openings: JobRecord[], total: number) {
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

/** Few enough to read in a minute. The rest wait on Akazi. */
const EMAIL_ROLE_LIMIT = 8;

/** Why the person gets these roles, in words they will recognise. */
function alertReason(person: Pick<SubscriberRecord, "studies" | "cvText" | "prefs">) {
  const prefs = readPrefs(person.prefs);
  const studied = kindsFromStudies(person.studies);
  // Kinds that go beyond the studies were the person's own pick, so those are named instead.
  if (person.studies.trim() && prefs.kinds.every((kind) => studied.includes(kind))) return `picked because you studied ${person.studies.trim().replace(/\s+/g, " ").slice(0, 80)}`;
  const kinds = wantedKinds(prefs, person.studies, person.cvText).slice(0, 3).map(functionPhrase);
  if (kinds.length === 0) return "picked from what you told us";
  return `picked for ${kinds.join(", ")}`;
}

type AlertPerson = Pick<SubscriberRecord, "name" | "email" | "studies" | "cvText" | "prefs">;

function alertMessage(person: AlertPerson, openings: JobRecord[], more = 0) {
  const home = siteUrl();
  const total = openings.length + more;
  const prefs = readPrefs(person.prefs);
  const reason = alertReason(person);
  const heading = total === 1 ? "1 new role for you" : `${total} new roles for you`;
  const often = prefs.frequency === "weekly" ? "You get this email once a week." : "You get at most one of these emails a day.";
  const leave = unsubscribeLink(home, person.email);
  const manage = manageLink(home, person.email);
  const roles = openings.map((job) => {
    const mode = job.workMode === "remote" ? "Remote" : job.workMode === "hybrid" ? "Hybrid" : "";
    const place = job.location || "Location not listed";
    const where = [place, mode && !place.toLowerCase().includes(mode.toLowerCase()) ? mode : ""].filter(Boolean).join(", ");
    return { title: job.title, company: job.company, where, deadline: deadlineLabel(job.deadlineAt), href: `${home}/jobs/${job.publicId}` };
  });

  const text = [
    `Hello ${person.name},`,
    "",
    `${heading}, ${reason}.`,
    "",
    roles.map((role) => `${role.title} at ${role.company}\n${role.where}. ${role.deadline}.\n${role.href}`).join("\n\n"),
    "",
    more > 0 ? `${more} more on Akazi: ${home}` : "",
    "",
    `${often} Your alerts: ${describePrefs(prefs, wantedKinds(prefs, person.studies, person.cvText))}.`,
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
          <p style="margin:8px 0 0;font-size:15px;line-height:22px;color:#d6e8e0;">Hello ${escapeHtml(person.name)}. These were ${escapeHtml(reason)}.</p>
        </td></tr>
        ${roles
          .map(
            (role) => `<tr><td style="padding:20px 24px;border-bottom:1px solid #e4eae7;">
          <a href="${role.href}" style="font-size:17px;line-height:24px;font-weight:700;color:#171a21;text-decoration:none;">${escapeHtml(role.title)}</a>
          <p style="margin:4px 0 0;font-size:14px;line-height:20px;font-weight:600;color:#1e6b58;">${escapeHtml(role.company)}</p>
          <p style="margin:4px 0 12px;font-size:14px;line-height:20px;color:#5b6762;">${escapeHtml(role.where)}<br />${escapeHtml(role.deadline)}</p>
          <a href="${role.href}" style="display:inline-block;padding:10px 18px;border-radius:12px;background:#1e6b58;color:#ffffff;font-size:14px;line-height:20px;font-weight:700;text-decoration:none;">See this role</a>
        </td></tr>`,
          )
          .join("")}
        ${more > 0 ? `<tr><td style="padding:20px 24px;border-bottom:1px solid #e4eae7;font-size:15px;line-height:22px;"><a href="${home}" style="color:#1e6b58;font-weight:700;">${more} more on Akazi</a></td></tr>` : ""}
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

async function recordAndSend(person: SubscriberRecord, openings: JobRecord[]): Promise<AlertResult> {
  if (openings.length === 0) return { matched: 0, sent: 0, queued: 0 };
  const now = new Date().toISOString();
  const ready = mailConfigured();
  const listed = openings.slice(0, EMAIL_ROLE_LIMIT);
  const more = openings.length - listed.length;
  let sent = 0;
  let queued = 0;

  if (ready) {
    try {
      const message = alertMessage(person, listed, more);
      await deliver(person.email, subjectLine(listed, openings.length), message.text, message.html, message.unsubscribe);
      sent = openings.length;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      const reason = detail === "error" ? "The mail service could not send this note." : detail;
      for (const job of openings) remember(person.id, job.id, "failed", reason.slice(0, 300), now);
      const sample = listed[0] ?? openings[0];
      if (sample) await rememberKept(person, sample, "failed", reason.slice(0, 300), now);
      return { matched: openings.length, sent: 0, queued: 0 };
    }
  } else {
    queued = openings.length;
  }

  const status = ready ? "sent" : "queued";
  for (const job of openings) remember(person.id, job.id, status, null, now);
  const sample = listed[0] ?? openings[0];
  if (sample) await rememberKept(person, sample, status, openings.length > 1 ? `${openings.length} roles in this note` : "", now);
  if (status === "sent") {
    db.update(subscribers).set({ lastAlertAt: now }).where(eq(subscribers.id, person.id)).run();
    await rememberAlerted(person, now);
  }
  return { matched: openings.length, sent, queued };
}

async function rememberAlerted(person: SubscriberRecord, at: string) {
  const rows = db
    .select({ sourceId: jobs.sourceId, externalId: jobs.externalId })
    .from(notifications)
    .innerJoin(jobs, eq(jobs.id, notifications.jobId))
    .where(and(eq(notifications.subscriberId, person.id), eq(notifications.status, "sent")))
    .all();
  // Only adds to the kept list: roles from a page that failed to load this run stay on it and are not sent again.
  await rememberSent(
    person.email,
    rows.map((row) => `${row.sourceId}\t${row.externalId}`),
    at,
  );
}

type OpenRoles = {
  /** One posting per opening, without descriptions, which matching does not read. */
  listed: JobRecord[];
  /** Every other posting of an opening, by the id of the one listed. */
  copies: Map<number, number[]>;
};

function openRoles(): OpenRoles {
  const { description, ...columns } = getTableColumns(jobs);
  void description;
  const open = db
    .select(columns)
    .from(jobs)
    .where(eq(jobs.isActive, true))
    .all()
    .filter((job) => deadlineOpen(job.deadlineAt))
    .map((job) => ({ ...job, description: "" }));
  const repeats = duplicateOf(open);
  const idOf = new Map(open.map((job) => [job.publicId, job.id]));
  const copies = new Map<number, number[]>();
  for (const [repeat, shown] of repeats) {
    const id = idOf.get(shown);
    const copy = idOf.get(repeat);
    if (id !== undefined && copy !== undefined) copies.set(id, [...(copies.get(id) ?? []), copy]);
  }
  // One employer sometimes posts the same job twice on its own board; to a reader those are one role too.
  const listed: JobRecord[] = [];
  const firstOf = new Map<string, number>();
  for (const job of open) {
    if (repeats.has(job.publicId)) continue;
    const key = [job.company, job.title, job.location].join("\n").toLowerCase();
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

/** Roles that fit this person and that they were not sent before, in any copy, best first. */
function unseenMatches(person: SubscriberRecord, roles: OpenRoles) {
  const already = new Set(
    db
      .select({ jobId: notifications.jobId })
      .from(notifications)
      .where(and(eq(notifications.subscriberId, person.id), ne(notifications.status, "failed")))
      .all()
      .map((row) => row.jobId),
  );
  // Someone who has had alerts before hears only about recent roles, not a backlog of old ones after a change here.
  const oldest = already.size > 0 ? Date.now() - 14 * 24 * HOUR : 0;
  return rankRoles(
    roles.listed.filter(
      (job) =>
        !already.has(job.id) &&
        !(roles.copies.get(job.id) ?? []).some((id) => already.has(id)) &&
        !(job.postedAt && Date.parse(job.postedAt) < oldest),
    ),
    person,
  );
}

function rankRoles(list: JobRecord[], person: Pick<SubscriberRecord, "studies" | "cvText" | "prefs">) {
  return list
    .map((job) => ({ job, score: matchScore(job, person) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || compareOpenings(a.job, b.job))
    .map((item) => item.job);
}

let previewRoles: { at: number; roles: JobRecord[] } | null = null;

/** What someone would get with these answers, for showing on the sign-up page. The role list is reused for a minute. */
export function previewMatches(person: { studies: string; cvText?: string; prefs: string }) {
  if (!previewRoles || Date.now() - previewRoles.at > 60_000) previewRoles = { at: Date.now(), roles: openRoles().listed };
  const matches = rankRoles(previewRoles.roles, { ...person, cvText: person.cvText ?? "" });
  return { total: matches.length, inRwanda: matches.filter((job) => shelfOf(job) !== "remote").length, best: matches.slice(0, 3) };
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

export async function matchSubscriber(subscriberId: number): Promise<AlertResult> {
  const person = db.select().from(subscribers).where(eq(subscribers.id, subscriberId)).get();
  if (!person || person.unsubscribedAt) return { matched: 0, sent: 0, queued: 0 };
  return recordAndSend(person, unseenMatches(person, openRoles()));
}

/**
 * Emails each subscribed person the open roles that fit them and that they were not sent before, as often as they
 * asked for: at most once a day, or once a week. Run after each crawl; roles found between two emails wait for the
 * next one.
 */
export async function notifyMatches() {
  await flushQueuedAlerts();
  const openings = openRoles();
  const people = db
    .select()
    .from(subscribers)
    .where(isNull(subscribers.unsubscribedAt))
    .all()
    .filter((person) => alertDue(person));
  if (people.length === 0 || openings.listed.length === 0) return "";

  let sent = 0;
  let queued = 0;
  let emails = 0;
  for (const person of people) {
    const result = await recordAndSend(person, unseenMatches(person, openings));
    sent += result.sent;
    queued += result.queued;
    if (result.sent > 0) emails += 1;
  }
  if (sent === 0 && queued === 0) return "";
  if (!mailConfigured()) return `Alerts: ${queued} match${queued === 1 ? "" : "es"} queued until SMTP is configured`;
  return `Alerts: ${sent} matching role${sent === 1 ? "" : "s"} sent in ${emails} email${emails === 1 ? "" : "s"}`;
}

export async function flushQueuedAlerts() {
  if (!mailConfigured()) return;
  const queued = db.select().from(notifications).where(eq(notifications.status, "queued")).all();
  if (queued.length === 0) return;
  const byPerson = new Map<number, number[]>();
  for (const row of queued) {
    const list = byPerson.get(row.subscriberId) ?? [];
    list.push(row.jobId);
    byPerson.set(row.subscriberId, list);
  }
  for (const [subscriberId, jobIds] of byPerson) {
    const person = db.select().from(subscribers).where(eq(subscribers.id, subscriberId)).get();
    if (!person || person.unsubscribedAt) continue;
    const openings = db
      .select()
      .from(jobs)
      .where(inArray(jobs.id, jobIds))
      .all()
      .filter((job) => job.isActive && deadlineOpen(job.deadlineAt));
    if (openings.length === 0) continue;
    const listed = openings.slice(0, EMAIL_ROLE_LIMIT);
    const more = openings.length - listed.length;
    try {
      const message = alertMessage(person, listed, more);
      await deliver(person.email, subjectLine(listed, openings.length), message.text, message.html, message.unsubscribe);
      db.update(notifications)
        .set({ status: "sent", detail: null })
        .where(and(eq(notifications.subscriberId, subscriberId), eq(notifications.status, "queued")))
        .run();
      const sample = listed[0] ?? openings[0];
      if (sample) await rememberKept(person, sample, "sent", openings.length > 1 ? `${openings.length} roles in this note` : "", new Date().toISOString());
      const now = new Date().toISOString();
      db.update(subscribers).set({ lastAlertAt: now }).where(eq(subscribers.id, subscriberId)).run();
      await rememberAlerted(person, now);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      const reason = detail === "error" ? "The mail service could not send this note." : detail;
      db.update(notifications)
        .set({ status: "failed", detail: reason.slice(0, 300) })
        .where(and(eq(notifications.subscriberId, subscriberId), eq(notifications.status, "queued")))
        .run();
      const sample = listed[0] ?? openings[0];
      if (sample) await rememberKept(person, sample, "failed", reason.slice(0, 300), new Date().toISOString());
    }
  }
}
