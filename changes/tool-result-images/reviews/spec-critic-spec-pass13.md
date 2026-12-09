**reviewed:** HEAD~1..working tree @ 941a8cd (revision 13, DT-4 and DT-5) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001-D014, D016, D017, D019, D021-D027 (active; D015, D018, D020 superseded) | **recheckCondition:** re-run after the F1-F5 fixes, naming only the failing check IDs. Criteria for the other rows are unchanged.

I did not run the code. The living spec `specs/tool-result-gate/spec.md` does not exist. The delta says so, and `SPEC.md` is the legacy baseline.

| ID | Subject | Criterion | Requirement | State | Result |
|---|---|---|---|---|---|
| A1 | tasks DT-4, DT-5 | Done-state is checkable | required | evaluated | FAIL (F3, F5) |
| A2 | dependency order | Dependencies are listed before their users | required | evaluated | PASS |
| A3 | Testing Strategy | Each task has a matching test plan | required | evaluated | FAIL (F5) |
| A4 | acceptance text | Acceptance names behavior | required | evaluated | FAIL (F3) |
| A5 | decision conflict | No conflict with active rows D001-D027 | required | evaluated | FAIL (F1, F2) |
| A6 | scope leak | Every task traces to a requirement, within the proposal Context | required | evaluated | FAIL (F4) |
| A7 | refusal space | DT-5 names its limit class | required | evaluated | PASS: DT-5 names it, `context` hook out of scope |
| H1 | ambiguous SHALL | No ambiguous SHALL | required | evaluated | PASS |
| H2 | storage Data design | Data design present for storage changes | required | evaluated | PASS: DT-4 and DT-5 add no storage change |
| H3 | convergence gate 2b | Pass count recorded; no mechanical-loop violation | required | evaluated | PASS: pass12 was mechanical and revision 13 changes requirements, so one pass is allowed |
| H4 | judgement checks | Optional findings go to `known-debt.md` | optional | evaluated | DEGRADE (F6, F7) |

**F1 (A5, required).** The delta contradicts itself on text-only results.
- Scenario "text-only result unchanged" says withhold, redact, pass and detector_down outputs are identical to the pre-change behavior. It names only the D017 rows as exceptions.
- D027 now changes the text-only result when the gate is null: it is withheld instead of returned as `undefined`.
- Failure scenario: the implementer follows the "unchanged" scenario and keeps passing text when the gate is null. Alternatively, the test-engineer cites that scenario against the DT-5 change.
- Fix: add D027 to the exceptions in that scenario.

**F2 (A5/A6, required).** DT-5 has no claim ID.
- Task 3 and the Testing Strategy require each gate test to cite a claim ID, and `lint:claims` enforces this.
- DT-5 cites none, and `SPEC.md` is not in its Files.
- `SPEC.md` D-1 still reads as a retry-then-block rule. No claim row states "null gate withholds text".
- Failure scenario: the new tests cite no register ID, or cite D-1 for behavior D-1 does not state. `lint:claims` then fails or passes for the wrong reason.
- Fix: name the claim ID (D-1 or a new row), add `SPEC.md` to Files, and name the ID in the acceptance.

**F3 (A1/A4, required).** Task 7 acceptance does not check the D027 sentence.
- The task 7 action now requires the README to say that text tool results are withheld before /privacy-setup while privacy/auto is on.
- The three acceptance greps do not cover it.
- Failure scenario: task 7 closes without the D027 README text.
- Fix: add a grep for that sentence.

**F4 (A6, required).** The proposal does not cover DT-5.
- The Goal covers only image withhold and hook fail-closed.
- Context line 29 and the Context bullet "Detector not installed → return undefined" describe the null-gate text pass as current behavior. Neither names it as changed.
- DT-5 changes the text path outside the stated Goal. This is the largest behavior change in the revision: a new install withholds every text tool result.
- Fix: update the Goal and Context to name D027.

**F5 (A1/A3, required).** The delta has no scenario for "the gate failed to start".
- The DT-5 requirement and D027 both name a second null-gate cause: `buildScanner` throws.
- No scenario covers it, and DT-5 acceptance lists only three hook-harness scenarios.
- Failure scenario: `buildScanner` throws and `initGate()` returns null. A fix that handles only the "not installed" case passes all acceptance tests.
- DT-5 also lists `docs/known-debt.md` in Files. Its acceptance does not check that the row "Managed detector not installed + valid config" is removed. DT-4 does check this for its rows.
- Fix: add a scenario for the second cause, and add the row-removal check to the DT-5 acceptance.

**F6 (H4, optional, DEGRADE).**
- `tasks.md` line 3 still says "discovered tasks DT-1..DT-3 approved". DT-4 and DT-5 are also approved.
- Annotations record pass13 as "launched" and have no `pass13:` count line (rule 2b-d). Record it when this report is read.

**F7 (H4, optional, DEGRADE).**
- The delta says "≥1 text block" for DT-5 but does not say what happens when every text block is `""`.
- The delta does not say whether the key and `<C>` = 0 are valid.
- The text-block case is therefore undefined.

**Verdict: BLOCK.** Five required checks failed: A1, A3, A4, A5, A6. The failing findings are F1, F2, F3, F4 and F5. F6 and F7 go to `docs/known-debt.md` as DEGRADE rows. Another critic pass is recommended after the fixes.
