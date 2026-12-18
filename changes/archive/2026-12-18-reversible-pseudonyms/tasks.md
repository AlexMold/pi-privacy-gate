# Tasks — reversible-pseudonyms

Change type: **non-API/UI**

## Tasks

### 1. Pseudonymizer value object — risk: high, size: M
- [x] Add `src/pseudonym.ts`: `LABEL_TO_TOKEN` table (9 labels → PERSON/EMAIL/PHONE/ADDRESS/URL/DATE/ACCOUNT/SECRET/OTHER), a `Pseudonymizer` with per-label counters (start 1), forward map keyed by label then exact text, reverse map token → exact text, an `epoch` (constructor arg, default `Date.now()`), `mask(text, spans)` (left-to-right first-appearance numbering; non-overlapping spans; unknown label → OTHER) and `restore(markdown, messageTimestamp?)` (exact token replacement longest-token-first; `messageTimestamp` is the ISO string from `context.timestamp`; return unchanged when `messageTimestamp !== undefined && Date.parse(messageTimestamp) < epoch`); add `test/pseudonym.test.ts` (epoch-guard tests pass ISO strings) and list it in `scripts/lint-claims.ts`
Acceptance: R1.S1, R1.S2, R1.S3, R1.S4, R1.S5, R3.S3, R3.S4 pass
Verify: `node --test test/pseudonym.test.ts && npm run lint:claims` · Depends: none · Files: src/pseudonym.ts, test/pseudonym.test.ts, scripts/lint-claims.ts · Req: R1, R3

### 2. Wire per-session pseudonymizer into both hooks — risk: high, size: M
- [x] `ToolResultDeps` gains optional `mask(text, spans)`; `handleToolResult`'s redact branch uses it when present, else `decision.masked`; `extensions/index.ts` keeps `Map<sessionId, Pseudonymizer>` (lazy per id); on every `session_start` (any reason, including `startup`) it sets `currentSessionId` from `ctx.sessionManager.getSessionId()` and resets that session's map with a fresh epoch; passes a session-bound mask to `tool_result` and re-masks redacted user messages in `context` from `decision.spans`; `PrivacyGate` and `privacy_analyze` unchanged; update `test/toolResult.test.ts` extension-hook redact assertion to `<EMAIL_1>` (direct `handleToolResult` tests keep default `[REDACTED_*]`); add harness tests firing `session_start` reason `resume` (same id → fresh counters) and reason `startup` (establishes `currentSessionId`), and a shared-token test driving both hooks in one session
Acceptance: R2.S1, R2.S2, R2.S3, R2.S4 pass · `npm test` and `npm run lint:claims` green
Verify: `node --test test/toolResult.test.ts test/gate.test.ts test/analyze.test.ts && npm run lint:claims` · Depends: 1 · Files: src/toolResult.ts, extensions/index.ts, test/toolResult.test.ts · Req: R2

### Checkpoint after tasks 1-2
- [x] gates green · end-to-end flow works (tool result and user message share `<PERSON_1>`; `session_start` resume resets counters; `privacy_analyze` still emits `[REDACTED_*]`) · reviewed by the Coordinator's fresh adversarial reviewer, then auto-advance to the next Checkpoint

### 3. Display-only restore in assistant answers — risk: high, size: M
- [x] Register `registerMarkdownTransformer` in `extensions/index.ts` for `messageType === "assistant"` only: it calls the current session's `Pseudonymizer.restore(markdown, context.timestamp)` (ISO string); never mutate stored messages or outgoing context; harness tests assert the transformer restores a token for assistant, leaves `user`/`assistant-thinking` unchanged, leaves tokens with an empty map, and leaves a pre-epoch persisted token literal after a resume repopulates the map (ISO timestamps)
Acceptance: R3.S1, R3.S2, R3.S5, R3.S6 pass · `grep -c "registerMarkdownTransformer" extensions/index.ts` = 1 · no `message_end` rewrite is registered
Verify: `node --test test/pseudonym.test.ts test/toolResult.test.ts && grep -n "registerMarkdownTransformer" extensions/index.ts` · Depends: 2 · Files: extensions/index.ts, test/pseudonym.test.ts, test/toolResult.test.ts · Req: R3

### 4. README section — risk: normal, size: XS
- [x] Add a README section stating: redacted spans are shown to the model as stable pseudonyms (`<PERSON_1>`, `<EMAIL_1>`, ...); the assistant answer shows originals locally while session history and cloud requests keep tokens; the mapping is memory-only per session, lost on restart, and old tokens stay literal after a resume
Acceptance: R4.S1 pass · `grep -c "PERSON_1" README.md` ≥ 1
Verify: `grep -n "PERSON_1" README.md` · Depends: 3 · Files: README.md · Req: R4

