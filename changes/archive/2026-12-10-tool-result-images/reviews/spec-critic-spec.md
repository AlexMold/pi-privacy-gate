**reviewed:** HEAD~1..working tree @2caecf4 (revision 15, fix T4) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D027, D028, D029, D030, D031 (all active; D001-D026 not re-read in full) | **recheckCondition:** re-run after the two D031 scenarios move under Requirement "Distinct image results stay distinct in the side-store" and the Fix T4 task gains a `Depends:` field. Findings F1 and F2 are requirements-class and earn one recheck pass. Findings F3-F5 are optional.

Nothing was run. Gate log: none for this pass.

| ID | Subject | Criterion | Requirement | State | Result |
|---|---|---|---|---|---|
| A1 | Fix T4 task | The done-state is checkable | required | evaluated | PASS: both named scenarios plus `grep -c "spec-critic O3" docs/known-debt.md` = 0 |
| A1 | Checkpoint after tasks 5-7 | Checked boxes match what was done | optional | evaluated | FAIL: F4 |
| A2 | Task order | No task uses the output of a later task | required | evaluated | PASS |
| A3 | Fix T4 test plan | The task has a test plan and a RED reason | required | evaluated | PASS: RED reason is stated, both scenarios are named |
| A4 | Fix T4 acceptance | The criteria state behavior | required | evaluated | PASS |
| A5 | Fix T4 vs active decision-log rows | The task does not contradict an active row | required | evaluated | PASS: D031 matches the delta and Data design; text-only key stays per D031 |
| A6 | Fix T4 vs delta | The task traces to a requirement | required | evaluated | PASS: the requirement is "Distinct image results stay distinct in the side-store" |
| A7 | Fix T4 | A named limit class or a differential test is present if the task adds a parser or normalizer | required | notApplicable | `keyOf` is a hash encoding. It does not parse or normalize. |
| H1 | Delta structure | Every scenario sits under its requirement | required | evaluated | FAIL: F1 |
| H2 | Task contract | Every task has all required fields | required | evaluated | FAIL: F2 |
| H3 | Requirement wording | Every SHALL is unambiguous | optional | evaluated | FAIL: F3 |
| H4 | Scenario testability | Each scenario has a WHEN trigger and an observable THEN | required | evaluated | PASS: the boundary-shift scenario collides under the old key and differs under the new key |
| H5 | Data design | The storage change has a Data design section that matches the delta | required | evaluated | PASS: proposal.md lines 70-73 match delta lines 72-76 |
| H6 | Unverified scenarios | Every scenario in the delta has verification evidence | optional | evaluated | FAIL: F5 |
| H7 | Debt ledger | The closed debt row is deleted. New rows use the verdict column. | required | evaluated | PASS: the Fix T4 task orders the O3 deletion, and the grep acceptance covers it. The D030 rows use `open`, not `DEGRADE` (see F5). |

## Findings

**F1 (H1, required, requirements-class).** Two D031 scenarios are in the wrong place.
- The scenarios "boundary shift does not collide (D031)" and "text-only entry never equals an image entry key (D031)" sit at the end of the delta file.
- They come after `## REMOVED Requirements` and its `(none)` line (spec.md lines 321-331).
- They belong to the requirement "Distinct image results stay distinct in the side-store" (line 69).
- At the Phase 7 merge, they parse as children of REMOVED. The merge can drop them or fail.
- Fix: move both scenarios under that requirement, after the existing scenarios at lines 86-100.

**F2 (H2, required, requirements-class).** The task "Fix T4 (cycle 1, class: store key)" has no `Depends:` field.
- The task format requires `Depends: <none|task N>`.
- The task changes `keyOf`, which task 2 created.
- Fix: add `Depends: 2`.

**F3 (H3, optional).** The term "image-holding entry" has no definition. The delta does not say which key applies to an entry with `images: []` or `images` undefined.
- Fix: write "an entry with at least one image" and "an entry with no images".
- A second gap is the UTF-8 encoding of lone surrogates. They encode as U+FFFD, so two `content` strings that differ only in lone surrogates share a key.
- The impact is small, but the sentence "Two entries differing in any field never share a key" is then false.
- Fix: weaken that sentence, or name the limit.

**F4 (A1, optional).** The boxes and the task text contradict each other.
- Task 6 and the checkpoint after tasks 5-7 are `[x]`.
- The task 6 line still says "checkbox stays open until the manual image-capable-model run".
- The checkpoint line still says "the task 6 checkbox then stays open".
- D030 gives the user's reason to close both, but the stale text remains.
- Fix: replace the stale sentences with a pointer to D030.

**F5 (H6, optional).** D030 leaves the scenario "real image-capable model" without verification.
- The living spec will receive the scenario at the merge, but no run verified it.
- The two D030 rows in `docs/known-debt.md` use `open` in the verdict column. The skill format expects `DEGRADE`.
- Fix: mark the scenario as unverified in the merge, or change the verdict cells to `DEGRADE`.

## Verdict: BLOCK

Required checks H1 (F1) and H2 (F2) failed. Optional findings F3-F5 go to `docs/known-debt.md` as DEGRADE rows, not into the fix loop.

Recommend `/fix` for F1 and F2 only. Then run one recheck that names only H1 and H2 and bars re-reporting of settled findings. After that, run the ship re-run of the test-engineer and security-auditor as the Fix T4 task states.
