# Spec critic — reversible-pseudonyms — pass 1

Mode: any. Bias: disprove. One pass. Read: the brief and the files it names.
Verdict is computed by `review-verdict.mjs` over the rows below.

## Check rows

| ID | Subject | Req | State | Result |
|----|---------|-----|-------|--------|
| A1 | task done-states are objectively checkable | required | evaluated | pass |
| A2 | task dependency order 1 → 2 → 3 → 4 | required | evaluated | pass |
| A3 | the test plan covers every acceptance scenario | required | evaluated | fail F3 |
| A4 | acceptance criteria state observable behavior | required | evaluated | pass |
| A5 | Approach conflicts with an active decision or ADR | required | evaluated | pass |
| A6 | tasks stay in scope and own every promised artifact | required | evaluated | fail F2 F5 |
| A7 | mask and restore name their limit class upfront | required | evaluated | pass |
| A8 | session-state invariants have a guard and a failing test | required | evaluated | fail F1 |

## Findings

### F1 — A8 / spec-hole — required — BLOCK
The transformer restores a reused token in old history to the wrong original after a resume.
Where: `changes/reversible-pseudonyms/specs/pseudonymization/spec.md:63` and `:48`; `changes/reversible-pseudonyms/tasks.md:21`.
Resume clears the map. A new message assigns `<PERSON_1>` to a different person.
Pi renders persisted assistant entries through the same transformer (`node_modules/@earendil-works/pi-coding-agent/dist/core/extensions/types.d.ts`, `MarkdownTransformContext.messageId`).
The old answer then shows the new person. The cloud request also joins the old token meaning to the new entity.
R3 line 63 states old tokens render unchanged after a reset. R2.S2 line 48 restarts numbering at 1 for the same id.
The two lines contradict once the map repopulates. No scenario names resume-then-continue. R3.S5 covers only the empty map.
The proposal limit (`proposal.md:111`) holds only while the map stays empty.
Fix: guard restore with `messageId`/`timestamp` so pre-reset entries keep tokens; add a resume-then-continue scenario.

### F2 — A6 / spec-hole — required — BLOCK
The delta leaves the living redact-unchanged requirement in force and owns no SPEC.md A-2 update.
Where: `specs/tool-result-gate/spec.md:70`; `changes/reversible-pseudonyms/proposal.md:115`; `changes/reversible-pseudonyms/tasks.md:15,23,28`.
The living scenario pins redact output to the pre-change `[REDACTED_*]` form. R1 changes that output to tokens.
The delta only ADDs `pseudonymization`. No MODIFIED delta reconciles the living redact clause.
The proposal promises a SPEC.md A-2 update. No task lists SPEC.md in Files.
Fix: add a MODIFIED delta for the tool-result-gate redact clause and a task that owns SPEC.md A-2.

### F3 — A3 / spec-hole — required — BLOCK
No test fires `session_start`, so the same-id restart reset in R2.S2 has no failing test.
Where: `changes/reversible-pseudonyms/tasks.md:33-39`; `changes/reversible-pseudonyms/specs/pseudonymization/spec.md:48`; `test/toolResult.test.ts:63-72`.
The harness imports the extension once and never calls the `session_start` handler.
The Testing Strategy names a test for R2.S1 only. The Verify command runs no reset test.
The module-level session map also persists across tests; the plan names no per-test reset or unique session id.
Fix: add a harness test that fires `session_start` reason `resume` with the same id and asserts fresh counters.

### F5 — A6 / spec-hole — required — BLOCK
The Clarifications row directs a `PrivacyGate.decide` mask change that the Approach forbids.
Where: `changes/reversible-pseudonyms/proposal.md:29` versus `:58`; `changes/reversible-pseudonyms/tasks.md:13`.
Line 29 says `PrivacyGate.decide` gets an optional mask function.
Line 58 says `PrivacyGate` is NOT modified. Task 2 puts the optional mask on `ToolResultDeps`.
Fix: correct the integrations row to name `ToolResultDeps.mask`, not `PrivacyGate.decide`.

## Spec-hole class coverage

- missing requirement: F1. Resume-then-continue display behavior is unspecified.
- ambiguous SHALL: F1 (R3 "old tokens" after repopulation), F5 (integrations versus Approach).
- untestable scenario: F3. R2.S2 same-id restart has no test mechanism.
- missing unhappy path: F1 (resume/fork repopulation). `session_start` reasons `startup` and `reload` are also unnamed; `reload` can reset module state while history persists (same collision class as F1).
- storage without Data design: none. Data design is present (`proposal.md:76-82`) and adequate.
- contract gap between tasks: F2 (SPEC.md A-2 unowned), F5 (PrivacyGate contradiction).
- invariant without guard or failing test: F1. The R3 old-tokens invariant has no guard and no failing test.
- task drifting into a non-goal: none. Tasks keep `privacy_analyze` and `[REDACTED_*]`, withhold, allowlist, image, detector and config unchanged. No `message_end` rewrite, no persistence, restore is assistant-only.

## Guess scenarios

- R1.S3 (left-to-right first-appearance numbering): matches the Approach. A reasonable user answers the same. No finding.
- R3.S4 (multiple occurrences, including a code span): matches exact-token restore. A reasonable user answers the same. No finding.

## Check notes

- A5: checked active rows D001-D032 and ADR 0001/0002. No active decision pins the redact token format. The A-2 claim conflict is F2, a SPEC/living-spec matter, not a decision-log row.
- A7: the literal `<LABEL_n>` collision limit is a user non-goal (`proposal.md:108-110`); unknown labels share OTHER (pre-mortem, task 1). Limits are named upfront. Pass.
- A1: each task carries an objective Verify command. The R2.S2 test gap is judged under A3, not A1.

verdict: BLOCK
