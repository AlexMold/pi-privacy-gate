# Spec critic — reversible-pseudonyms — pass 2

Mode: any. Bias: disprove. One pass. Read: the brief and the files it names.
Pass 2 verifies the pass-1 closures (F1, F2, F3, F5) and attacks the new epoch-guard design.
Verdict is computed by `review-verdict.mjs` over the rows below.

## Check rows

| ID | Subject | Req | State | Result |
|----|---------|-----|-------|--------|
| A1 | task done-states are objectively checkable | required | evaluated | pass |
| A2 | task dependency order 1 → 2 → 3 → 4, task 5 after 2 | required | evaluated | pass |
| A3 | the test plan covers every acceptance scenario and the initial-runtime path | required | evaluated | fail F7 |
| A4 | acceptance criteria state observable behavior | required | evaluated | pass |
| A5 | Approach conflicts with an active decision or ADR | required | evaluated | pass |
| A6 | tasks stay in scope and own every promised artifact | required | evaluated | pass |
| A7 | mask and restore name their limit class upfront | required | evaluated | pass |
| A8 | session-state invariants have a guard and a faithful failing test | required | evaluated | fail F6 |
| F8 | D-3 and D009 pin the analyze format by reference to A-2 | optional | evaluated | fail F8 |

## Findings

### F6 — A8 / spec-hole — required — BLOCK
The epoch guard compares an ISO string against a numeric epoch, so it never fires.
Where: `changes/reversible-pseudonyms/tasks.md:8` and `:40`; `changes/reversible-pseudonyms/specs/pseudonymization/spec.md:66`; `node_modules/@earendil-works/pi-coding-agent/dist/core/extensions/types.d.ts:1186`.
`MarkdownTransformContext.timestamp` is `string | undefined`, an ISO timestamp. `epoch` defaults to `Date.now()`, a number.
Task 1 says restore returns unchanged when `messageTimestamp` is "earlier than epoch". It names no parse step.
In JavaScript `"2026-12-18T10:00:00Z" < 1766059200000` coerces the string to `NaN`. The comparison is false. The guard never fires.
`Number(timestamp)` also yields `NaN`. A TypeScript implementer who converts this way ships a dead guard.
The Testing Strategy writes the guard test as `restore(md, oldTimestamp)` with `oldTimestamp < epoch`. That invites a numeric argument.
The transformer harness calls with `{messageType, timestamp}` and pins no format. A numeric harness passes while production passes an ISO string.
Result: every named test stays green, the pre-resume message restores to the new original, and the pass-1 F1 collision returns in production.
Fix: pin `messageTimestamp` as the ISO string from `context.timestamp`; parse with `Date.parse` before the epoch comparison; test with an ISO string.

### F7 — A3 / spec-hole — required — BLOCK
The initial runtime fires `session_start` reason `startup`, which the change never names or tests.
Where: `changes/reversible-pseudonyms/tasks.md:13` and `:41`; `changes/reversible-pseudonyms/specs/pseudonymization/spec.md:38`; `node_modules/@earendil-works/pi-coding-agent/dist/main.js:600`; `node_modules/@earendil-works/pi-coding-agent/dist/core/agent-session.js:209`; `types.d.ts:597`.
The event union is `startup | reload | new | resume | fork`. The initial runtime passes no `sessionStartEvent`, so the reason defaults to `startup`.
R2 and task 2 list only `new`, `resume`, `fork`, `reload`. No SHALL pins `currentSessionId` establishment on `startup`.
The Approach says the handler sets `currentSessionId`, but the normative delta never states it for every reason.
The Testing Strategy fires only reason `resume`. The transformer harness names no `startup` path.
An implementer can gate `currentSessionId` on the four listed reasons, pass every named test, and leave the transformer without a session in a fresh process.
Result: the primary flow renders tokens literally and R3.S1 silently fails in production.
Fix: state that the handler sets `currentSessionId` on every `session_start` regardless of reason; add a harness test that fires reason `startup`.

