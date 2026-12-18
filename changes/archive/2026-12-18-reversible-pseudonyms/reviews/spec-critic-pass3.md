# Spec critic — reversible-pseudonyms — pass 3

Mode: any. Bias: disprove. One pass. Read: the brief and the files it names.
Pass 3 verifies the pass-2 closures (F6, F7, F8) and attacks the revised epoch-guard and session-start design.
Verdict is computed by `review-verdict.mjs` over the rows below.

## Check rows

| ID | Subject | Req | State | Result |
|----|---------|-----|-------|--------|
| A1 | task done-states are objectively checkable | required | evaluated | pass |
| A2 | task dependency order 1 → 2 → 3 → 4, task 5 after 2 | required | evaluated | pass |
| A3 | the test plan covers every acceptance scenario and the initial-runtime path | required | evaluated | pass |
| A4 | acceptance criteria state observable behavior | required | evaluated | pass |
| A5 | Approach conflicts with an active decision or ADR | required | evaluated | pass |
| A6 | tasks stay in scope and own every promised artifact | required | evaluated | pass |
| A7 | mask and restore name their limit class upfront | required | evaluated | pass |
| A8 | session-state invariants have a guard and a faithful failing test | required | evaluated | pass |

## Findings

None. No new required hole is demonstrable against the revised artifacts. No optional finding.

## Pass-2 closure verification

- **F6 (epoch guard parses the ISO timestamp): closed.**
  R3 pins the contract: `restore` SHALL compare `Date.parse(messageTimestamp)` against the numeric epoch
  (`changes/reversible-pseudonyms/specs/pseudonymization/spec.md:68-69`).
  Task 1 pins the exact guard: `messageTimestamp !== undefined && Date.parse(messageTimestamp) < epoch`,
  and the epoch-guard tests pass ISO strings (`changes/reversible-pseudonyms/tasks.md:8`).
  The Testing Strategy forbids a raw number: "tests pass ISO strings, matching `context.timestamp`, never a raw number"
  (`tasks.md:40`). The transformer harness pins ISO string or undefined (`tasks.md:42`).
  Verified against the installed API: `MarkdownTransformContext.timestamp` is `string | undefined`,
  ISO for persisted entries, undefined for live rendering
  (`node_modules/@earendil-works/pi-coding-agent/dist/core/extensions/types.d.ts:1179-1187`).
  Session entries carry `new Date().toISOString()` (`dist/core/session-manager.js:844,856,868,881,920,932,968`).
  The render path passes `entry.timestamp` through `messageMeta` to the component and the transform
  (`dist/modes/interactive/interactive-mode.js:3314-3315,3392`; `components/markdown-transform.js:2-4`).
  Live streaming constructs the component without a timestamp (`interactive-mode.js:2890`), so live = undefined = current.
  The guard fires on the real production path. The numeric-coercion dead guard of pass 2 is gone.

- **F7 (session_start reason startup): closed.**
  R2 now states the SHALL for every reason: "On every `session_start` (any reason, including `startup`),
  the extension SHALL set the current session id and reset that session's map with a fresh epoch"
  (`specs/pseudonymization/spec.md:37-40`). Task 2 repeats it and adds the startup harness test
  (`tasks.md:13`). The Testing Strategy names the startup test and its assertion: `currentSessionId`
  is established and the transformer can restore (`tasks.md:41`).
  The event union includes `startup` (`types.d.ts:597`). The initial-runtime display path is now pinned and tested.

- **F8 (D-3 pins the analyze format directly): closed.**
  Task 5 now owns the direct pin: "pin claim D-3 to state the `privacy_analyze` re-scan keeps
  `[REDACTED_category]` directly (not only by A-2 reference)" (`tasks.md:31`).
  This is pass-2 fix option 1. The proposal annotation records the same decision (`proposal.md:144`).
  R2.S3 and the existing `test/analyze.test.ts` pin the behavior (`[REDACTED_PRIVATE_EMAIL]`, `[REDACTED_verbatim]`).
  D009 keeps its A-2 reference; the analyze format no longer depends on that reference alone.

