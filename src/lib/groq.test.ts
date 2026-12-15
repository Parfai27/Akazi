import assert from "node:assert/strict";
import test from "node:test";
import { fromFailedToolCall } from "./groq";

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
