import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db } from "../db";
import { jobs, notifications, subscribers, type JobRecord, type SubscriberRecord } from "../db/schema";
import { matchesProfile } from "./match";
import { deadlineOpen } from "./organize";
import { rememberMail, rememberSent } from "./record-log";
import { unsubscribeLink } from "./unsubscribe";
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

function subjectLine(openings: JobRecord[]) {
  const opening = openings[0];
  if (openings.length === 1 && opening) return `${opening.title} at ${opening.company}`;
  return `${openings.length} roles that match your studies`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function alertIntro(count: number) {
  return count === 1
    ? "This opening on Akazi matches what you studied or your CV."
    : `These ${count} openings on Akazi match what you studied or your CV.`;
}

const EMAIL_ROLE_LIMIT = 12;

function alertMessage(person: Pick<SubscriberRecord, "name" | "email">, openings: JobRecord[], more = 0) {
  const home = siteUrl();
  const intro = alertIntro(openings.length);
  const stop = "You get these notes because you signed up for Akazi email alerts.";
  const leave = unsubscribeLink(home, person.email);
  const roles = openings.map((job) => {
    const where = [job.location || "Location not listed", job.workMode === "remote" ? "Remote" : job.workMode === "hybrid" ? "Hybrid" : ""]
      .filter(Boolean)
      .join(", ");
    return {
      line: `${job.title} at ${job.company}. ${where}. ${deadlineLabel(job.deadlineAt)}.`,
      href: `${home}/jobs/${job.publicId}`,
    };
  });
  const text = [
    `Hello ${person.name},`,
    "",
    intro,
    "",
    roles.map((role) => `${role.line}\n${role.href}`).join("\n\n"),
    "",
    stop,
    "",
    more > 0 ? `${more} more matching roles are on Akazi.` : "",
    more > 0 ? home : "",
    "Akazi",
    home,
    "",
    "Stop these emails:",
    leave,
  ].filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#ffffff;color:#171a21;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:24px;">
    <p style="margin:0 0 16px;">Hello ${escapeHtml(person.name)},</p>
    <p style="margin:0 0 16px;">${escapeHtml(intro)}</p>
    ${roles
      .map(
        (role) =>
          `<p style="margin:0 0 16px;">${escapeHtml(role.line)}<br /><a href="${role.href}" style="color:#1e6b58;">${escapeHtml(role.href)}</a></p>`,
      )
      .join("")}
    ${more > 0 ? `<p style="margin:0 0 16px;">${more} more matching roles are on Akazi.</p>` : ""}
    <p style="margin:0 0 16px;">${escapeHtml(stop)}</p>
    <p style="margin:0;">Akazi<br /><a href="${home}" style="color:#1e6b58;">${escapeHtml(home)}</a></p>
    <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e3e6e1;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:20px;color:#5f6b66;">Don't want these emails? <a href="${leave}" style="color:#5f6b66;text-decoration:underline;">Unsubscribe</a></p>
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
      await deliver(person.email, subjectLine(listed), message.text, message.html, message.unsubscribe);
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
  if (status === "sent") await rememberAlerted(person);
  return { matched: openings.length, sent, queued };
}

async function rememberAlerted(person: SubscriberRecord) {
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
  );
}

function unseenMatches(person: SubscriberRecord, candidates: JobRecord[]) {
  if (candidates.length === 0) return [];
  const already = new Set(
    db
      .select({ jobId: notifications.jobId })
      .from(notifications)
      .where(
        and(
          eq(notifications.subscriberId, person.id),
          ne(notifications.status, "failed"),
          inArray(
            notifications.jobId,
            candidates.map((job) => job.id),
          ),
        ),
      )
      .all()
      .map((row) => row.jobId),
  );
  return candidates.filter(
    (job) => !already.has(job.id) && matchesProfile(job, person.studies, person.cvText),
  );
}

function openRoles() {
  return db
    .select()
    .from(jobs)
    .where(eq(jobs.isActive, true))
    .all()
    .filter((job) => deadlineOpen(job.deadlineAt));
}

export async function matchSubscriber(subscriberId: number): Promise<AlertResult> {
  const person = db.select().from(subscribers).where(eq(subscribers.id, subscriberId)).get();
  if (!person || person.unsubscribedAt) return { matched: 0, sent: 0, queued: 0 };
  return recordAndSend(person, unseenMatches(person, openRoles()));
}

/**
 * Emails each subscribed person every open role that matches them and that they were not sent before. Run after each
 * crawl, so a role goes out once, soon after it is found, whichever crawl found it.
 */
export async function notifyMatches() {
  await flushQueuedAlerts();
  const openings = openRoles();
  const people = db.select().from(subscribers).where(isNull(subscribers.unsubscribedAt)).all();
  if (people.length === 0 || openings.length === 0) return "";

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
      await deliver(person.email, subjectLine(listed), message.text, message.html, message.unsubscribe);
      db.update(notifications)
        .set({ status: "sent", detail: null })
        .where(and(eq(notifications.subscriberId, subscriberId), eq(notifications.status, "queued")))
        .run();
      const sample = listed[0] ?? openings[0];
      if (sample) await rememberKept(person, sample, "sent", openings.length > 1 ? `${openings.length} roles in this note` : "", new Date().toISOString());
      await rememberAlerted(person);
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
