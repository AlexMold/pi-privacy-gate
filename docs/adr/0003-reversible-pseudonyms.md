# 0003. Reversible pseudonymization with display-only restore

Date: 2026-12-18

## Context
The gate redacted PII spans to `[REDACTED_category]`, so the cloud model could not tell two
people apart or follow one entity across a conversation. The request: `Иван Петров` becomes
`<PERSON_1>` with the same label everywhere in the conversation, and the original is put back
locally in the model's answer. Constraints: no original PII may reach the cloud provider or be
written to disk; the existing withhold/allowlist/image/detector machinery and `privacy_analyze`
must not change.

## Decision
- Redact-category spans in tool results and user messages become stable per-session pseudonym
  tokens `<LABEL_n>` (D033). Label table PERSON/EMAIL/PHONE/ADDRESS/URL/DATE/ACCOUNT/SECRET/OTHER;
  unknown labels share OTHER. Entity key is `(label, exact span text)`; per-label counters start
  at 1 in left-to-right first-appearance order (D034).
- The map is per session and memory-only; a new session or restart starts empty (D035).
- Reverse substitution is display-only through one `registerMarkdownTransformer` for
  `messageType === "assistant"`; stored messages and cloud context keep tokens (D036). Rejected:
  rewriting assistant messages in `message_end` — it would put originals into session history and
  every later cloud request unless each request re-masks all history (larger leak surface).
- On every `session_start` (any reason, incl. `startup`) the session map resets with a fresh
  epoch; restore is epoch-guarded (`Date.parse` of the ISO `context.timestamp`), so a pre-reset
  persisted answer keeps its token and is never restored to a newly assigned original (D038).
  This closes the resume collision where a reused `<PERSON_1>` would render as a different person.
- `privacy_analyze` keeps `[REDACTED_category]` / `[REDACTED_verbatim]`; SPEC.md A-2 now scopes the
  pseudonym format to the gate redact path and D-3 pins the analyze format directly.

## Consequences
- Easier: the cloud model gets stable entity labels and can reason about "the same person" across
  turns; the user reads real names in the answer; no PII at rest and none re-enters the cloud.
- Harder: after a resume that repopulates a token number, the cloud context may conflate the old
  and new meanings of that number across the reset boundary (no PII leaks; entity conflation only).
  The epoch guard keeps the local display correct.
- Watch: the per-session map is never evicted (bounded by process lifetime; named limit on
  `sessionPseudonymizers`) — add LRU eviction if a long-lived process hosts many sessions. Literal
  `<LABEL_n>` text already in a source document is not escaped and can collide with a generated
  token. Restore is exact-token, longest-first, and applies inside code spans too.
