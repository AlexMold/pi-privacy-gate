# Reversible pseudonymization (reversible-pseudonyms)

Approved: 2026-12-18

## Goal
While the gate is active, redact-category spans in tool results and user messages become
stable session-scoped pseudonyms (`<PERSON_1>`, `<EMAIL_1>`, ...), and the Pi TUI shows the
original text again in the assistant answer only.

## Non-goals
- Persisting the mapping across Pi restarts, session resume, or forks → per-session memory
  only (user decision R1).
- Rewriting stored or cloud-bound assistant messages (`message_end`) with original values.
- Pseudonymizing `privacy_analyze` answers or its layer-1 `[REDACTED_verbatim]` mask; the
  re-scan there keeps the existing `[REDACTED_*]` format.
- Changing withhold-category behaviour, allowlists, image handling, detector behaviour, or
  adding a config key.
- Restoring original values in tool-result output, thinking blocks, user messages, or
  tool-call arguments.
- Escaping literal `<LABEL_n>` text that already occurs in the source document.

## Clarifications
| Category | Status | Source | Note |
|---|---|---|---|
| scope | clear | user | Redact-category spans in tool results and user messages use pseudonyms instead of `[REDACTED_*]`; `privacy_analyze` answers keep `[REDACTED_*]` (round 1). |
| behavior | clear | user | The original is substituted back only in rendered assistant answer text; stored and cloud-bound messages keep tokens (round 1 and round 2). |
| data | clear | user | Per-session in-memory map keyed by `(label, exact span text)`; per-label counters start at 1; unknown labels map to `OTHER` (round 1 and round 2). |
| interface | clear | code | Existing Pi extension hooks (`tool_result`, `context`, `registerMarkdownTransformer`); no new config key or tool API. |
| errors | clear | user | Unknown placeholders in an answer stay unchanged; unknown detector labels map to `<OTHER_n>`; a lost map leaves tokens literal. |
| non-functional | clear | user | Mapping lives in memory for one session only and is never written to disk; no original span reaches the cloud in place of a pseudonym. |
| integrations | clear | code | `extensions/index.ts` owns session maps and wires the hooks and markdown transformer; the redact mask is injected via `ToolResultDeps.mask` and the `context` hook, `PrivacyGate` is unchanged. |
| terminology | clear | user | Pseudonym token `<LABEL_n>`; "original" is the exact span text; "mapping" is token ↔ original for one session. |

## Context
- `SPEC.md` claim A-2 currently replaces redact-category spans with `[REDACTED_category]`
  via `maskText` (`src/viterbi.ts`), so the cloud model cannot tell two people apart and
  cannot follow the same entity across a conversation.
- `PrivacyGate.decide` calls `maskText` and caches the masked decision; the `tool_result`
  hook consumes `decision.masked`, and the `context` hook masks user messages from the same
  gate. Both hooks see `ctx.sessionManager.getSessionId()`.
- `privacy_analyze` re-scans its local-model answer with `maskText` and applies `diffMask`.
- Pi extensions can register a `MarkdownTransformer` (`registerMarkdownTransformer`) that
  sees rendered user/assistant markdown with `messageType` and `isStreaming`, before the TUI
  renders it.
- Existing tests pin `[REDACTED_PRIVATE_EMAIL]` in `test/toolResult.test.ts`; those assertions
  must move to the new tokens for the extension hook path, while `PrivacyGate` default
  behaviour and `privacy_analyze` tests stay unchanged.

## Approach
- Add `src/pseudonym.ts` with a `Pseudonymizer` value object: per-label counters, forward map
  `(label, exact text) → token`, reverse map `token → exact text`, `mask(text, spans)`, and
  `restore(markdown)`.
- Label table: `private_person` → `PERSON`, `private_email` → `EMAIL`, `private_phone` →
  `PHONE`, `private_address` → `ADDRESS`, `private_url` → `URL`, `private_date` → `DATE`,
  `account_number` → `ACCOUNT`, `secret` → `SECRET`, `other_pii` → `OTHER`; any other
  validated label maps to `OTHER`.
