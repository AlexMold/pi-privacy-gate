import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeWithheld, localModelFromEnv, ANALYZE_SYSTEM_PROMPT, diffMask } from "../src/analyze.ts";
import { put } from "../src/store.ts";

test("returns masked answer for a stored file", async () => {
  const key = put({ toolCallId: "t1", toolName: "read", content: "Account 4026-3181-1900-8877 balance $1200", categories: ["account_number"] });
  const complete = async (_ref: { provider: string; model: string }, _sys: string, user: string) => {
    assert.ok(user.includes("4026-3181-1900-8877")); // local model sees the raw content
    return "The account 4026-3181-1900-8877 has balance $1200.";
  };
  const rescan = async (text: string) => text.replace("4026-3181-1900-8877", "[REDACTED_ACCOUNT_NUMBER]");
  const res = await analyzeWithheld(key, "what is the balance?", complete, rescan);
  assert.ok(!res.isError);
  assert.equal(res.content, "The account [REDACTED_ACCOUNT_NUMBER] has balance $[REDACTED_verbatim].");
});

test("errors on unknown fileRef", async () => {
  const res = await analyzeWithheld("nope", "q", async () => "x", async (t) => t);
  assert.ok(res.isError);
  assert.ok(res.content.includes("nope"));
});

test("fail-closed when rescan cannot verify the answer (D-3)", async () => {
  const key = put({ toolCallId: "t2", toolName: "read", content: "secret", categories: ["secret"] });
  const res = await analyzeWithheld(key, "q", async () => "answer with PII", async () => { throw new Error("detector down"); });
  assert.ok(res.isError);
  assert.ok(res.content.includes("withheld"));
});

test("diffMask masks literal numbers echoed from the source (D-3 layer-1)", () => {
  const doc = "Invoice 5000, tax 690.";
  assert.equal(diffMask("The total is 5000.", doc), "The total is [REDACTED_verbatim].");
  assert.equal(diffMask("Tax was 690.", doc), "Tax was 690."); // 3 chars < MIN_NUM_RUN: left as-is
  assert.equal(diffMask("Invoiced 2024.", "Invoiced 2024."), "Invoiced [REDACTED_verbatim].");
});

test("diffMask leaves computed numbers absent from the source (known limit)", () => {
  const doc = "Invoice 5000, tax 690.";
  // 4310 is derived (5000 - 690): not in the doc, so no verbatim match
  assert.equal(diffMask("You keep 4310 after tax.", doc), "You keep 4310 after tax.");
});

test("diffMask ignores runs shorter than the minimum", () => {
  assert.equal(diffMask("Row 1 of 12", "Row 1 of 12"), "Row 1 of 12"); // "1" and "12" < 4 chars
  assert.equal(diffMask("Built 2024", "Built 2024"), "Built [REDACTED_verbatim]"); // 4 chars
});

test("env fallback defaults to ollama/qwen", () => {
  const ref = localModelFromEnv();
  assert.equal(ref.provider, "ollama");
  assert.equal(ref.model, "qwen2.5:3b");
});

test("system prompt instructs factual answers from the document only", () => {
  assert.ok(ANALYZE_SYSTEM_PROMPT.includes("from the document only"));
});

// ---------------------------------------------------------------- task 6 (tool-result-images): images
// Claims: D-6 (analyze refuses image entries unless the local model accepts images), D-3 (re-scan
// and layer-1 diff on the answer; D009: the diff runs on the text `content` only).
// Namespace import: before task 6, buildAnalyzeMessage is missing; each test then fails on its own
// (missing behaviour), not the whole file on a link error.
import * as analyzeModule from "../src/analyze.ts";
import { clearStore } from "../src/store.ts";
import type { ImageContent } from "@earendil-works/pi-ai";

const IMG_A: ImageContent = { type: "image", data: "iVBORw0KGgoAAAANSUhEUgAAAAE", mimeType: "image/png" };
const IMG_B: ImageContent = { type: "image", data: "/9j/4AAQSkZJRgABAQAAAQABAAD", mimeType: "image/jpeg" };
const REF = { provider: "ollama", model: "qwen-vl" };

/** fake local completion: records every call (images argument included) */
function recordingComplete(answer: string) {
  const calls: Array<{ ref: { provider: string; model: string }; user: string; images: unknown }> = [];
  const complete = async (ref: { provider: string; model: string }, _sys: string, user: string, images?: ImageContent[]) => {
    calls.push({ ref, user, images });
    return answer;
  };
  return { complete, calls };
}

/** fake resolver: fixed answer, records the call count */
function fakeResolver(answer: "yes" | "no" | "not_found") {
  const r = { calls: 0, resolve: async () => { r.calls++; return answer; } };
  return r;
}

test("D-6 scenario 'image-capable local model': the completion receives the image; answer is re-scanned (D-3)", async () => {
  clearStore();
  const key = put({ toolCallId: "i1", toolName: "screenshot", content: "", images: [IMG_A], categories: ["image"] });
  const { complete, calls } = recordingComplete("The screen shows daniels@meridiancap.com");
  const resolver = fakeResolver("yes");
  const rescan = async (t: string) => t.replace("daniels@meridiancap.com", "[REDACTED_PRIVATE_EMAIL]");
  const res = await analyzeWithheld(key, "what does it show?", complete, rescan, REF, resolver.resolve);
  assert.equal(res.isError, undefined);
  assert.equal(res.content, "The screen shows [REDACTED_PRIVATE_EMAIL]");
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].images, [IMG_A]);
  assert.equal(resolver.calls, 1);
});

