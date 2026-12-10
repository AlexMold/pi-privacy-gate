**reviewed:** HEAD~1..worktree@1a8f678 (changes/tool-result-images/, untracked) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001, D002, D003, D004, D005, D006, D007, D008, D009 | **recheckCondition:** run one more pass after the author changes the requirements for F1, F2, F3 or F5. If the revision only changes acceptance strings or greps (F4, F6, F7), record `recheck: mechanical, no pass` (rule 2b(a)).

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks.md 1-7 | each task has a done state that you can check objectively | required | evaluated | FAIL (F4) |
| A2 | tasks.md order | no task uses the output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy vs tasks and scenarios | each task and scenario has a test or verify step | required | evaluated | FAIL (F5, F6) |
| A4 | acceptance and SHALL wording | criteria are behaviour, not vague | required | evaluated | FAIL (F3, F7) |
| A5 | Approach vs D001-D009, ADR-0001, SPEC D-1..D-5 | no conflict with an active row or ADR | required | evaluated | PASS |
| A6 | task → delta trace | every task traces to a delta requirement or the SPEC.md note | required | evaluated | PASS |
| H1 | missing requirement | the delta covers every behaviour the tasks change | required | evaluated | FAIL (F1, F2) |
| H2 | ambiguous SHALL | each SHALL has one interpretation | required | evaluated | FAIL (F3) |
| H3 | untestable scenario | each THEN can be observed in a test or a verify step | required | evaluated | FAIL (F5) |
| H4 | storage change → Data design | a store change has a Data design section | required | evaluated | PASS |
| H5 | contract gap between tasks | each interface that one task gives to another is specified | required | evaluated | FAIL (F6) |
| T-shape | task titles | a title that contains "and" is split | required | evaluated | FAIL (F7) |
| O3 | store key separation | the key derivation cannot make a text key and an image key collide | optional | evaluated | DEGRADE (F8) |
| O4 | analyze error texts | each error states the true cause | optional | evaluated | DEGRADE (F9) |
| A7 | refusal space | not in scope for this pass (A1-A6 only) | optional | notApplicable | — |
| P-B | 64 MiB bound | the user has decided the bound | required | notApplicable | The delta uses a PROPOSED value. The Phase 4 approval gate decides it. Not a finding for this pass. |

### Findings

**F1 (H1, required). The image byte bound has edge cases that the spec does not cover.**
- The spec does not say what happens when one image is larger than 64 MiB. The put can evict every image entry and the total is still above the bound.
- The spec does not say whether the entry that is being put can be evicted.
- The spec does not say how a put to an existing key is counted. Two identical results give the same key. `Map.set` replaces the entry. The image bytes can then be counted twice.
- The spec does not give the unit of "data length". It can be base64 characters or decoded bytes. "64 MiB" has a different value for each unit.
- Add one scenario for each of these cases to "Distinct image results stay distinct in the side-store".

**F2 (H1, required). The `/privacy-status` warning conflicts with the early returns in the current command.**
- `extensions/index.ts:203-204` returns when `loadConfig` throws.
- `extensions/index.ts:209` returns when the managed detector is not installed.
- On these paths the scenario "status with a text-only local model" cannot emit the warning.
- The spec also does not say what `<p>/<m>` is when `localModel` is not valid (D-2). It does not say whether the warning is emitted together with the D-2 warning at `extensions/index.ts:219`.
- `/privacy on` (`extensions/index.ts:133-140`) does not read the config. The spec does not give the source of the local model for that command.
- Specify where the warning goes in each command, and what the warning does on the D-2 path and the not-installed path.

**F3 (H2/A4, required). The spec does not say if diffMask applies to an entry that has text and an image.**
- The delta says "the layer-1 diff has no text source for images, D009".
- D009 says that the diff does not apply to "image-only entries".
- A mixed entry has a text source in `content`. The spec does not say if `diffMask(masked, entry.content)` runs for it.
- The task 6 acceptance covers only image entries and text-only entries.
- Add a scenario for mixed entries, and an acceptance bullet to task 6.

**F4 (A1, required). The grep in task 5 passes when only one command is wired.**
- `grep -c imageWarning extensions/index.ts` ≥ 2 also counts the `import { imageWarning }` line.
- One import and one call give 2. The criterion then passes with only `/privacy on` or only `/privacy-status` wired.
- Grep for the call form only, or require a count of 3 or more.

**F5 (A3/H3, required). No step verifies the warning scenarios.**
- Scenario "enable with a text-only local model" requires the warning "once, after the gate-ON notice".
- The Testing Strategy excludes the Pi wiring and uses grep only. A grep cannot show the count or the order.
- The task 5-7 checkpoint covers only the image notice and the placeholder. It does not cover the warning.
- Add the warning, its count and its order to the checkpoint manual run, or test them through extracted command handlers.

**F6 (A3/H5, required). The claim lint does not check the new test files.**
- The Testing Strategy states that each new test file cites claim IDs, and that `lint:claims` checks this.
- `scripts/lint-claims.ts:13` has a fixed list, `GATE_TEST_FILES`. This list does not include `toolResult.test.ts`, `vision.test.ts` or `store.test.ts`.
- No task lists `scripts/lint-claims.ts` in its Files.
- The `npm run lint:claims` gates in task 1 and in the checkpoints then do not check the A-4 and D-6 citations.
- Add the three files to `GATE_TEST_FILES` in a task, or remove the claim from the Testing Strategy.

**F7 (A4/T-shape, required, mechanical).**
- The task 7 acceptance says "contains the warning string verbatim". The warning string contains the template `<p>/<m>`. The literal to grep for is not given. Give the exact literal.
- The task 1 title contains "and" ("Claim register entries A-4, D-6 and the D-3 image limit"). Split the task, or record a reason for the exception.

**F8 (O3, optional → DEGRADE).**
- The key is derived from text, `mimeType` and `data` with no separator and no domain tag.
- A text-only key is `sha256(content)`. An image entry with text T, mime M and data D can then get the same key as a text-only entry whose content is `T+M+D`.
- A collision replaces an entry. `privacy_analyze` then reads the wrong content.
- Specify a separator or a type prefix for keys of image entries.

**F9 (O4, optional → DEGRADE).**
- A model that is not found gives the error "does not accept images". The true cause is a missing registry entry. The current code at `extensions/index.ts:351-356` refreshes the registry and reports "not found".
- An evicted key gives "no withheld content with key ... Ask the user for the correct key". The user cannot supply a key that was evicted.
- Give separate error texts for the not-found cause and the evicted cause.

### Verdict: BLOCK

Required FAIL: A1, A3, A4, H1, H2, H3, H5, T-shape. F1, F2, F3 and F5 are requirements-class, so after the next revision one fresh spec-critic pass is needed for those check IDs only. F8 and F9 go to `docs/known-debt.md` as DEGRADE rows.
