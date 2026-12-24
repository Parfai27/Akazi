import assert from "node:assert/strict";
import test from "node:test";
import { fromFailedToolCall, groqJson } from "./groq";

function refused(failedGeneration: string) {
  return JSON.stringify({
    error: {
      message: "Tool choice is none, but model called a tool",
      type: "invalid_request_error",
      code: "tool_use_failed",
      failed_generation: failedGeneration,
    },
  });
}

test("reads the answer out of a refused tool call", () => {
  const text = refused(JSON.stringify({ name: "chat_reply", arguments: { reply: "No tourism roles right now.", job_ids: [] } }));
  assert.deepEqual(fromFailedToolCall(text), { reply: "No tourism roles right now.", job_ids: [] });
});

test("reads arguments sent as text", () => {
  const text = refused(JSON.stringify({ name: "chat_reply", arguments: JSON.stringify({ reply: "Hi", job_ids: ["a"] }) }));
  assert.deepEqual(fromFailedToolCall(text), { reply: "Hi", job_ids: ["a"] });
});

test("gives up on a cut-off or unrelated error", () => {
  assert.equal(fromFailedToolCall(refused('{"name": "chat_reply", "arguments": {"reply": "I’m not')), null);
  assert.equal(fromFailedToolCall(JSON.stringify({ error: { code: "rate_limit_exceeded" } })), null);
  assert.equal(fromFailedToolCall("not json"), null);
});

/** Runs one AI request against prepared replies and says how many times the AI was asked. */
async function ask(t: test.TestContext, replies: { status: number; body: unknown }[]) {
  const key = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = "test";
  t.after(() => {
    if (key === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = key;
  });
  t.mock.method(console, "error", () => {});
  let asked = 0;
  t.mock.method(globalThis, "fetch", async () => {
    const reply = replies[asked];
    asked += 1;
    return new Response(JSON.stringify(reply.body), { status: reply.status });
  });
  const answer = await groqJson([{ role: "user", content: "Hi" }], { name: "job_summary", schema: {} });
  return { answer, asked };
}

const incomplete = { status: 400, body: { error: { code: "json_validate_failed", failed_generation: "" } } };
const complete = { status: 200, body: { choices: [{ message: { content: '{"summary":"A role."}' } }] } };

test("asks once more when the answer left out a required part", async (t) => {
  assert.deepEqual(await ask(t, [incomplete, complete]), { answer: { summary: "A role." }, asked: 2 });
});

test("gives up after two incomplete answers", async (t) => {
  assert.deepEqual(await ask(t, [incomplete, incomplete, complete]), { answer: null, asked: 2 });
});

test("does not ask again after another kind of error", async (t) => {
  assert.deepEqual(await ask(t, [{ status: 429, body: { error: { code: "rate_limit_exceeded" } } }, complete]), { answer: null, asked: 1 });
});
