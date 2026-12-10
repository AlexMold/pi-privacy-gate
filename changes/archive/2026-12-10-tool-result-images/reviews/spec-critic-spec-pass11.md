**Report: spec-critic pass on tool-result-images**

reviewed: changes/tool-result-images (revision 11) diff HEAD~1 @ 3e6959e | reviewedBy: spec-critic (fresh context) | decisionLog: D001-D023 (all active) | recheckCondition: re-run when the F1 rollback rule or the task 4 size changes. A rewording of strings alone earns no pass.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks 1-7, DT-1..DT-3 | each task has risk, size, ≤3 acceptance, verify, depends, files | required | evaluated | FAIL (F2) |
| A2 | dependency order | no task uses output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy | each task has a test plan | required | evaluated | PASS |
| A4 | acceptance wording | each condition is observable | required | evaluated | PASS |
| A5 | decision conflict | no conflict with the active rows D001-D023 or with ADRs | required | evaluated | FAIL (F1) |
| A6 | scope leak | each task traces to a delta requirement | required | evaluated | PASS |
| A7 | refusal space | each parser or normalizer names its limit class | required | evaluated | PASS (D019, D021, D020, D023 named) |
| H-missing | missing requirement | each behavior has a SHALL | required | evaluated | FAIL (F1) |
| H-ambiguity | ambiguous SHALL | each SHALL has one reading | required | evaluated | PASS |
| H-untestable | untestable scenario | each THEN is observable | required | evaluated | PASS |
| H-data | storage change | Data design section exists | required | evaluated | PASS |
| H-contract | task-to-task contract | the interfaces match across tasks | required | evaluated | PASS |
| H-convergence | rule 2b(d) | each requirements revision has a pass line or a `recheck:` line | required | evaluated | FAIL (F3) |
| H-bookkeeping | header consistency | revision numbers and approval ranges match across artifacts | optional | evaluated | DEGRADE (F4) |

**Findings**

**F1 (A5 and H-missing, required, FAIL).** The rollback rule in D020 and the delta breaks for identical concurrent results.
- The rule removes a key only when it was absent from the `list()` set taken before that call's `put`.
- Two identical image results hash to the same key.
- Call A runs `put` and adds the key. Call B takes its `list()` set afterward. B sees the key as pre-existing and succeeds.
- A then fails after `put`. A saw the key as new, so it calls `remove(key)`.
- B's entry is deleted. B's placeholder still tells the user to analyze with that key. `privacy_analyze` then returns "no withheld content".
- D020 says it protects parallel calls, but no scenario covers the same-key case. "Pre-existing key survives" covers only sequential calls.
- Fix: add a requirement and a scenario for the same key held by two live calls. Examples are a per-key reference count, or removal only when no other call holds the key.

**F2 (A1, required, FAIL).** Task 4 has size `S`. It lists 3 files: `src/toolResult.ts`, `src/gate.ts`, `test/toolResult.test.ts`.
- The sizing rule says S is 1-2 files and M is 3-5 files.
- Task 4 is `risk: high` and still open. Task 3 has the same defect with 4 files, but it is already closed.
- Fix: set task 4 to `M`.

**F3 (H-convergence, required, FAIL).** `## Annotations` ends at "revision 11 response". It has no `pass11:` line and no `recheck:` line.
- F3 in revision 11 adds a put wrapper that `extensions/index.ts` owns. That is a requirements-class change.
- The rule needs one counted pass for it. The cap is not checkable from the artifact.
- Fix: the author records this pass as `pass11: 3 findings, requirements` after reading this report.

**F4 (H-bookkeeping, optional, DEGRADE).** The status lines disagree across artifacts.
- `proposal.md` line 3 says "Revision 10". `tasks.md` and the delta say revision 11.
- `tasks.md` line 3 says approval covers D015-D021. D022 and D023 are also approved.
- This is the same class as the known-debt row "spec-critic pass7 F6". Add no new row. Refresh the header lines at the next edit.

**Not re-reported (already in `docs/known-debt.md`):**
- The missing-file config case (pass10 F4).
- The interim "stored nothing" text between DT-2 and DT-2b (pass10 F5).
- The unbounded `<mimes>` list.
- The managed detector not installed.

**Verdict: BLOCK** (3 required checks failed: A1, A5/H-missing, H-convergence; 1 optional finding, DEGRADE).

**Recommendation:** after F1-F3 are fixed, run one more requirements-class pass. Name only the check IDs A5 and H-missing in that recheck.