## Spec-hole class coverage

- missing requirement: none. The startup reason, the timestamp parse step and the D-3 direct pin are all stated now.
- ambiguous SHALL: none. R3 pins the ISO format and the `Date.parse` comparison; R2 pins every reason.
- untestable scenario: none. R3.S6 is testable through the harness with an explicit ISO timestamp and an injectable epoch (`proposal.md:88-90`, `tasks.md:8`).
- missing unhappy path: none. Detector_down, withhold, lost map, unknown labels, empty map and pre-epoch history are covered by R2.S4, R3.S3, R3.S5, R3.S6, R5 and the errors clarification.
- storage without Data design: none. The Data design is present (`proposal.md:81-91`): memory-only, two-map forward key (no boundary collision), injectable epoch, analyze does not touch the map.
- contract gap between tasks: none. Task 1 `restore(markdown, ISO?)` matches task 3 `context.timestamp` (ISO). Task 2 sets `currentSessionId` on every reason, so the task 3 transformer has a session in a fresh process. Task 5 A-2/D-3 matches R2's analyze carve-out.
- invariant without guard or failing test: none. The epoch guard has a unit test with ISO strings and a harness pre-epoch resume test. The shared-map and fresh-counter invariants have the shared-token, resume and startup tests. TDD RED reasons are named for tasks 2 and 3 (`tasks.md:45`).
- task drifting into a non-goal: none. No persistence, no `message_end` rewrite (task 3 grep condition), no analyze pseudonyms, no config key, no detector change, restore is assistant-answer-only.

## Guess scenarios

- The guess ledger holds R1.S3 and R3.S4 only (`reviews/guess-ledger.txt`). The user confirmed both (`proposal.md:136`). No finding.
- R3.S6 is the user decision P-F (`proposal.md:108-110,137`). A reasonable user answers the same. No finding.
- The revision adds no new guess scenario.

## Check notes

- A5: D013 pins user-facing strings as written in the tool-result-gate delta. R5 keeps every placeholder and notice verbatim. The redact notice in code is `pi-privacy: N PII span(s) redacted` (`src/toolResult.ts:179`); it embeds no mask format and stays unchanged. Pseudonyms are model-facing content, not notices. D009 pins the analyze re-scan existence; R2.S3 keeps its format. P-F lists four reset reasons; R2's "any reason, including startup" is a superset, not a contradiction. Pass.
- A8: the transformer is render-only in the installed Pi: `applyMarkdownTransformers` calls each transformer as a pure function and never writes back (`components/markdown-transform.js`). Pi applies transformers to `user`, `assistant` and `assistant-thinking` (`components/assistant-message.js:110,142`, `components/user-message.js`); the `messageType === "assistant"` filter satisfies R3.S2. Tool results render through `ToolExecutionComponent`, not the markdown transformer, so tool output keeps tokens (non-goal honored).
- A6/A2: `GateDecision.spans` carries the confident spans on redact (`src/gate.ts:22,76,87`); the hooks can re-mask from them without reading the cached `decision.masked`. The redact branch masks the joined text (`src/toolResult.ts:160,180`), so `mask(text, spans)` shares one coordinate space. The `context` hook masks user messages per request (`extensions/index.ts:308-327`); re-masking with the shared session map is idempotent. Task 5 depends on 2 and its R5.S10 witness (the updated `<EMAIL_1>` hook assertion) exists after task 2. No backwards dependency.
- A-2 parenthetical (note for the implementer, not a finding): the current A-2 text extends the format to "withheld-then-allowed or residual content" (`SPEC.md:22`), which is the analyze path. Task 5 scopes the new A-2 to "the gate's redact path" and pins D-3 directly in the same edit. Move that parenthetical under the D-3 pin so A-2 does not claim pseudonyms for analyze residual content. The instruction already implies this split; no contract gap remains.
- Counter start wording: the Data design says counters start at 0 and increment on first assignment (`proposal.md:85-86`); task 1 and P-B say start at 1. Both produce `_1` for the first pair. No observable difference. Not a finding.

verdict: PASS