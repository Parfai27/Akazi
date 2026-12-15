import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { presentMail, type MailRow } from "./mail-rows";

function row(status: string, detail: string, createdAt = "2026-12-15T10:00:00.000Z"): MailRow {
  return { id: 1, name: "A", email: "a@x.rw", title: "Role", status, detail, createdAt };
}

describe("staff mail log", () => {
  it("shows no failure text on a sent email that listed one role", () => {
    const { rows, summary } = presentMail([row("sent", "")]);
    assert.equal(rows[0].detail, "");
    assert.deepEqual(summary, { sent: 1, queued: 0, failed: 0 });
  });

  it("keeps the role count on a sent email that listed several", () => {
    assert.equal(presentMail([row("sent", "3 roles in this note")]).rows[0].detail, "3 roles in this note");
  });

  it("explains a failed email that kept no reason, and keeps a reason it did keep", () => {
    assert.equal(presentMail([row("failed", "")]).rows[0].detail, "The mail service could not send this note.");
    assert.equal(presentMail([row("failed", "error")]).rows[0].detail, "The mail service could not send this note.");
    assert.equal(presentMail([row("failed", "Mailbox full")]).rows[0].detail, "Mailbox full");
  });
});