- `mask` assigns numbers in left-to-right span order so the first appearance in the text gets
  `_1`; identical `(label, text)` reuses the existing token; different labels for the same
  text get separate tokens.
- `PrivacyGate` is NOT modified. Its `decide` already returns the confident `spans`; on a
  redact decision the hooks re-mask from those spans with the session pseudonymizer instead
  of reading `decision.masked`. Because the hooks never read the cached `[REDACTED_*]` string,
  a session reset or a new session cannot return another session's tokens.
- `ToolResultDeps` gains an optional `mask(text, spans)`; `handleToolResult`'s redact branch
  uses it when present, else `decision.masked` (default behaviour preserved for direct tests).
- `extensions/index.ts` keeps `Map<sessionId, Pseudonymizer>` (lazily created per session id).
  On every `session_start` (any reason, including `startup`) it sets `currentSessionId` from
  `ctx.sessionManager.getSessionId()` and resets that session's map with a fresh epoch; it passes
  a session-bound mask to the `tool_result` path and re-masks redacted user messages in the
  `context` hook. `initGate` is unchanged.
- Register one `MarkdownTransformer` for `messageType === "assistant"` that calls the current
  session's `pseudonymizer.restore(markdown, context.timestamp)`. The Pseudonymizer carries an
  `epoch` (creation time, a number); `restore` returns the markdown unchanged when
  `Date.parse(context.timestamp)` (an ISO string) is earlier than the epoch, so a persisted
  pre-resume answer keeps its token even after the map repopulates that token string with a
  different original. Live rendering (`timestamp` undefined) is treated as current. The
  transformer runs on the rendered string only and never touches session state or outgoing context.
- Rejected: rewriting assistant messages in `message_end` (would put originals into session
  history and outgoing requests unless every later request re-masks history, larger leak
  surface); persisting the map (user chose memory-only); leaving `[REDACTED_*]` for names
  (does not satisfy the stable-label request).

## Data design
- In-memory, per-session `Map<sessionId, Pseudonymizer>`; no disk persistence, no migration.
- Forward key: label and exact span text, stored as two separate maps/fields to avoid
  boundary collisions (no string concatenation with a separator that can occur in text).
- Counters: `Map<tokenLabel, number>`; the first assigned number for a label is 1, then
  increments; tokens formatted `<${tokenLabel}_${n}>`.
- Reverse map: `Map<token, original>`, used only by display restore.
- Epoch: each Pseudonymizer records its creation time (`Date.now()`, a number, injectable for
  tests); display restore parses the persisted ISO `context.timestamp` with `Date.parse` and
  skips messages whose parsed time predates the epoch.
- `privacy_analyze` does not read or write this map.

## Decisions
- P-A: Redact-category spans in tool results and user messages are replaced with stable
  per-session pseudonym tokens instead of `[REDACTED_*]`; `privacy_analyze` answers keep
  `[REDACTED_*]`. Reason: stable entity labels for the cloud model while keeping local
  analysis contract unchanged.
- P-B: Entity key is `(label, exact span text)`; counters are per label and start at 1 in
  left-to-right first-appearance order; unknown labels map to `OTHER`. Reason: deterministic
  tokens that distinguish labels and never collide across categories.
- P-C: The mapping is per session and memory-only; a new session or restart starts empty and
  old tokens stay literal. Reason: no PII at rest, no cross-session linkage.
- P-D: Reverse substitution is display-only through `registerMarkdownTransformer` for
  assistant answer text; stored messages and cloud context keep tokens. Reason: original
  values never re-enter the cloud request.
- P-E: README documents the pseudonym format, the display-only restoration, and the
  memory-only session limit. Reason: user-facing behavior changed.
- P-F: On every `session_start` (any reason, including `startup`) the session map resets with a
  fresh epoch; display restore is epoch-guarded (ISO `Date.parse`) so pre-reset persisted tokens
  render literally and are never restored to a newly assigned original. Reason: closes the
  critic's resume collision (F1) while keeping the user's memory-only, old-tokens-not-restored choice.

