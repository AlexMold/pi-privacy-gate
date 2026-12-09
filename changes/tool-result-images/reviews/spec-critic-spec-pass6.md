**reviewed:** tool-result-images spec, revision 6 (diff HEAD~1 → working tree, HEAD 3e6959e) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001-D017 (all active) | **recheckCondition:** re-review when the delta, `tasks.md` DT-1..DT-3 or the Testing Strategy change; no new pass for wording-only edits.

This pass judged the artifacts only. No gate log exists. No file was edited.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks 1-7, DT-1..DT-3 | done-state is checkable | required | evaluated | PASS |
| A2 | task order | no task uses output of a later task | required | evaluated | PASS |
| A3 | DT-1..DT-3 vs Testing Strategy | each task has a test plan | required | evaluated | FAIL (F2) |
| A4 | delta scenarios | criteria are behavior, not "works well" | required | evaluated | FAIL (F4, F5) |
| A5 | D001-D017 vs delta | no conflict with an active row or ADR | required | evaluated | FAIL (F3) |
| A6 | DT-1..DT-3 vs proposal | each task traces to a requirement; no scope leak | required | evaluated | FAIL (F1, F6) |
| A7 | parser/normalizer tasks | limit class named or differential test | required | evaluated | PASS (the D015 mime regex is an allow-list pattern, not a parser; it is exercised by the "hostile mimeType" scenario) |
| SH1 | missing requirement | every approved decision has a requirement | required | evaluated | FAIL (F5, F7) |
| SH2 | ambiguous SHALL | no untestable absolute | optional | evaluated | FAIL (F8) |
| SH3 | untestable scenario | the test harness exists | required | evaluated | FAIL (F2) |
| SH4 | storage change | Data design section present | required | evaluated | PASS |
| SH5 | contract gap between tasks | deps and signatures are defined | required | evaluated | FAIL (F2) |
| Convergence | pass count in Annotations | `pass<N>` line per pass | required | evaluated | PASS (pass6 is this pass) |

## Findings

**F1 (A6, SH1, required): The delta puts a new requirement under the REMOVED header.**
- File: `specs/tool-result-gate/spec.md`, line 181.
- "Requirement: Tool result handling fails closed" follows `## REMOVED Requirements` and its "(none)" line.
- Phase 7 merges by section header. It can treat this requirement as a removal, or lose it.
- Move it under `## ADDED Requirements`. Keep the "(none)" line under REMOVED.

**F2 (A3, SH3, SH5, required): DT-1..DT-3 have no test plan and no harness.**
- `tasks.md` says "revision 5". The Testing Strategy does not mention DT-1..DT-3.
- The three tasks are `risk: high`. The rules require a named RED reason for each, and none is given.
- DT-3 acceptance needs an "extension hook harness (fake `pi`)". No task builds it and no file in the DT-3 `Files` line holds it.
- Task 3 tests call `handleToolResult` with fake deps. They do not load the extension.
- The contract is missing. `handleToolResult` takes `allowed: boolean`, and `ensureConfig()` lives in `extensions/index.ts`.
- The spec does not say how a config-load failure reaches the handler or the catch.
- Add a deps field, or state that the catch and the config block live in the extension. Then name the harness and its file.

**F3 (A5, required): The delta contradicts itself on text-only results.**
- Scenario "text-only result unchanged" says text-only outputs are identical to the pre-change behaviour.
- The D017 row "config cannot be loaded" changes a text-only result from `pass` to a block.
- The D017 row "exception on the text path" also changes text-only behaviour.
- `tasks.md` DT-3 admits the invalid-config test changes.
- Rewrite the scenario so it names D017 as an exception.

**F4 (A4, required): Malformed-block boundaries are undefined.**
- D015 maps any non-matching `mimeType` to `unknown`. The scenario "malformed image block" sends a numeric `mimeType` to D016.
- The spec does not say which side these inputs fall on: `mimeType` undefined, `mimeType` null, `data` an empty string.
- It does not say what happens when a content element is not an object, or when `type` is missing.
- The result depends on how `store.ts` happens to throw.
- Define the rule with a type check. For example: `data` and `mimeType` SHALL be strings, else D016.
- Add one scenario for each boundary.

**F5 (A4, SH1, required): The D016/D017 "store nothing" clause is not testable for post-store failures.**
- `put` mutates the Map, then evicts.
- A throw from `notify` or from eviction after `put` leaves an entry stored. The requirement says "SHALL store nothing".
- The scenarios check `list()` unchanged only for a malformed block.
- Say whether a rollback is required. Add a scenario where `notify` throws, or narrow the clause.

**F6 (A6, required): The proposal does not cover revision 6.**
- The Goal, Context, Approach and Notes still describe image withhold only.
- D017 adds fail-closed handling for text results and for config load failure. This is behavior outside the Goal.
- Its stated reason is the Pi `runner.js` fail-open catch, and the proposal does not record it.
- The proposal header says "Revision 5". The proposal Decisions section does not list D015-D017.
- Amend Goal, Context and Approach. Note that the D017 text-path block changes pre-change behavior.

**F7 (SH1, required): The known-debt row cited by the delta is missing.**
- Delta lines 196-197 say a managed detector that is not installed with a valid config still passes text results unscanned: "out of this change, known-debt".
- `docs/known-debt.md` has no row for it.
- The claim points to a record that does not exist.
- This also sits badly with D-1 and D-5 fail-closed. Add the row, or add a requirement.

**F8 (SH2, optional → DEGRADE): "SHALL NOT throw" is an absolute.**
- The requirement does not say what happens if the catch path, `console.error` or `notify` throws.
- Name the innermost guard, or scope the clause to the paths that are tested.

**F9 (optional → DEGRADE): The "when the gate is active" boundary is not defined for D017.**
- The requirement does not say whether an invalid config with the gate inactive blocks results.
- Add one sentence and one scenario for the inactive case.

## Verdict: BLOCK

Seven required checks failed: A3, A4, A5, A6, SH1, SH3, SH5. Findings F1-F7 are required. F8 and F9 are optional and go to `docs/known-debt.md`.

The next pass should be a requirements-class revision, with one recheck pass naming only A3, A4, A5, A6, SH1, SH3 and SH5.
