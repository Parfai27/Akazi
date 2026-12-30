import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";

// A fake mail hook and record store behind MAIL_HOOK_URL, and a throwaway folder for the local database.
const sentMail: { to: string; html: string; text: string }[] = [];
const records = new Map<string, Map<string, string>>();
const files = new Map<string, string>();
let storeFails = false;
let mailRefuses = false;

function reply(text: string) {
  return new Response(text, { status: 200 });
}

const realFetch = globalThis.fetch;
const realCwd = process.cwd();
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "akazi-unsubscribe-"));
let alerts: typeof import("./alerts");
let links: typeof import("./unsubscribe");
let database: typeof import("../db");
let schema: typeof import("../db/schema");

before(async () => {
  process.env.MAIL_HOOK_URL = "https://hook.test/exec";
  process.env.MAIL_HOOK_SECRET = "test-secret";
  process.env.UNSUBSCRIBE_SECRET = "unsubscribe-test-secret";
  process.env.SITE_URL = "https://akazi.test";
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, string>;
    if (body.to) {
      if (mailRefuses) return reply("error: quota");
      sentMail.push({ to: body.to, html: body.html, text: body.text });
      return reply("ok");
    }
    if (body.kind === "record") {
      const bucket = records.get(body.bucket) ?? new Map<string, string>();
      bucket.set(body.key, body.payload);
      records.set(body.bucket, bucket);
      return reply("ok");
    }
    if (body.kind === "records") {
      const rows = [...(records.get(body.bucket) ?? new Map<string, string>())].map(([key, payload]) =>
        Buffer.from(JSON.stringify({ key, payload })).toString("base64"),
      );
      return reply(["ok", ...rows].join("\n"));
    }
    if (body.kind === "cv-read") {
      const data = files.get(body.email);
      return reply(data === undefined ? "no" : `ok\nstored\nname\nmime\n${data}`);
    }
    if (body.kind === "cv") {
      if (storeFails) return reply("no");
      files.set(body.email, body.data);
      return reply("ok stored");
    }
    return reply("ok");
  }) as typeof fetch;
  process.chdir(scratch);
  database = await import("../db");
  schema = await import("../db/schema");
  alerts = await import("./alerts");
  links = await import("./unsubscribe");
});

after(() => {
  (globalThis as { sqlite?: { close(): void } }).sqlite?.close();
  globalThis.fetch = realFetch;
  process.chdir(realCwd);
  try {
    fs.rmSync(scratch, { recursive: true, force: true });
  } catch {
    // Windows sometimes keeps the closed database locked; the system clears its temporary folder later.
  }
});

function addRole(externalId: string, title: string, sourceId = "test", postedAt = new Date().toISOString()) {
  const now = new Date().toISOString();
  database.db
    .insert(schema.jobs)
    .values({
      sourceId,
      externalId,
      publicId: `${sourceId}${externalId}`.padEnd(16, "0"),
      title,
      company: "Test Co",
      location: "Kigali, Rwanda",
      workMode: "onsite",
      place: "kigali",
      description: "",
      applyUrl: "https://example.test/apply",
      sourceUrl: "https://example.test/apply",
      postedAt,
      firstSeenAt: now,
      lastSeenAt: now,
      isActive: true,
      isNew: true,
    })
    .run();
}

function addPerson(email: string, unsubscribedAt: string | null = null) {
  const now = new Date().toISOString();
  database.db
    .insert(schema.subscribers)
    .values({ name: email.split("@")[0], email, studies: "Software engineering", cvText: "", consentAt: now, createdAt: now, updatedAt: now, unsubscribedAt })
    .run();
}

function lastEmailWas(email: string, hoursAgo: number) {
  database
    .sqlite()
    .prepare("UPDATE subscribers SET last_alert_at = ? WHERE email = ?")
    .run(new Date(Date.now() - hoursAgo * 3_600_000).toISOString(), email);
}

