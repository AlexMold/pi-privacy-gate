I've read the artifacts and checked the claims against the code. Next is the report.

**reviewed:** HEAD~1..working tree @ 941a8cd (revision 14, DT-4 and DT-5) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001-D014, D016, D017, D019, D021-D027 (active; D015, D018, D020 superseded) | **recheckCondition:** re-run after F1 is fixed. Name only the check IDs A5, A6 and H3. Pass13 findings F1-F5 are settled and stay closed.

| ID | Subject | Criterion | Requirement | State | Result |
|---|---|---|---|---|---|
| A1 | tasks DT-4, DT-5 | Done-state is checkable | required | evaluated | PASS |
| A2 | dependency order | Task N uses no output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy | Each task has a matching test plan | required | evaluated | PASS |
| A4 | acceptance text | Acceptance names behavior | required | evaluated | PASS |
| A5 | decision conflict | No conflict with active rows D001-D027 | required | evaluated | PASS |
| A6 | scope leak | Every task traces to a requirement, inside the proposal Context | required | evaluated | FAIL (F1) |
| A7 | refusal space | Limit class named on parser or shape tasks | required | evaluated | PASS |
| H1 | missing requirement, ambiguous SHALL | Each behavior has a SHALL and a scenario | required | evaluated | PASS |
| H2 | untestable scenario | Each THEN is observable | required | evaluated | PASS |
| H3 | contract gap between tasks | DT-5 and the delta use one contract | required | evaluated | FAIL (F1) |
| H4 | storage change | Data design section exists | required | notApplicable | DT-4 and DT-5 do not change storage |
| H5 | judgement checks | Optional findings go to `known-debt.md` | optional | evaluated | DEGRADE (F2, F3) |

**F1 (A6, H3, required).** DT-5 names a wrong debt row as its limit-class record.
- DT-5 says user messages with a null gate "still pass (known-debt D002 scope row)".
- The D002 row covers images in user messages. It does not cover a null gate.
- The `context` hook passes user messages when `initGate()` returns null: `if (!g) return undefined` at `extensions/index.ts:302`.
- DT-5 acceptance deletes the row "Managed detector not installed". After that, no row records the null-gate pass for user messages.
- D027 says it closes D-1 for the null gate. The `context` hook breaks D-1 on the same condition, and the delta does not say so.
- Fix: add a known-debt row for the `context` hook with a null gate. Cite that row in DT-5. Name the gap in the delta.

**F2 (H5, optional, DEGRADE).** The delta does not say that `privacy_analyze` cannot run on a detector_down entry with a null gate.
- `placeholderText` tells the user to use `privacy_analyze`.
- Proposal Notes state that `privacy_analyze` needs the detector for the D-3 re-scan.
- With a null gate, the text is withheld and cannot be read. The escape hatch is `/privacy-allow session:<id>`.
- No scenario or README item states this.

**F3 (H5, optional, DEGRADE).** D027 says "no new strings", but the notice reason `gate unavailable` is a new fixed string.
- The delta fixes the exact text, so the contract holds.
- The decision text is inaccurate. The evaluation-order list also has no entry for the gate-null step.

**Settled and not re-reported:** pass13 F1-F5 are fixed in revision 14. I checked each against the artifacts:
- The D027 text-only exception is in the delta.
- The D-1 claim row sentence is in DT-5.
- The task 7 grep for "before /privacy-setup" is present.
- The Goal and Context name D027.
- The scenario for both null-gate causes is present.

**Process:**
- No gate log exists for this pass. I judged the artifacts only.
- `annotations pass14` is not recorded in `proposal.md`. The pass count line is missing. Rule 2b(d) needs it.
- Run another critic pass after F1 is fixed. Name only A6 and H3.

**Verdict: BLOCK.** Two required checks failed: A6 and H3. Both come from F1. F2 and F3 go to `docs/known-debt.md` as DEGRADE rows.
