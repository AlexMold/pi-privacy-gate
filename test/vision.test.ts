// Claims: D-6 (local model without image input: warning), D-2 (invalid localModel: no image notice)
// Task 5 (tool-result-images): supportsImages(model) and imageNotice(cfg, find) in src/vision.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultConfig, type PrivacyConfig } from "../src/config.ts";
import { imageNotice, supportsImages, type ModelInputInfo } from "../src/vision.ts";

const cfgWith = (provider: string, model: string): PrivacyConfig => ({ ...defaultConfig(), localModel: { provider, model } });

/** registry fake: returns `model` for ollama/qwen-vl only, and records each lookup */
function fakeFind(model: ModelInputInfo | undefined) {
  const calls: Array<[string, string]> = [];
  const find = (p: string, m: string) => {
    calls.push([p, m]);
    return p === "ollama" && m === "qwen-vl" ? model : undefined;
  };
  return { find, calls };
}

// ---------------------------------------------------------------- supportsImages (D008)
test("D-6 supportsImages: input [text, image] → true", () => {
  assert.equal(supportsImages({ input: ["text", "image"] }), true);
});

test("D-6 supportsImages: input [text] → false", () => {
  assert.equal(supportsImages({ input: ["text"] }), false);
});

test("D-6 supportsImages: missing model, missing input, non-array input → false", () => {
  assert.equal(supportsImages(undefined), false);
  assert.equal(supportsImages(null), false);
  assert.equal(supportsImages({}), false);
  // a string "image" would pass String#includes; only an array counts (fail-closed)
  assert.equal(supportsImages({ input: "image" as unknown as string[] }), false);
});

// ---------------------------------------------------------------- imageNotice: scenarios
test("D-6 imageNotice scenario 'text-only local model': does-not-accept warning with <p>/<m>", () => {
  const { find, calls } = fakeFind({ input: ["text"] });
  assert.deepEqual(imageNotice(cfgWith("ollama", "qwen-vl"), find), {
    level: "warning",
    text: "pi-privacy: local model ollama/qwen-vl does not accept images — images in tool results stay withheld, but privacy_analyze cannot read them",
  });
  assert.deepEqual(calls, [["ollama", "qwen-vl"]]);
});

test("D-6 imageNotice scenario 'model not in the registry': not-in-registry warning", () => {
  const { find, calls } = fakeFind({ input: ["text", "image"] });
  assert.deepEqual(imageNotice(cfgWith("ollama", "missing"), find), {
    level: "warning",
    text: "pi-privacy: local model ollama/missing is not in the model registry — privacy_analyze cannot read images",
  });
  assert.deepEqual(calls, [["ollama", "missing"]]);
});

test("D-6 imageNotice scenario 'no notice cases': image-capable model → nothing", () => {
  const { find } = fakeFind({ input: ["text", "image"] });
  assert.equal(imageNotice(cfgWith("ollama", "qwen-vl"), find), undefined);
});

test("D-6 imageNotice scenario 'no notice cases': cfg undefined (config failed to load) → nothing, no lookup", () => {
  const { find, calls } = fakeFind({ input: ["text"] });
  assert.equal(imageNotice(undefined, find), undefined);
  assert.equal(calls.length, 0);
});

for (const [name, localModel] of [
  ["empty provider", { provider: "", model: "qwen-vl" }],
  ["empty model", { provider: "ollama", model: "" }],
  ["both empty", { provider: "", model: "" }],
] as const) {
  test(`D-2 imageNotice scenario 'no notice cases': invalid localModel (${name}) → nothing, no lookup`, () => {
    const { find, calls } = fakeFind({ input: ["text"] });
    assert.equal(imageNotice({ ...defaultConfig(), localModel: { ...localModel } }, find), undefined);
    assert.equal(calls.length, 0);
  });
}

test("D-6 imageNotice: registry model with no input field → does-not-accept warning (D008 fail-closed)", () => {
  const { find } = fakeFind({});
  assert.equal(imageNotice(cfgWith("ollama", "qwen-vl"), find)?.text,
    "pi-privacy: local model ollama/qwen-vl does not accept images — images in tool results stay withheld, but privacy_analyze cannot read them");
});
