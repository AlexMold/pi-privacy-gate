**reviewed:** HEAD~1..worktree@1a8f678 (changes/tool-result-images/, revision 3, untracked) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001, D002, D003, D004, D005, D006, D007, D008, D009, D010 | **recheckCondition:** F1, F2, F3 and F4 change requirements or contracts. After the revision that fixes them, run one pass limited to H1, H2, H5 and A3. F5 is mechanical, so it gets no new pass (rule 2b(a)). This is pass3. Record `pass3: 7 findings, requirements` in `## Annotations`.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks.md 1-7 | each task has a done state that you can check objectively | required | evaluated | PASS |
| A2 | tasks.md order | no task uses the output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy vs tasks and scenarios | each scenario has a test or a verify step that can show it | required | evaluated | FAIL (F2) |
| A4 | exact strings (P-C) | the user-facing strings have one literal form | required | evaluated | FAIL (F5) |
| A5 | Approach vs D001-D010, ADR-0001, SPEC A-1..A-3, D-1..D-5 | no conflict with an active row or an ADR | required | evaluated | PASS |
| A6 | task → delta trace, Files vs Context | every task traces to a requirement. No task touches code outside Context. | required | evaluated | PASS |
| H1 | missing requirement | the delta covers every behaviour that the tasks change | required | evaluated | FAIL (F1, F2) |
| H2 | ambiguous SHALL | each SHALL has one interpretation | required | evaluated | FAIL (F3) |
| H3 | untestable scenario | each THEN can be seen in a test or in the manual checkpoint | required | evaluated | PASS |
| H4 | storage change → Data design | a store change has a Data design section | required | evaluated | PASS |
| H5 | contract gap between tasks | each interface that one task gives to another is specified | required | evaluated | FAIL (F2, F4) |
| T-shape | task titles | no title contains "and" | required | evaluated | PASS |
| O5 | escape hatch for screenshots | the documented escape hatch works for the tools that it names | optional | evaluated | DEGRADE (F6) |
| O6 | notice vs analyze model lookup | the warning and analyze use the same lookup rule | optional | evaluated | DEGRADE (F7) |
| A7 | refusal space | this pass covers A1-A6 and the spec-hole checks only | optional | notApplicable | — |
| P-B | 64 Mi bound value | the user decides the bound | required | notApplicable | The Phase 4 approval gate decides the value. This is not a finding for this pass. |

### Findings

**F1 (H1/H5, required, requirements). An allowlisted image can be withheld when the detector is not installed.**
- `isAllowed` (`extensions/index.ts:81-88`) reads the module variable `config`. It returns `false` when `config` is null.
- Only `initGate()` sets `config` (`extensions/index.ts:30-36`). In managed mode with no detector, `session_start` does not call `initGate()` (`extensions/index.ts:252-254`).
- The current handler calls `initGate()` before `isAllowed` (lines 270-272). Task 3 changes this into a deps object (`allowed`, `gate-or-null`), and the spec does not give the evaluation order.
- Failure: managed mode, detector not installed, `session:<id>` allowlisted. The extension computes `allowed` before `initGate()`, so `allowed` is `false` and the image is withheld. This breaks D006 when D007 applies.
- The "allowlisted" scenario does not cover the case where the gate is null.
- Fix: state that the config loads before the allowlist check, whatever the detector state. Add the scenario "allowlisted, gate null → `undefined`" to the delta and to the task 4 acceptance.

**F2 (H5/A3/H1, required, requirements). The "local model not found" path has no unit-level contract.**
- Task 6 makes `analyzeWithheld` take `supportsImages`. A boolean cannot say "not found".
- The spec puts model resolution in the extension. No unit test drives the extension.
- The task 6 acceptance still requires scenario "local model not found" to pass in `test/analyze.test.ts` with 0 completion calls. No test in that file can show it.
- In the current code, `analyzeWithheld` calls `get(fileRef)` first (`src/analyze.ts:54`). The model lookup happens later, inside `complete` (`extensions/index.ts:351-356`). If the extension resolves the model first, an unknown key plus a missing model gives "not found" instead of "no withheld content with key". This changes text-only behaviour. The delta does not state the new precedence.
- The spec does not give the position of the new parameter. "Existing text-only analyze tests unchanged" needs the parameter to be optional, or to come after `modelRef`.
- Fix: specify the `analyzeWithheld` signature, for example a `resolveModel` dependency or a three-state value. State the order of the key check and the model check. Put the not-found test where a test can reach it.

**F3 (H2, required, requirements). "Oldest" has two meanings after a replace.**
- `store.put` uses `Map.set` (`src/store.ts:21`). A replace keeps the old insertion position but sets a new `ts`.
- If eviction uses Map order, a re-put entry is evicted as the oldest. If eviction uses `ts`, it is the newest.
- Scenario "same result withheld twice" checks the count only. It does not check the age.
- Fix: define "oldest" (smallest `ts` or first insertion) and say what a replace does to the age. Add one THEN line for it.

**F4 (H5, required, requirements). Task 2 names a store API that does not exist.**
- `src/store.ts` is a module-level `Map` with free functions. It has no constructor.
- Task 2 says "a constructor/test parameter for tests". The spec does not name the setter, the factory or the reset function.
- The store has no reset. Tests in `test/store.test.ts` share one `Map`, so the eviction-order tests depend on test order. `test/analyze.test.ts` also writes to the same module store.
- Fix: name the exact API for the bound and for test isolation, for example `setImageBound(n)` and `clear()`, or a `createStore(bound)` factory. Add it to the Data design section.

**F5 (A4, required, mechanical). The `<mimes>` format is not exact.**
- P-C states that the strings are exact. "Comma-separated" allows `image/png,image/jpeg` and `image/png, image/jpeg`.
- The spec does not say whether two blocks of the same type give `image/png, image/png` or one `image/png`.
- Both the placeholder and the notice use `<mimes>`.
- Fix: give the separator literal and the duplicate rule. Add a scenario with two images.

**F6 (O5, optional → DEGRADE). `/privacy-allow file:` does not work for screenshot tools.**
- `isAllowed` matches `file:` entries only against `input.path` (`extensions/index.ts:85-86`). Browser and desktop screenshot tools usually have no `path` input.
- For these tools only `session:<id>` works, and that turns the gate off for the whole session.
- The proposal Notes and task 7 call `/privacy-allow` "the escape hatch" for screenshots, but they do not give this limit.
- Fix: state the limit in the README section (task 7). Add one row to `docs/known-debt.md`.

**F7 (O6, optional → DEGRADE). The warning and analyze can disagree about the model.**
- `imageNotice(cfg, find)` uses `find` with no refresh.
- Analyze refreshes the registry once before it reports "not found" (D-6 requirement, `extensions/index.ts:351-355`).
- Result: `/privacy-status` can show "is not in the model registry", and then analyze finds the same model.
- Fix: state the limit in the warning text, or give `imageNotice` the same refresh rule. Add one row to `docs/known-debt.md`.

### Verdict: BLOCK

The required checks A3, A4, H1, H2 and H5 failed. F1-F4 are requirements-class, so after the revision one fresh spec-critic pass is needed for H1, H2, H5 and A3 only. F5 is mechanical. F6 and F7 each go to `docs/known-debt.md` as one DEGRADE row. I did not edit any files.
