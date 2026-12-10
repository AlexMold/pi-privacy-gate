reviewed: HEAD~1@3e6959e (working tree, revision 10) | reviewedBy: spec-critic (fresh context) | decisionLog: D001-D023 (all active except D015, superseded by D019) | recheckCondition: re-run when a requirement, task acceptance or Testing Strategy line changes. Wording-only edits earn no pass (2b(a)). A recheck names only F1, F2 and F3.

Pass 10 on revision 10. No gate log exists; I judged the artifacts only. `specs/` does not exist, so the capability is new and the living spec is legacy `SPEC.md`.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks 1-7, DT-1..DT-3 | each task carries risk, size, Acceptance, Verify, Depends, Files | required | evaluated | PASS |
| A2 | dependency order | no task uses output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy vs scenarios | every scenario has a test plan that can produce it | required | evaluated | FAIL (F1) |
| A4 | acceptance | criteria are observable | required | evaluated | PASS |
| A5 | decision conflict | approach agrees with active rows D001-D023 | required | evaluated | FAIL (F2) |
| A6 | scope leak | every task traces to a delta requirement | required | evaluated | PASS |
| A7 | refusal space | limit class named on DT-1 (D019), DT-2 (D021), DT-2b (D020), DT-3 (D023) | required | evaluated | PASS |
| H-missing | requirement coverage | no behavior without a requirement | required | evaluated | FAIL (F3) |
| H-ambiguous | SHALL wording | each SHALL has one reading | required | evaluated | PASS |
| H-storage | Data design | present for the store change | required | evaluated | PASS |
| H-contract | contract gap between tasks | DT-2b wrapper and `store.ts` API agree | required | evaluated | FAIL (F3) |
| H-judgement | optional judgement checks | see F4, F5 | optional | evaluated | DEGRADE |

## Findings

**F1 — A3, required. The fault mechanism cannot drive the concurrency scenario.**
- The Testing Strategy says the fake `ctx.ui.notify` throws on every call, and that this is the one mechanism.
- Scenario "concurrent call keeps its entry" needs A's notice to succeed and B's notice to throw.
- A fake that throws on every call makes A fail too. A rollback then runs on A, and the scenario cannot reach its stated THEN.
- Fix: say that the fake throws per call (for example, a per-call switch), or name another mechanism.

**F2 — A5, required. The proposal contradicts the delta and the decision log.**
- Approach says the change alters pre-change text-only behaviour "in two cases only" (an unloadable config and an exception on the text path).
- The delta and D023 add two more cases:
  - a malformed element, including a text block whose `text` is not a string;
  - `event.content` that is not an array.
- The proposal Decisions section lists "D015-D017" as the discovered-task decisions. D018-D023 are logged but not named there.
- Fix: list the four cases in Approach and cite D018-D023.

**F3 — H-missing and H-contract, required. The rollback precondition cannot be built from the stated API.**
- The delta and DT-2b say the `put` wrapper records "whether `get(key)` was defined just before that `put`".
- The key is derived inside `put`, so the wrapper does not know it before the call.
- The store API lists `put`, `get`, `list`, `setImageBound`, `clearStore` and `remove`. It has no exported key function.
- Neither the delta nor the DT-2b Files list says how the wrapper learns that the key existed before. A `list()` snapshot or a key-derivation export would do it.
- Scenario "pre-existing key survives a failed call" depends on this, so the implementer would choose an undocumented contract.
- Fix: name the mechanism and the file that owns it.

**F4 — optional, DEGRADE. "Config cannot be loaded" is not defined for a missing file.**
- `loadConfig` returns defaults when the file is absent.
- The delta does not say that a missing file loads and only invalid JSON fails.
- A fresh install with the gate active could be read as "blocks every tool result".
- A scenario for a missing file is missing.

**F5 — optional, DEGRADE. The state between DT-2 and DT-2b ships a false string.**
- "Checkpoint after DT-1 and DT-2" asks for human review at a state where the D016 text says "This call stored nothing", before the rollback (DT-2b) exists.
- The "Build order" line also omits that checkpoint.
- Either move the checkpoint after DT-2b or state the interim limit.

Known-debt rows already cover the stale PROPOSED label and the unbounded `<mimes>` count. I did not repeat them.

## Annotation lines to append
- `pass10: 5 findings (3 required F1-F3, 2 optional F4-F5), requirements (F1, F3); F2 mechanical`
- Convergence gate 2b(b): not triggered. F1 and F3 are requirements-class.
- F4 and F5 are new DEGRADE rows for `docs/known-debt.md`.

## Verdict
**BLOCK** (3 required checks failed: A3, A5, H-contract/H-missing). Recommend one more critic pass after F1-F3 are fixed.
