/**
 * Pseudonymizer (reversible-pseudonyms R1/R3, D033-D038): stable per-session tokens
 * `<LABEL_n>` for redact-category spans. Memory-only value object: no persistence,
 * no Pi dependency; extensions/index.ts owns one per session id.
 */

import type { PredictedSpan } from "./viterbi.ts";

/** D034: the 9 PII Tracer labels; any other validated label maps to OTHER. */
export const LABEL_TO_TOKEN: Record<string, string> = {
  private_person: "PERSON",
  private_email: "EMAIL",
  private_phone: "PHONE",
  private_address: "ADDRESS",
  private_url: "URL",
  private_date: "DATE",
  account_number: "ACCOUNT",
  secret: "SECRET",
  other_pii: "OTHER",
};

export class Pseudonymizer {
  /** creation time (numeric, Date.now()); display restore skips messages parsed before it (D038) */
  readonly epoch: number;
  /** per token-label counters, first assigned number is 1 */
  private counters = new Map<string, number>();
  /** forward: label → exact span text → token (two levels, no separator collision) */
  private forward = new Map<string, Map<string, string>>();
  /** reverse: token → exact span text (display restore only) */
  private reverse = new Map<string, string>();

  constructor(epoch: number = Date.now()) {
    this.epoch = epoch;
  }

  /**
   * Replace spans with tokens, left-to-right first-appearance numbering. Overlapping
   * spans are skipped (first appearance wins). Identical (label, exact text) reuses
   * its token; the same text under a different label gets a separate token.
   */
  mask(text: string, spans: PredictedSpan[]): string {
    let out = "";
    let cursor = 0;
    for (const s of [...spans].sort((a, b) => a.start - b.start)) {
      if (s.start < cursor) continue; // overlaps an already-masked span
      const original = text.slice(s.start, s.end);
      const tokenLabel = LABEL_TO_TOKEN[s.label] ?? "OTHER";
      let byText = this.forward.get(s.label);
      if (!byText) { byText = new Map(); this.forward.set(s.label, byText); }
      let token = byText.get(original);
      if (token === undefined) {
        const n = (this.counters.get(tokenLabel) ?? 0) + 1;
        this.counters.set(tokenLabel, n);
        token = `<${tokenLabel}_${n}>`;
        byText.set(original, token);
        this.reverse.set(token, original);
      }
      out += text.slice(cursor, s.start) + token;
      cursor = s.end;
    }
    return out + text.slice(cursor);
  }

  /**
   * Display-only exact-token replacement, longest token first (so <PERSON_1> never
   * matches inside <PERSON_10>). Unknown tokens and an empty map pass through.
   * `messageTimestamp` is the ISO string from context.timestamp (undefined = live
   * rendering): a persisted message parsed before the epoch stays unchanged (D038).
   */
  restore(markdown: string, messageTimestamp?: string): string {
    if (messageTimestamp !== undefined && Date.parse(messageTimestamp) < this.epoch) return markdown;
    let out = markdown;
    const entries = [...this.reverse.entries()].sort((a, b) => b[0].length - a[0].length);
    for (const [token, original] of entries) {
      out = out.split(token).join(original);
    }
    return out;
  }
}