test("D-6 D-3 scenario 'mixed entry': layer-1 diff masks the account run from the text content", async () => {
  clearStore();
  const key = put({ toolCallId: "i2", toolName: "read", content: "Account 4026318119008877 on file", images: [IMG_A], categories: ["image"] });
  const { complete, calls } = recordingComplete("The account is 4026318119008877.");
  const res = await analyzeWithheld(key, "which account?", complete, async (t) => t, REF, fakeResolver("yes").resolve);
  assert.equal(res.isError, undefined);
  assert.equal(res.content, "The account is [REDACTED_verbatim].");
  assert.ok(!res.content.includes("4026318119008877"));
  assert.deepEqual(calls[0].images, [IMG_A]);
  assert.ok(calls[0].user.includes("Account 4026318119008877 on file")); // text part still goes to the local model
});

test("D-6 scenario 'text-only local model': exact error, isError, completion called 0 times", async () => {
  clearStore();
  const key = put({ toolCallId: "i3", toolName: "screenshot", content: "", images: [IMG_A], categories: ["image"] });
  const { complete, calls } = recordingComplete("must not run");
  const res = await analyzeWithheld(key, "q", complete, async (t) => t, REF, fakeResolver("no").resolve);
  assert.equal(res.isError, true);
  assert.equal(res.content, "pi-privacy: local model ollama/qwen-vl does not accept images; this withheld result holds 1 image(s) and cannot be analyzed locally. Nothing was sent anywhere.");
  assert.equal(calls.length, 0);
});

test("D-6 scenario 'text-only local model' with two images: <N> = 2", async () => {
  clearStore();
  const key = put({ toolCallId: "i3b", toolName: "screenshot", content: "", images: [IMG_A, IMG_B], categories: ["image"] });
  const { complete, calls } = recordingComplete("must not run");
  const res = await analyzeWithheld(key, "q", complete, async (t) => t, REF, fakeResolver("no").resolve);
  assert.equal(res.content, "pi-privacy: local model ollama/qwen-vl does not accept images; this withheld result holds 2 image(s) and cannot be analyzed locally. Nothing was sent anywhere.");
  assert.equal(calls.length, 0);
});

test("D-6 scenario 'local model not found': exact error, isError, completion called 0 times", async () => {
  clearStore();
  const key = put({ toolCallId: "i4", toolName: "screenshot", content: "", images: [IMG_A], categories: ["image"] });
  const { complete, calls } = recordingComplete("must not run");
  const res = await analyzeWithheld(key, "q", complete, async (t) => t, REF, fakeResolver("not_found").resolve);
  assert.equal(res.isError, true);
  assert.equal(res.content, "pi-privacy: local analysis failed: local model ollama/qwen-vl not found in the model registry. The private content was NOT sent anywhere.");
  assert.equal(calls.length, 0);
});

test("D-6 scenario 'unknown key': existing error, resolver called 0 times", async () => {
  clearStore();
  const resolver = fakeResolver("yes");
  const { complete, calls } = recordingComplete("must not run");
  const res = await analyzeWithheld("0123456789abcdef", "q", complete, async (t) => t, REF, resolver.resolve);
  assert.equal(res.isError, true);
  assert.equal(res.content, 'pi-privacy: no withheld content with key "0123456789abcdef". Ask the user for the correct key.');
  assert.equal(resolver.calls, 0);
  assert.equal(calls.length, 0);
});

test("D-6 text-only entry: resolver called 0 times, completion gets no images, output as before (D-3)", async () => {
  clearStore();
  const key = put({ toolCallId: "i5", toolName: "read", content: "Invoice 5000", categories: ["account_number"] });
  const resolver = fakeResolver("no");
  const { complete, calls } = recordingComplete("Total 5000.");
  const res = await analyzeWithheld(key, "total?", complete, async (t) => t, REF, resolver.resolve);
  assert.equal(res.isError, undefined);
  assert.equal(res.content, "Total [REDACTED_verbatim].");
  assert.equal(resolver.calls, 0);
  assert.equal(calls[0].images, undefined);
  assert.equal(calls[0].user, "Private document:\n\nInvoice 5000\n\nQuestion: total?");
});

test("D-6 image entry and no resolver passed: fail-closed, completion called 0 times", async () => {
  clearStore();
  const key = put({ toolCallId: "i6", toolName: "screenshot", content: "", images: [IMG_A], categories: ["image"] });
  const { complete, calls } = recordingComplete("must not run");
  const res = await analyzeWithheld(key, "q", complete, async (t) => t, REF);
  assert.equal(res.isError, true);
  assert.equal(calls.length, 0);
});

test("D-6 resolver throws: the error propagates, completion called 0 times", async () => {
  clearStore();
  const key = put({ toolCallId: "i7", toolName: "screenshot", content: "", images: [IMG_A], categories: ["image"] });
  const { complete, calls } = recordingComplete("must not run");
  await assert.rejects(
    analyzeWithheld(key, "q", complete, async (t) => t, REF, async () => { throw new Error("registry down"); }),
    /registry down/,
  );
  assert.equal(calls.length, 0);
});

test("D-6 scenario 'message with images': buildAnalyzeMessage", () => {
  assert.deepEqual(analyzeModule.buildAnalyzeMessage("Q", [IMG_A, IMG_B]), [{ type: "text", text: "Q" }, IMG_A, IMG_B]);
  assert.equal(analyzeModule.buildAnalyzeMessage("Q", []), "Q");
  assert.equal(analyzeModule.buildAnalyzeMessage("Q"), "Q");
});