### 5. Reconcile the redact contract (SPEC.md A-2) — risk: normal, size: XS
- [x] Update `SPEC.md` claim A-2: the gate's redact path (tool results + user messages) replaces spans with stable per-session pseudonym tokens (`<LABEL_n>`); move the existing "withheld-then-allowed or residual content" parenthetical out of A-2 and pin claim D-3 to state the `privacy_analyze` re-scan keeps `[REDACTED_category]` directly (not only by A-2 reference); confirm the existing A-4 image/withhold/pass/detector_down regression tests stay green (the MODIFIED tool-result-gate delta carves out only the redact format)
Acceptance: R5.S1, R5.S2, R5.S3, R5.S4, R5.S5, R5.S6, R5.S7, R5.S8, R5.S9, R5.S10 pass · `grep -c "pseudonym" SPEC.md` ≥ 1
Verify: `npm test && grep -n "pseudonym" SPEC.md` · Depends: 2 · Files: SPEC.md · Req: R5

### Checkpoint after tasks 3-5
- [x] gates green · end-to-end flow works (assistant answer renders originals, pre-epoch history shows tokens, session history shows tokens) · reviewed by the Coordinator's fresh adversarial reviewer, then auto-advance to the next Checkpoint

## Testing Strategy
- Unit tests with `node --test`; `test/pseudonym.test.ts` cites Claim Register IDs A-2 and D-5 and is listed in `GATE_TEST_FILES`.
- `test/pseudonym.test.ts`: label table mapping (9 labels + unknown), per-label counter isolation, left-to-right first-appearance numbering, reuse for identical `(label, text)`, separate tokens for same text with different labels, `mask` leaves no original span text; `restore` exact-token replacement longest-token-first (so `PERSON_1` does not match inside `PERSON_10`), unknown-token pass-through, empty-map pass-through, multiple occurrences including a code span, and the epoch guard: `restore(md, isoString)` with `Date.parse(isoString) < epoch` returns unchanged (tests pass ISO strings, matching `context.timestamp`, never a raw number).
- `test/toolResult.test.ts` hook harness (loads `extensions/index.ts` with a fake `pi` and temp `PI_PRIVACY_DIR`): the redact case asserts the tool result returned to context contains `<EMAIL_1>` and no original email; `R2.S1` drives both `tool_result` and `context` hooks in one session and asserts the shared `<PERSON_1>`; `R2.S2` fires `session_start` reason `resume` with the same id and asserts fresh counters; a `startup` test fires `session_start` reason `startup` and asserts `currentSessionId` is established (transformer can restore). Tests use distinct session ids (or fire `session_start`) so the module-level session map does not leak across tests.
- Transformer harness: the fake `pi` records `registerMarkdownTransformer`; tests call it with `{messageType, timestamp}` where `timestamp` is an ISO string (or undefined for live) to cover assistant restore, user/assistant-thinking pass-through, empty map, and the pre-epoch resume case (`R3.S6`).
- Non-redact paths (withhold, pass, allowlist, image, detector_down) are pinned by the existing tests and must stay green unchanged (task 5 regression witness, R5).
- `privacy_analyze` output format is pinned by the existing `test/analyze.test.ts` (`[REDACTED_PRIVATE_EMAIL]`, `[REDACTED_verbatim]`); the change must not alter it.
- TDD RED reason for task 2: with no session mask wired, the extension-hook redact assertion expects `<EMAIL_1>` and fails against the current `[REDACTED_*]` output; the `session_start` reset test fails because no reset handler exists. TDD RED reason for task 3: the registered transformer is absent, so no restore occurs and `R3.S1` fails.

## Discovered Tasks
(empty until execution finds work the change did not cover)

## Fix cycle 1 (Checkpoint 1)
- [x] Fix C3 (cycle 1): remove the non-null assertion `this.reverse.get(token)!` in `Pseudonymizer.restore` (src/pseudonym.ts) by iterating `this.reverse.entries()` (longest-token-first) so no lookup/`!` is needed; behavior unchanged, existing restore tests stay green (type-escape cleanup, not a new guard - the existing restore tests are the regression witness).

## Fix cycle 1 (ship)
- [x] Fix C15 (cycle 1): name the unbounded-growth limit on `sessionPseudonymizers` (extensions/index.ts:32) with a one-line comment - one entry per session id, never evicted, bounded by process lifetime (few sessions per process); upgrade to LRU eviction if a long-lived process hosts many sessions. Comment-only, behavior unchanged; existing tests stay green (C15 named-limit companion, not a behavioral guard).
