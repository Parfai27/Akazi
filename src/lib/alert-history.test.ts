import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";

// A fake record store behind MAIL_HOOK_URL, and a throwaway folder for the local database.
const files = new Map<string, string>();
let fileReadsFail = false;
let writes = 0;

function reply(text: string) {
  return new Response(text, { status: 200 });
}

const realFetch = globalThis.fetch;
const realCwd = process.cwd();
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "akazi-alert-history-"));
let records: typeof import("./record-log");

before(async () => {
  process.env.MAIL_HOOK_URL = "https://hook.test/exec";
  process.env.MAIL_HOOK_SECRET = "test-secret";
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, string>;
    if (body.kind === "records") return reply("ok\n");
    if (body.kind === "cv-read") {
      if (fileReadsFail) return new Response("busy", { status: 500 });
      const data = files.get(body.email);
      return reply(data === undefined ? "no" : `ok\nstored\nname\nmime\n${data}`);
    }
    if (body.kind === "cv") {
      writes += 1;
      files.set(body.email, body.data);
      return reply("ok stored");
    }
    return reply("ok");
  }) as typeof fetch;
  process.chdir(scratch);
  records = await import("./record-log");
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

beforeEach(() => {
  files.clear();
  fileReadsFail = false;
  writes = 0;
});

function stored() {
  const data = files.get("alert-sent");
  return data === undefined ? null : (JSON.parse(Buffer.from(data, "base64").toString("utf8")) as { sent: Record<string, string[]> });
}

describe("roles already emailed", () => {
  it("adds to a person's list and keeps everyone else's", async () => {
    files.set("alert-sent", Buffer.from(JSON.stringify({ sent: { "b@x.rw": ["s\t1"], "a@x.rw": ["s\t2"] } })).toString("base64"));
    assert.equal(await records.rememberSent("A@x.rw", ["s\t3", "s\t2"]), true);
    assert.deepEqual(stored()?.sent, { "b@x.rw": ["s\t1"], "a@x.rw": ["s\t2", "s\t3"] });
  });

  it("keeps far more than the old 400-role cut", async () => {
    const keys = Array.from({ length: 3000 }, (_, index) => `micro1\t${index}`);
    assert.equal(await records.rememberSent("a@x.rw", keys), true);
    assert.equal(stored()?.sent["a@x.rw"].length, 3000);
  });

  it("does not write over the file when it cannot be read", async () => {
    files.set("alert-sent", Buffer.from(JSON.stringify({ sent: { "b@x.rw": ["s\t1"] } })).toString("base64"));
    fileReadsFail = true;
    assert.equal(await records.rememberSent("a@x.rw", ["s\t3"]), false);
    assert.equal(writes, 0);
  });

  it("reports the history as missing when the file cannot be read, so a build sends nothing", async () => {
    fileReadsFail = true;
    await records.restoreStudyRecords();
    assert.equal(records.sentHistoryRestored(), false);
  });
});
