**reviewed:** changes/tool-result-images @ 3e6959e, diff HEAD~1, scope spec, revision 7
**reviewedBy:** spec-critic (fresh context)
**decisionLog:** D001, D002, D003, D004, D005, D006, D007, D008, D009, D010, D011, D012, D013, D014, D015, D016, D017 (all active)
**recheckCondition:** Recheck only A3, A5, A6, H-contract and H-checkpoint after the author fixes F1-F5. Skip the mechanical F6.

Living spec: `specs/` does not exist. The capability is new and `SPEC.md` is the baseline. This is already stated in the change and logged in known-debt O1.

| Check | Subject | Criterion | Requirement | State | Result |
|---|---|---|---|---|---|
| A1 | tasks | done-state checkable | required | evaluated | PASS |
| A2 | tasks | dependency order | required | evaluated | PASS |
| A3 | tasks, Testing Strategy | each task has a test plan reachable through the named harness | required | evaluated | FAIL (F2, F4) |
| A4 | delta, tasks | acceptance states behavior | required | evaluated | PASS |
| A5 | proposal, delta, decision-log | no conflict with active rows; strings are true | required | evaluated | FAIL (F1) |
| A6 | tasks, delta | every task traces to a requirement; no scope leak | required | evaluated | FAIL (F3) |
| A7 | tasks | parser or normalizer names limit class or has a corpus | required | evaluated | PASS (the D015 regex is a fixed pattern with scenario cases) |
| H-requirement | delta | no missing requirement | required | evaluated | FAIL (F4, F5) |
| H-SHALL | delta | no ambiguous SHALL | required | evaluated | FAIL (F5) |
| H-scenario | delta | scenarios are testable | required | evaluated | FAIL (F2) |
| H-data | proposal | storage change has a Data design section | required | evaluated | PASS |
| H-contract | tasks 3-4, DT-1..DT-3 | no contract gap between tasks | required | evaluated | FAIL (F2, F3) |
| H-checkpoint | tasks | checkpoint every 2-3 tasks | required | evaluated | FAIL (F7) |
| H-doc | proposal, tasks | artifacts match the current revision | optional | evaluated | DEGRADE (F6) |

## Findings

**F1 (A5, required).** Two fixed strings state something the delta allows to be false.
- The D016 placeholder says `Nothing was kept for privacy_analyze.`
- The D016 notice says `not stored`.
- The D017 text says `Nothing from this result was kept or sent.`
- Scenario "notify throws after the store" lets the `put` entry remain in the side-store.
- The "Tool result handling fails closed" requirement says an exception after `put` may leave the entry in the store.
- D016 in the decision log says "nothing stored" without that exception.
- A user can then call `privacy_analyze` on content the string said was not kept.
- Fix: use wording that is always true, or require rollback of the entry in the catch path. Align D016 with the choice.

**F2 (A3, H-scenario, H-contract, required).** Two scenarios cannot be driven through the named harness.
- Scenarios "exception on the text path" and "notify throws after the store" need `put` to throw.
- The `hook:` harness loads `extensions/index.ts` with a fake `pi`. It has no seam for `put`.
- The Testing Strategy offers "an oversized/hostile fixture or a module seam named by the implementer".
- The implementer picks the seam. The spec does not name one.
- A test can therefore pass without the real `put` throwing.
- Fix: name one fault-injection mechanism in `tasks.md` and say which task creates it.

**F3 (A6, H-contract, required).**
- DT-1 and DT-2 list `changes/tool-result-images/specs/tool-result-gate/spec.md` under Files.
- D013 says the strings are exactly as written in the delta.
- The implementer SHALL NOT edit the contract it builds against.
- The delta already holds the D015 and D016 text, so those two Files entries are stale.
- Fix: remove the delta path from the DT-1 and DT-2 Files lists.

**F4 (H-requirement, A3, required).** D016 and D017 add new normative behavior with no claim ID.
- The behaviors are fail-closed on exceptions and block on an unloadable config.
- The registry gets only A-4 and D-6 (task 1, D014).
- Tests must cite register IDs (D014 rationale: `lint:claims`).
- DT-3 gives `npm run lint:claims` as acceptance, but no claim exists to cite.
- This behavior is also not in `SPEC.md` or the README requirement ("The user is told…").
- Today an invalid config passes text results. After DT-3 it blocks every tool result. Users see that change with no documentation.
- Fix: add a claim row (for example A-5) and a task that registers it. Add a README line.

**F5 (H-SHALL, required).** Three cases have no defined outcome.
- A result has a malformed non-image element and an unloadable config. The D017 "gate failed" row and the config row both apply. No precedence is stated.
- `event.content` is not an array. The validation rule is silent. This maps to the "exception" rows by accident.
- A text block with a non-string `text` is now a D017 block. Before this change the code filtered it out. The "text-only result unchanged" scenario therefore needs an explicit exception.
- Fix: add one precedence sentence and one scenario for the non-array `content` case.

**F7 (H-checkpoint, required).** No checkpoint covers DT-1..DT-3.
- The "Checkpoint after tasks 3-4" comes before the DT tasks.
- DT-1..DT-3 are three `risk: high` tasks. The next checkpoint (after tasks 5-7) does not list them.
- Task 4 stays unchecked until DT-1 and DT-2 land.
- Fix: add "Checkpoint after DT-1..DT-3", or fold the DT tasks into the checkpoint after tasks 3-4.

**F6 (H-doc, optional → DEGRADE, mechanical).** Several lines in `proposal.md` are stale.
- The header says "Revision 5 … after pass4"; the artifacts are at revision 7.
- The Decisions section lists P-A..P-D as "Proposed" although they are logged as D011-D014.
- The Status line does not mention revisions 6-7.
- The F7 row in known-debt is `open`, not `DEGRADE`. This is acceptable because the user scoped it out.

## Verdict: BLOCK

Reason: A3, A5, A6, H-requirement, H-SHALL, H-scenario, H-contract and H-checkpoint are required and failed. Next step: fix F1-F5 and F7, then run one recheck pass limited to those check IDs. F6 goes to `docs/known-debt.md` as one DEGRADE row.
