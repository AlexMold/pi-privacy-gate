// Claims: A-4 (image results stored whole), A-1 (side-store), D-6 (image entries kept for analyze)
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { put, get, list, setImageBound, clearStore } from "../src/store.ts";

const img = (data: string, mimeType = "image/png") => ({ type: "image" as const, data, mimeType });
const base = { toolCallId: "t", toolName: "screenshot", categories: ["image"] };

beforeEach(() => clearStore());

test("text-only key is sha256(content)[0:16], unchanged (A-1)", () => {
  const key = put({ toolCallId: "t", toolName: "read", content: "x", categories: ["secret"] });
  assert.equal(key, createHash("sha256").update("x").digest("hex").slice(0, 16));
  assert.equal(get(key)?.images, undefined);
});

test("two image-only results get different keys and keep their own image (A-4)", () => {
  const k1 = put({ ...base, content: "", images: [img("AAAA")] });
  const k2 = put({ ...base, content: "", images: [img("BBBB")] });
  assert.notEqual(k1, k2);
  assert.equal(get(k1)?.images?.[0].data, "AAAA");
  assert.equal(get(k2)?.images?.[0].data, "BBBB");
});

test("same data with a different mimeType gives a different key", () => {
  const k1 = put({ ...base, content: "", images: [img("AAAA", "image/png")] });
  const k2 = put({ ...base, content: "", images: [img("AAAA", "image/jpeg")] });
  assert.notEqual(k1, k2);
});

test("same result withheld twice: same key, counted once, newest (evicted last)", () => {
  setImageBound(10);
  const kA = put({ ...base, content: "", images: [img("AAAAAA")] }); // 6
  const kB = put({ ...base, content: "", images: [img("BBBB")] }); // 4 -> total 10
  const kA2 = put({ ...base, content: "", images: [img("AAAAAA")] }); // replace: still total 10, A newest
  assert.equal(kA, kA2);
  assert.ok(get(kA) && get(kB), "counted once: nothing evicted");
  assert.deepEqual(list().map((e) => e.key), [kB, kA]);
  const kC = put({ ...base, content: "", images: [img("CC")] }); // total 12 -> evict oldest = B
  assert.equal(get(kB), undefined);
  assert.ok(get(kA) && get(kC));
});

test("bound exceeded: oldest image-holding entry evicted, new entry retrievable", () => {
  setImageBound(10);
  const k1 = put({ ...base, content: "", images: [img("AAAAAA")] });
  const k2 = put({ ...base, content: "", images: [img("BBBBBB")] });
  assert.equal(get(k1), undefined);
  assert.ok(get(k2));
});

test("single entry larger than the bound: others evicted, it is kept, text-only kept", () => {
  setImageBound(5);
  const kt = put({ toolCallId: "t", toolName: "read", content: "plain", categories: ["secret"] });
  const k1 = put({ ...base, content: "", images: [img("AA")] });
  const big = put({ ...base, content: "", images: [img("BBBBBBBBBB")] });
  assert.equal(get(k1), undefined);
  assert.ok(get(big));
  assert.ok(get(kt));
});

test("text-only entries are never evicted", () => {
  setImageBound(1);
  const kt = put({ toolCallId: "t", toolName: "read", content: "plain", categories: ["secret"] });
  put({ ...base, content: "", images: [img("AAAA")] });
  put({ ...base, content: "", images: [img("BBBB")] });
  assert.ok(get(kt));
});

test("clearStore empties the store", () => {
  put({ ...base, content: "a", categories: [] });
  clearStore();
  assert.equal(list().length, 0);
});
