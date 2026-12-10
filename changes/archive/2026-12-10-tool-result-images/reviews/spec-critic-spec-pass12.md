**reviewed:** HEAD~1..working tree @ 3e6959e (revision 12, pass12)
**reviewedBy:** spec-critic (fresh context)
**decisionLog:** D001-D014, D016-D019, D021-D024 (active; D015 and D020 are superseded)
**recheckCondition:** F1 and F2 are fixed, with the recheck prompt naming only A5 and A3. A revision that only changes wording or counts earns no pass.

| ID | Subject | Criterion | Requirement | State | Result |
|---|---|---|---|---|---|
| A1 | tasks.md, all tasks | Each done-state is checkable | required | evaluated | PASS |
| A2 | tasks.md build order and Depends | No task uses a later task's output | required | evaluated | PASS |
| A3 | tasks vs Testing Strategy | Every task and every changed behaviour has a test plan | required | evaluated | FAIL (F2) |
| A4 | delta scenarios and acceptance | Behaviour is stated, not "works well" | required | evaluated | PASS |
| A5 | proposal, tasks and delta vs active decision-log rows | No contradiction with an `active` row | required | evaluated | FAIL (F1) |
| A6 | tasks vs delta | Every task traces to a requirement | required | evaluated | PASS |
| A7 | tasks that add validators or heuristics | Limit class is named, or a differential corpus exists | required | evaluated | PASS (DT-1 D019, DT-2 D021, DT-3 D023, `supportsImages` D008) |
| H-missing-req | delta | No requirement is missing | required | evaluated | PASS (missing-config case is already a known-debt row) |
| H-ambiguous-SHALL | delta | No ambiguous SHALL | required | evaluated | PASS |
| H-untestable | delta scenarios | Every scenario is observable | required | evaluated | PASS |
| H-data-design | proposal, `## Data design` | Present for a storage change | required | evaluated | PASS |
| H-contract-gap | tasks vs delta contracts | `withFailClosed`, `handleToolResult`, `put` and the notify guards agree | required | evaluated | PASS |
| 2b-count | `## Annotations` | One `pass<N>` line per pass | required | evaluated | PASS |
| T-shape | task titles | No "and" in a title | optional | evaluated | DEGRADE (F4) |
| Approval | status lines | Approval record covers the current revision | optional | evaluated | DEGRADE (F3) |
| Plannotator | Phase 4 step 3 | Human annotation gate ran | not rated | notRun | No gate log for this pass. Not rated. |

## Findings

**F1 — A5, required, FAIL. Active row D018 contradicts D024 and the delta.**
- D018 is `active`. It says "the entry this call stored is removed (D020)".
- D020 is superseded by D024, which drops all rollback.
- The delta now says "No rollback (D024)".
- `proposal.md:88` (P-G) still says "entries added during the failed call are removed from the side-store".
- `tasks.md:66` still says the fault test "drives the post-`put` exception and the rollback".
- DT-3 must add claim row D-7 to SPEC.md. Two active sources give two different texts for it.
- The implementer cannot know which text is the truth.
- Fix: the user adds a new row that supersedes D018, with the D-7 text without rollback.
- Then remove "rollback" from P-G and from `tasks.md:66`.

**F2 — A3, required, FAIL. D023 has no scenario for a text block whose `text` is not a string.**
- The delta names this case as a new text-only behaviour change.
- It is now a malformed element and blocks the result.
- The scenario "malformed element without an image" covers only `[null]` and `[{type:"audio"}]`.
- The DT-3 acceptance list has no such case.
- DT-3 RED reasons do not name this case either.
- A test can pass with an implementation that still skips this element silently.
- Fix: add `[{type:"text", text:42}]` to the scenario and to the DT-3 acceptance.

**F3 — Approval, optional, DEGRADE. The approval record is unclear for revisions 10-12.**
- The `proposal.md` status line says the user approved "revisions 6-9".
- Revisions 10-12 change requirements. Examples: `withFailClosed`, no rollback, null-safe test.
- D022-D024 record user decisions.
- No line records approval of the full revision 12 text.

**F4 — T-shape, optional, DEGRADE. Three titles contain "and".**
- Titles: DT-1 "…placeholder and notice", DT-2 "Validation and the D016 catch", DT-3 "Text path and config failures".
- The skill rule says to split these tasks.
- DT-2 holds two jobs: block validation and the catch wrapper with guarded notifies.

## Verdict: BLOCK

Two required checks failed: A5 (F1) and A3 (F2). F3 and F4 are optional. They go to `docs/known-debt.md` as one row each on DEGRADE.

Recommendation: the user supersedes D018 first. Then run `/fix` for F1 and F2 and recheck A5 and A3 only. The fixes are wording and one scenario, so a full new pass is not needed.
