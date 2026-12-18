// Claims: A-2 (redact format: stable per-session pseudonym tokens), D-5 (enforcement outside the LLM)
// reversible-pseudonyms task 1: R1.S1-R1.S5, R3.S3, R3.S4 and the epoch guard (D034/D038, P-F).
// Dynamic import per test: before src/pseudonym.ts exists each test fails on its own
// (missing module = missing behaviour), not the whole file on a link error.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { PredictedSpan } from "../src/viterbi.ts";

const load = async () => await import("../src/pseudonym.ts");
const span = (label: string, start: number, end: number): PredictedSpan => ({ label, start, end, score: 0.99 });

/** one span per occurrence of `word` in `text`, left to right */
function spansOf(text: string, word: string, label: string): PredictedSpan[] {
  const out: PredictedSpan[] = [];
  let i = text.indexOf(word);
  while (i >= 0) { out.push(span(label, i, i + word.length)); i = text.indexOf(word, i + word.length); }
  return out;
}

const PERSON = "Иван Петров";

test("R1.S1 person and email spans become <PERSON_1> and <EMAIL_1>, no original remains (A-2)", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  const text = `${PERSON} wrote to ivan@example.com`;
  const out = p.mask(text, [...spansOf(text, PERSON, "private_person"), ...spansOf(text, "ivan@example.com", "private_email")]);
  assert.equal(out, "<PERSON_1> wrote to <EMAIL_1>");
  assert.ok(!out.includes(PERSON) && !out.includes("ivan@example.com"));
});

test("R1.S2 same (label, text) reuses its token; the PERSON counter stays at 1", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  const a = p.mask(`meet ${PERSON}`, spansOf(`meet ${PERSON}`, PERSON, "private_person"));
  const b = p.mask(`again ${PERSON}`, spansOf(`again ${PERSON}`, PERSON, "private_person"));
  assert.equal(a, "meet <PERSON_1>");
  assert.equal(b, "again <PERSON_1>");
  // counter advanced only once: the next new person is _2
  assert.equal(p.mask("Анна", spansOf("Анна", "Анна", "private_person")), "<PERSON_2>");
});

test("R1.S3 numbering follows left-to-right first appearance, not span array order", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  const text = "Анна и Борис";
  const spans = [...spansOf(text, "Борис", "private_person"), ...spansOf(text, "Анна", "private_person")]; // reversed on purpose
  assert.equal(p.mask(text, spans), "<PERSON_1> и <PERSON_2>");
});

test("R1.S4 same text with different labels gets separate tokens, both restore to the original", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  const text = `${PERSON} и ${PERSON}`;
  const second = text.indexOf(PERSON, PERSON.length);
  const out = p.mask(text, [span("private_person", 0, PERSON.length), span("other_pii", second, second + PERSON.length)]);
  assert.equal(out, "<PERSON_1> и <OTHER_1>");
  assert.equal(p.restore(out), text);
});

test("R1.S5 label table: 9 labels plus an unknown label share OTHER numbering", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  const cases: [string, string][] = [
    ["private_person", "PERSON_1"], ["private_email", "EMAIL_1"], ["private_phone", "PHONE_1"],
    ["private_address", "ADDRESS_1"], ["private_url", "URL_1"], ["private_date", "DATE_1"],
    ["account_number", "ACCOUNT_1"], ["secret", "SECRET_1"], ["other_pii", "OTHER_1"],
    ["custom_label", "OTHER_2"],
  ];
  for (const [label, token] of cases) {
    const text = `x ${label} y`;
    const out = p.mask(text, spansOf(text, label, label));
    assert.equal(out, `x <${token}> y`, label);
  }
});

test("mask: overlapping spans are skipped (non-overlapping, first appearance wins)", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  const text = "0123456789ABCDEF";
  const out = p.mask(text, [span("private_person", 0, 10), span("private_person", 5, 15)]);
  assert.equal(out, "<PERSON_1>ABCDEF");
});

test("restore: longest-token-first, <PERSON_1> does not match inside <PERSON_10>", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  const names = Array.from({ length: 10 }, (_, i) => `name${i}`);
  const spans: PredictedSpan[] = [];
  let off = 0;
  for (const n of names) { spans.push(span("private_person", off, off + n.length)); off += n.length + 1; }
  p.mask(names.join(" "), spans);
  assert.equal(p.restore("<PERSON_10> and <PERSON_1>"), "name9 and name0");
});

test("R3.S3 unknown tokens stay literal", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  p.mask(PERSON, spansOf(PERSON, PERSON, "private_person"));
  assert.equal(p.restore("hi <PERSON_9>"), "hi <PERSON_9>");
});

test("empty map: restore is a pass-through", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  assert.equal(p.restore("hi <PERSON_1>"), "hi <PERSON_1>");
});

test("R3.S4 multiple occurrences are replaced, including inside a code span", async () => {
  const { Pseudonymizer } = await load();
  const p = new Pseudonymizer(0);
  p.mask(PERSON, spansOf(PERSON, PERSON, "private_person"));
  assert.equal(p.restore("<PERSON_1> meets `<PERSON_1>`"), `${PERSON} meets \`${PERSON}\``);
});

test("epoch guard: ISO timestamp before the epoch returns unchanged; at/after/live restores (D038)", async () => {
  const { Pseudonymizer } = await load();
  const epoch = Date.parse("2026-12-18T12:00:00.000Z");
  const p = new Pseudonymizer(epoch);
  p.mask(PERSON, spansOf(PERSON, PERSON, "private_person"));
  const md = "mail <PERSON_1>";
  assert.equal(p.restore(md, "2026-12-18T11:59:59.999Z"), md); // pre-epoch: literal
  assert.equal(p.restore(md, "2026-12-18T12:00:00.000Z"), `mail ${PERSON}`); // at epoch: restored
  assert.equal(p.restore(md, "2026-12-18T13:00:00.000Z"), `mail ${PERSON}`); // after epoch: restored
  assert.equal(p.restore(md), `mail ${PERSON}`); // live rendering (undefined): restored
});

test("R3.S6 unit: a fresh epoch keeps pre-reset tokens literal even when the token string is reassigned", async () => {
  const { Pseudonymizer } = await load();
  const oldEpoch = Date.parse("2026-12-18T10:00:00.000Z");
  const newEpoch = Date.parse("2026-12-18T12:00:00.000Z");
  const fresh = new Pseudonymizer(newEpoch);
  fresh.mask("Анна", spansOf("Анна", "Анна", "private_person")); // <PERSON_1> now means Анна
  const oldMessage = "hi <PERSON_1>";
  assert.equal(fresh.restore(oldMessage, "2026-12-18T10:30:00.000Z"), oldMessage); // pre-resume history stays literal
  assert.equal(fresh.restore(oldMessage, "2026-12-18T12:30:00.000Z"), "hi Анна"); // new message restores
  assert.ok(oldEpoch < newEpoch);
});

test("default epoch is Date.now() at construction", async () => {
  const { Pseudonymizer } = await load();
  const before = Date.now();
  const p = new Pseudonymizer();
  const after = Date.now();
  assert.ok(p.epoch >= before && p.epoch <= after);
});