## Pre-mortem
- fails because the tool_result hook and context hook each keep a separate map, so the same person gets `<PERSON_1>` and `<PERSON_2>` → task 2, R2.S1.
- fails because the map is module-global and survives into a new session, or a hook reads a cached `[REDACTED_*]`/previous-session masked string instead of re-masking from spans → task 2, R2.S2.
- fails because display restore is wired to `message_end` or another hook and writes originals back into session history/cloud context → task 3, R3.S2 and the technical condition that no `message_end` rewrite is registered (named limit: no stored rewrite).
- fails because after a resume the map repopulates `<PERSON_1>` with a new person and a pre-resume persisted answer renders as that new person → task 3 epoch guard, R3.S6.
- fails because counters/numbering depend on span order or a boundary collision joins two keys → task 1, R1.S3 and R1.S4.
- fails because a custom detector emits an unknown label and the token contains unsafe or misleading text → task 1, R1.S5 (named limit: unknown labels all share `OTHER`).

## Notes
- Known limit: literal `<LABEL_n>` text already present in a source document is not escaped
  and can collide with a generated token; tokens are exact-match replaced on display.
- Known limit: after Pi restart or session resume the map is empty, so old assistant messages
  show tokens literally; a new session starts numbering at 1. After a resume that repopulates a
  token string, the cloud context may join the old and new meanings of that number across the
  reset boundary (no original PII leaks; entity conflation only). The epoch guard keeps the
  local display correct (pre-reset tokens stay literal).
- `specs/tool-result-gate/spec.md`'s scenario "text-only result unchanged" is reconciled by a
  MODIFIED delta (R5) that carves out only the redact format; `SPEC.md` claim A-2 is updated by
  task 5. `privacy_analyze` keeps `[REDACTED_*]`.
- `docs/known-debt.md`: no existing row is closed or touched by this change.

## Annotations
- pass1: 4 findings, requirements (spec-critic-pass1.md, verdict BLOCK)
- confirmed by user: R1.S3, R3.S4 - ask_user_question (numbering left-to-right; restore all occurrences incl code span)
- user decision (F1): reset map on session_start + epoch-guarded restore (pre-reset tokens stay literal). Logged as P-F.
- spec-critic F1 (A8, required, BLOCK): resume/fork/reload clears the map, then a new span reuses `<PERSON_1>` for a different person; persisted assistant entries render through the same transformer and would show the new person. Needs an epoch guard on restore + a resume-then-continue scenario. → user decision pending.
- spec-critic F2 (A6, required, BLOCK): living tool-result-gate "text-only result unchanged" pins redact to `[REDACTED_*]`; delta must MODIFY it, and a task must own the SPEC.md A-2 update.
- spec-critic F3 (A3, required, BLOCK): no test fires session_start, so R2.S2 same-id reset has no failing test; module map needs per-test isolation.
- spec-critic F5 (A6, required, BLOCK): Clarifications integrations row still says PrivacyGate.decide mask; Approach puts mask on ToolResultDeps. Correct the row.
- pass2: 3 findings, requirements (spec-critic-pass2.md, verdict BLOCK). F1/F2/F3/F5 confirmed closed.
- spec-critic F6 (A8, required, BLOCK): epoch guard must Date.parse the ISO context.timestamp before comparing to numeric epoch; tests must use ISO strings. → fix in R3/task1/task3/Testing Strategy.
- spec-critic F7 (A3, required, BLOCK): session_start reason startup (initial runtime) must set currentSessionId + reset map; handle every reason, add startup harness test. → fix in R2/task2.
- spec-critic F8 (A6, optional, DEGRADE): D-3/D009 pin analyze format via A-2 reference; task 5 will pin [REDACTED_category] directly in D-3 (same SPEC.md edit).
- pass3: 0 findings, mechanical (spec-critic-pass3.md, verdict PASS). F6/F7/F8 confirmed closed; design verified against installed Pi API. Converged.
- recheck: mechanical, no spawn (post-pass3 clarifications: counter wording, P-F "any reason" superset, task 5 A-2 residual parenthetical moved under D-3; no observable requirement change)
