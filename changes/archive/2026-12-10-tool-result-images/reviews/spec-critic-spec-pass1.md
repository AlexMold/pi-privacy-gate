# Spec review: tool-result-images

**reviewed:** HEAD~1..HEAD@1a8f678 + untracked working-tree artifacts `changes/tool-result-images/` (the change files are not in the diff) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001, D002, D003, D004, D005 (all active) | **recheckCondition:** a requirements-class revision of `proposal.md`, `tasks.md` or `specs/tool-result-gate/spec.md`. On recheck, look only at the failed check IDs below.

Living spec: `specs/` does not exist. The delta declares the new capability `tool-result-gate`. The current gate behaviour exists only in the legacy `SPEC.md` (A-1..A-3, D-1..D-5). I read that file as the baseline.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks.md tasks 1-9 | each task has risk, size, ≤3 acceptance, verify command, depends, files | required | evaluated | FAIL |
| A2 | tasks.md order | no task uses the output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy vs tasks | each task has a matching test plan | required | evaluated | FAIL |
| A4 | acceptance wording | the criteria describe observable behaviour | required | evaluated | FAIL |
| A5 | Approach vs active rows / SPEC claims | no contradiction | required | evaluated | FAIL |
| A6 | tasks vs delta | each task traces to a delta requirement | required | evaluated | FAIL |
| H1 | delta | missing requirement | required | evaluated | FAIL |
| H2 | delta | ambiguous SHALL/MUST | required | evaluated | FAIL |
| H3 | delta scenarios | each THEN is observable | required | evaluated | FAIL |
| H4 | proposal | storage change has a Data design section | required | evaluated | FAIL |
| H5 | tasks | no contract gap between tasks | required | evaluated | FAIL |
| T-shape | task titles 6, 8 | a title with "and" is split | required | evaluated | FAIL |
| O1 | archive result | the living spec at archive describes the whole capability | optional | evaluated | DEGRADE |
| O2 | Approach | the rejected alternatives are named | optional | evaluated | DEGRADE |

## Findings

**A1 (FAIL).** Tasks 1-9 have no `Acceptance · Verify · Depends · Files` line. They also have no `risk` and no `size`. Task 9 "Version bump decided at /ship-change" is not a checkable action. Add the template line to each task.

**A3 (FAIL).**
- No test covers the D-6 warning in `/privacy-status` or in `/privacy on`. The Testing Strategy names only the probe parser.
- The Testing Strategy says "extend the context-serialization test". No such test exists in `test/`.
- No test drives the `tool_result` handler today. The "fake `ctx.ui.notify` recorder" harness is new work, and no task names it.

**A4 (FAIL).**
- Task 5 says "cache key includes an image digest (or image results bypass the cache)". The acceptance has two exclusive outcomes. Choose one.
- Proposal P3 defers the notice and placeholder wording "to confirm in the first tests". Wording is a user decision, so the implementer must not set it.

**A5 (FAIL).**
- Delta A-4 says an image result "MUST be withheld as a whole when the gate is active" and gives no exception. SPEC A-3 and `extensions/index.ts:272` make allowlisted content bypass the gate.
- Proposal Risks tells the user to use `/privacy-allow` for screenshots. That contradicts D001 "withheld unconditionally". State whether A-3 overrides A-4.
- Proposal item 6 cites "D003b". The log has D005 for this decision. Mechanical fix.
- The delta heading says "D-3 holds". The D-3 layer-1 diff (`src/analyze.ts:65`, `diffMask(masked, entry.content)`) needs a text source. An image-only entry has no text source, so numbers from a screenshot are not masked. D-3 does not hold for images. Name this as a limit class in a user decision, or specify a substitute.

**A6 (FAIL).** Task 8 (README) and task 9 have no requirement in the delta. Task 8's `docs/known-debt.md` row already exists (`docs/known-debt.md:5`), so that sub-task is a duplicate.

**H1 (FAIL).** The delta has no requirement for these cases:
- **Store key.** `put()` hashes `entry.content` (`src/store.ts:20`). Task 2 does not define the key for a block list. If the key hashes only the text, two image-only results collide on the hash of "". The second result then overwrites the first, and `privacy_analyze` reads the wrong image.
- **Detector not installed.** `extensions/index.ts:271` returns `undefined` when `initGate()` is null, so the image goes to the provider. The delta does not say whether the A-4 withhold depends on the detector.
- **Detector down with an image present.** Text scanning retries for `retryTimeoutSec` before it falls to `detector_down`. The delta does not specify the categories and notice for this path.
- **Placeholder for images.** Proposal item 3 says the placeholder "names" the image. The delta requires only that the notice names the image. `placeholderText` prints `0 chars` and `unknown` for an image-only result.
- **`/privacy-status` warning.** The requirement names it, but no scenario covers it.
- **Mixed result.** The delta does not say whether one notice or two notices fire, and does not say which categories they list.

**H2 (FAIL).**
- "When the gate is active" does not define the result for an allowlisted image or a missing detector (see A5, H1).
- "Accepts images" is defined only through Ollama `/api/show`. `localModel.provider` can be any registry provider. The delta does not define the result for a provider that is not Ollama.
- The probe needs an Ollama base URL, but the proposal says "Config: no new keys". The source of the URL is not specified.

**H3 (FAIL).** The THEN clause of scenario "clean text plus an image" is "the text is not returned without the image having been handled". A test cannot observe this clause. Replace it with an observable result, for example "the context receives only the placeholder".

**H4 (FAIL).** Task 2 changes the side-store from string content to a block list that holds base64 images. The proposal has no Data design section. The store is an unbounded in-memory `Map` (`src/store.ts:17`). Multi-megabyte screenshots on each browser tool call make it grow for the whole session. Specify the key derivation, a size or count bound, and eviction.

**H5 (FAIL).**
- Task 2 changes `WithheldEntry.content` to `string | ContentBlock[]`. Task 7 uses `entry.content` as a string in the prompt (`src/analyze.ts:61`) and in `diffMask`. No task defines the text view of a block list.
- Task 3 returns `{ text, images, hasImage }`, but the Approach says `{ text, images }`.
- The Approach says image results need "no detector call". Task 5's RED test sends two image-only results through `decide`. If images bypass `decide`, that test cannot fail, so the contract is undecided.
- `LocalCompleteFn` takes `userPrompt: string` (`src/analyze.ts:14`). No task changes this signature to carry images.
- Task 6 caches the probe result. No task defines how `privacy_analyze` gets that result.

**T-shape (FAIL).** Task 6 "Vision probe and config warning" and task 8 "Egress test and docs" have "and" in the title. Split each one.

**O1 (DEGRADE).** At archive, `specs/tool-result-gate/spec.md` will hold only the image requirements. A-1, A-2 and A-3 stay in `SPEC.md`. The living spec will then not describe the whole capability. Bring A-1..A-3 into the delta, or name a different capability.

**O2 (DEGRADE).** The pi-ai `Model` already declares `input: ModelInputModality[]` (`node_modules/@earendil-works/pi-ai/dist/types.d.ts:646`). That field can show image support for any provider, without an Ollama-specific probe. The Approach does not name it as a rejected alternative.

## Verdict: BLOCK

Eleven required checks failed. Two optional findings cause DEGRADE (O1, O2). Each one goes as a row into `docs/known-debt.md`.

After the next requirements-class revision, run another fresh-context spec-critic pass. That pass rechecks only A1, A3, A4, A5, A6, H1, H2, H3, H4, H5 and T-shape.