function linkIn(html: string) {
  const match = html.match(/href="(https:\/\/akazi\.test\/alerts\/unsubscribe\?[^"]+)"/);
  assert.ok(match, "the email has an unsubscribe link");
  return new URL(match[1].replaceAll("&amp;", "&"));
}

describe("alerts and unsubscribing", () => {
  it("emails a matching role once, only to people still subscribed, with a working unsubscribe link", async () => {
    addRole("1", "Software Engineer");
    addPerson("stays@x.rw");
    addPerson("left@x.rw", new Date().toISOString());

    await alerts.notifyMatches();
    assert.deepEqual(sentMail.map((mail) => mail.to), ["stays@x.rw"]);
    assert.match(sentMail[0].text, /Stop these emails:\nhttps:\/\/akazi\.test\/alerts\/unsubscribe\?/);

    const link = linkIn(sentMail[0].html);
    assert.equal(links.readUnsubscribeLink(link.searchParams.get("e") ?? "", link.searchParams.get("t") ?? ""), "stays@x.rw");

    await alerts.notifyMatches();
    assert.equal(sentMail.length, 1, "the same role is not sent twice");
  });

  it("holds a new role until a day has passed, even after a restart, and sends nothing after unsubscribing", async () => {
    addRole("2", "Senior Software Engineer");
    await alerts.notifyMatches();
    assert.equal(sentMail.length, 1, "no second email the same day");

    const file = JSON.parse(Buffer.from(files.get("alert-sent") ?? "", "base64").toString("utf8")) as { last?: Record<string, string> };
    assert.ok(file.last?.["stays@x.rw"], "the time of the last email is kept where it survives a deploy");

    lastEmailWas("stays@x.rw", 25);
    await alerts.notifyMatches();
    assert.equal(sentMail.length, 2);
    assert.match(sentMail[1].html, /Senior Software Engineer/);
    assert.match(sentMail[1].html, /alerts\/manage\?/, "the email links to the preferences page");

    assert.equal(await links.unsubscribe("stays@x.rw", "I found a job: thanks"), true);
    const person = database.db.select().from(schema.subscribers).all().find((row) => row.email === "stays@x.rw");
    assert.ok(person?.unsubscribedAt);
    assert.equal(person?.unsubscribeReason, "I found a job: thanks");
    const kept = JSON.parse(records.get("subscriber")?.get("stays@x.rw") ?? "{}") as { unsubscribedAt?: string; unsubscribeReason?: string };
    assert.ok(kept.unsubscribedAt, "the unsubscribe is saved where it survives a deploy");
    assert.equal(kept.unsubscribeReason, "I found a job: thanks");

    lastEmailWas("stays@x.rw", 25);
    addRole("3", "Software Engineering Intern");
    await alerts.notifyMatches();
    assert.equal(sentMail.length, 2, "no email after unsubscribing");
  });

  it("keeps to one email a week and to a pause when asked", () => {
    const hours = (count: number) => new Date(Date.now() - count * 3_600_000).toISOString();
    const weekly = JSON.stringify({ frequency: "weekly" });
    assert.equal(alerts.alertDue({ prefs: "", lastAlertAt: null }), true);
    assert.equal(alerts.alertDue({ prefs: "", lastAlertAt: hours(6) }), false);
    assert.equal(alerts.alertDue({ prefs: "", lastAlertAt: hours(24) }), true);
    assert.equal(alerts.alertDue({ prefs: weekly, lastAlertAt: hours(72) }), false);
    assert.equal(alerts.alertDue({ prefs: weekly, lastAlertAt: hours(24 * 7) }), true);
    const pausedUntil = new Date(Date.now() + 86_400_000).toISOString();
    assert.equal(alerts.alertDue({ prefs: JSON.stringify({ pausedUntil }), lastAlertAt: null }), false);
  });

  it("lets someone choose a weekly email instead of leaving, and keeps the choice", async () => {
    addPerson("weekly@x.rw");
    assert.equal(await links.softenAlerts("weekly@x.rw", "weekly"), true);
    const kept = JSON.parse(records.get("subscriber")?.get("weekly@x.rw") ?? "{}") as { prefs?: string; unsubscribedAt?: string | null };
    assert.equal(JSON.parse(kept.prefs ?? "{}").frequency, "weekly");
    assert.equal(kept.unsubscribedAt, null);
  });

  it("does not send the same opening again when it arrives from another source", async () => {
    addPerson("copies@x.rw");
    const id = database.db.select().from(schema.subscribers).all().find((row) => row.email === "copies@x.rw")!.id;
    await alerts.matchSubscriber(id);
    const before = sentMail.length;
    addRole("1-again", "Software Engineer", "other-board");
    lastEmailWas("copies@x.rw", 25);
    await alerts.matchSubscriber(id);
    assert.equal(sentMail.length, before);
  });

  it("does not send an opening again after it closed and was posted anew", async () => {
    addPerson("reposted@x.rw");
    addRole("post-1", "Software Developer");
    const id = database.db.select().from(schema.subscribers).all().find((row) => row.email === "reposted@x.rw")!.id;
    await alerts.matchSubscriber(id);
    const before = sentMail.length;
    assert.match(sentMail[before - 1].html, /Software Developer/);
    database.sqlite().prepare("DELETE FROM notifications").run();
    database.sqlite().prepare("DELETE FROM jobs WHERE external_id = 'post-1'").run();
    addRole("post-2", "Software Developer");
    lastEmailWas("reposted@x.rw", 25);
    await alerts.matchSubscriber(id);
    assert.ok(!sentMail.slice(before).some((mail) => mail.html.includes("Software Developer")));
  });

  it("leaves out roles that are not new", async () => {
    addPerson("fresh@x.rw");
    addRole("old", "Database Administrator", "test", new Date(Date.now() - 20 * 86_400_000).toISOString());
    const id = database.db.select().from(schema.subscribers).all().find((row) => row.email === "fresh@x.rw")!.id;
    await alerts.matchSubscriber(id);
    assert.ok(!sentMail.some((mail) => mail.html.includes("Database Administrator")));
  });

  it("sends nothing when the roles cannot be written down first, and tries again after a refusal", async () => {
    addPerson("careful@x.rw");
    assert.equal(await links.softenAlerts("careful@x.rw", "weekly"), true);
    const id = database.db.select().from(schema.subscribers).all().find((row) => row.email === "careful@x.rw")!.id;
    const before = sentMail.length;
    storeFails = true;
    assert.equal((await alerts.matchSubscriber(id)).sent, 0);
    assert.equal(sentMail.length, before);
    storeFails = false;
    mailRefuses = true;
    assert.equal((await alerts.matchSubscriber(id)).failed, true);
    mailRefuses = false;
    assert.ok((await alerts.matchSubscriber(id)).sent > 0, "a refused email is sent later");
  });

  it("refuses links that were changed or made for someone else", () => {
    const link = new URL(links.unsubscribeLink("https://akazi.test", "a@x.rw"));
    const who = link.searchParams.get("e") ?? "";
    const token = link.searchParams.get("t") ?? "";
    assert.equal(links.readUnsubscribeLink(who, token), "a@x.rw");
    assert.equal(links.readUnsubscribeLink(Buffer.from("b@x.rw").toString("base64url"), token), null);
    assert.equal(links.readUnsubscribeLink(who, `${token.slice(0, -1)}x`), null);
    assert.equal(links.readUnsubscribeLink(who, ""), null);
  });

  it("still accepts links signed before UNSUBSCRIBE_SECRET was set", () => {
    const saved = process.env.UNSUBSCRIBE_SECRET;
    delete process.env.UNSUBSCRIBE_SECRET;
    const early = new URL(links.unsubscribeLink("https://akazi.test", "a@x.rw"));
    process.env.UNSUBSCRIBE_SECRET = saved;
    assert.equal(links.readUnsubscribeLink(early.searchParams.get("e") ?? "", early.searchParams.get("t") ?? ""), "a@x.rw");
  });
});