### F8 — A6 / spec-hole — optional — DEGRADE
D-3 and D009 pin the analyze format only by reference to A-2, whose primary format this change replaces.
Where: `SPEC.md:27` (D-3 "spans redacted per A-2"); `docs/decision-log.md:13` (D009 "re-scanned by the detector (A-2)"); `changes/reversible-pseudonyms/tasks.md:31`.
Task 5 rewrites A-2 to pseudonyms and adds an analyze carve-out. D-3 and D009 then resolve their format through that carve-out clause.
The chain stays consistent, but the analyze format is no longer pinned where the analyze claim lives.
Fix: pin `[REDACTED_category]` directly in D-3, or extend task 5 to own the D-3 and D009 wording.

## Pass-1 closure verification

- F1 (resume collision): closed in design. The epoch guard, R3.S6, P-F, pre-mortem row 4, task 1 restore guard and task 3 pre-epoch harness test are present. The guard's timestamp contract is still unsound; that residual hole is F6, not a re-report of F1.
- F2 (living redact clause + SPEC.md A-2 unowned): closed. The MODIFIED tool-result-gate delta R5 carves out the redact format in "text-only result unchanged" (`changes/reversible-pseudonyms/specs/tool-result-gate/spec.md:54`). Task 5 owns `SPEC.md` A-2 (`tasks.md:33`, Files: SPEC.md). No other living spec pins the redact format. The D-3/D009 reference coupling is F8 (optional).
- F3 (no session_start reset test): closed. Task 2 adds a resume reset harness test, a shared-token test and per-test isolation (`tasks.md:13`, Testing Strategy). The fake pi records `on` handlers (`test/toolResult.test.ts:64`), so the handler is reachable.
- F5 (integrations contradiction): closed. The Clarifications integrations row now names `ToolResultDeps.mask` and the `context` hook, with `PrivacyGate` unchanged (`proposal.md:29`). It matches the Approach.

## Spec-hole class coverage

- missing requirement: F7. No SHALL pins `currentSessionId` on the `startup` reason.
- ambiguous SHALL: F6 (timestamp format and conversion), F7 (reason list versus `currentSessionId`).
- untestable scenario: none new. R3.S6 is testable through the harness with an explicit timestamp once F6 fixes the format.
- missing unhappy path: F7 (initial-runtime display path). Detector_down, withhold, lost map and unknown labels are covered by R2.S4, R5 and the errors clarification.
- storage without Data design: none. The Data design is present (`proposal.md:76`) and adequate; the map is memory-only and the epoch is injectable.
- contract gap between tasks: F6 (task 1 restore signature versus task 3 `context.timestamp` type), F7 (task 2 handler versus task 3 transformer), F8 (task 5 A-2 versus D-3/D009).
- invariant without guard or failing test: F6. The epoch guard has a named test, but the test uses a numeric timestamp and does not match the real ISO-string API.
- task drifting into a non-goal: none. Tasks keep `privacy_analyze`, withhold, allowlist, image, detector and config unchanged. No `message_end` rewrite, no persistence, restore is assistant-only.

## Guess scenarios

- R1.S3 and R3.S4 are confirmed by the user (`proposal.md` Annotations). No finding.
- R3.S6 (pre-reset tokens stay literal after resume) is the user decision P-F. A reasonable user answers the same. No finding.
- The post-resume cloud entity conflation is a named limit in `proposal.md` Notes. It is accepted, not a finding.

## Check notes

- A5: D013 pins user-facing strings as written in the tool-result-gate delta. R5 keeps every placeholder and notice verbatim; the redact mask is model-facing content, not a notice. D009 pins the analyze re-scan existence, not its format. ADR 0001/0002 carry no redact or pseudonym clause. Pass.
- A7: task 1 names unknown label → OTHER, longest-token-first and non-overlapping spans on its own line. The literal `<LABEL_n>` collision is a user non-goal. Limits are named upfront. Pass.
- A6: every touched file is in the proposal Context. Task 5 owns SPEC.md; task 1 owns `scripts/lint-claims.ts` (GATE_TEST_FILES). No scope leak. The D-3/D009 ownership judgement is F8 (optional).
- A1: each task carries an objective Verify command. Task 3 pins `grep -c registerMarkdownTransformer = 1` and no `message_end` rewrite. Pass.

verdict: BLOCK