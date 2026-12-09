# Stopped at the checkpoint after tasks 5–7

Tasks 5, 6 and 7 are built and reviewed. Tasks 5 and 7 are ticked. Task 6 is done and reviewed, but its box stays open until the manual run with an image-capable model, as `tasks.md` requires. `npm test` passes 180/180 and the claim lint is OK. Nothing is committed. This report is also saved as `changes/tool-result-images/reviews/build-stop-7.md`.

## Task 5: warn when the local model can't read images — DEGRADE

- I added `supportsImages()` and `imageNotice()` in the new `src/vision.ts`. A model counts as image-capable only when its `input` is a list that contains `"image"`; anything else counts as text-only.
- `/privacy on` shows the image warning right after the gate-ON notice. If the config fails to load, it shows nothing.
- `/privacy-status` shows it after the D-2 check and before the gate ON/OFF line.
- 11 tests in `test/vision.test.ts`, added to the claim-lint list. `imageNotice(` appears 2 times in `extensions/index.ts`.
- **Review:** one reviewer, verdict DEGRADE (`adversarial-task-5.md`). The 3 optional findings are now debt rows:
  - nothing tests the order of the two warnings in the commands
  - a newly added model can get a false "not in the model registry" warning, because the lookup does not refresh
  - a spacing nit
- **Gates:** `gates-task-5.log`. Two `exit:` lines in it were blank because of a shell quirk. The log is append-only, so I added the real exit codes (both 0) as a new entry and left the old lines as they were.

## Task 6: privacy_analyze over stored images — DEGRADE, box open

**What changed:**
- `analyzeWithheld` asks the resolver only when the entry has images.
  - `"yes"`: the images go to the local model.
  - `"no"` or `"not_found"`: it returns the exact error strings from the spec, and the model is never called.
- Text-only entries and unknown keys behave exactly as before.
- In the extension, a shared `findLocalModel` does the lookup plus one refresh. `resolveImageSupport` uses it with `supportsImages`, and `complete` builds the message with `buildAnalyzeMessage`.

**Tests, written first:**
- Before the change, 8 new tests failed for the expected reason: the images never reached the model, or a text-only model was still called.
- After the change, all 18 analyze tests pass and 180/180 in the full suite. The test file has the same hash before and after the change, so it was not edited after the failing run.
- Mutation testing did not run: StrykerJS isn't configured.

**Reviews:**

| Reviewer | Verdict | Findings (all optional) |
|---|---|---|
| security-auditor | PASS | none |
| web-performance-auditor | PASS | not a UI change |
| code-reviewer | DEGRADE | F1: the resolver and `complete` look up the model separately, so the "yes" isn't tied to the model that gets the images (local only). F2: the wording of the missing-resolver error. F3: the extension wiring is not unit-tested. |
| test-engineer | DEGRADE | F1 (same as code-reviewer F3). F2: no test for an unexpected resolver value. F3 (same as code-reviewer F1). |

These are 4 debt rows; I merged the duplicates.

## Task 7: README section "Images in tool results" — DEGRADE after one fix round

- The new section covers every item the task lists, and all 4 acceptance greps return 1.
- I also rewrote the "What it does not protect" bullet "Images in tool results. v1 scans text only.", because it now contradicted the new section.
- **First review: BLOCK on C2, finding F1.** The README said a broken `privacy-router.json` "blocks every tool result until you fix the file". But the extension keeps the first copy of the config that loads cleanly, so breaking the file mid-session blocks nothing.
- **Fix (cycle 1 of 3):** the D-7 sentence stays, and I added a sentence that states this limit.
  - The pinning grep went from 0 to 1, recorded in `gates-task-7.log`.
  - Re-review: C2 passes, verdict DEGRADE (`adversarial-task-7.md`; the first report is kept as `adversarial-task-7-cycle0.md`).
- 3 optional debt rows:
  - **F2:** the README doesn't mention that `/privacy-status` shows no image warning when it stops early (config error, or detector not installed).
  - **F3:** the README should say "image-only" when it explains where the backstop doesn't apply.
  - **F4:** a successful `/privacy-allow` reloads only the allowlist and config errors. The gate's other settings change only after a restart.

## What I need from you

1. **Manual runs** (I can't drive an interactive Pi session with a real model). Record both in `changes/tool-result-images/reviews/manual-checkpoint.md`:
   - **Image-capable model:** ask one question about a withheld PNG that shows a known word. If you have no such model, record `notRun` and why; the task 6 box then stays open.
   - **Text-only model** (`pi -e ./`): a tool that returns an image gives one `info` notice plus the placeholder. `/privacy on` shows the gate-ON notice, then the image warning, once. `/privacy-status` shows the image warning once, before the gate line.
2. **Checkpoint review.** Look at:
   - `src/vision.ts`
   - the image branch of `analyzeWithheld` in `src/analyze.ts`
   - the `privacy_analyze` and command hunks in `extensions/index.ts`
   - the README section

   The automated checkpoint item is green (180/180, lint OK), but I haven't ticked any checkpoint box.
3. **Decisions to confirm** (these are proposals; I logged nothing):
   - **P-H, config caching vs D-7.** The spec says an unloadable `privacy-router.json` blocks tool results, but the code reads the config once and keeps it. This doesn't let anything through, because the gate keeps using the last good config. The README now states the limit. Options:
     - (a) accept it as a documented limit (my recommendation)
     - (b) a Discovered Task to re-read the config on each tool result, or when the file changes. That changes `extensions/index.ts` and how D-7 behaves.
   - **P-I, no resolver passed.** The spec doesn't say what happens when `analyzeWithheld` gets no resolver. I made the default treat image support as unknown, which means "no": an explicit error, and the model is never called. Accept, or choose another wording? This is debt row "task 6 code-reviewer F2".
   - **Note (security-auditor, existed before this change):** the image path, like the text path, assumes `localModel` really runs locally (D003). Should the README say so? That's outside task 7, so I didn't add it.
4. **Optional findings:** 10 new debt rows in `docs/known-debt.md` (task 5: 3, task 6: 4, task 7: 3). Tell me if you want any of them fixed in this change.
5. **Commit:** your call. Use explicit paths only. The new gate logs need `git add -f`, because `*.log` is ignored.
   - **code:** `src/vision.ts`, `test/vision.test.ts`, `src/analyze.ts`, `test/analyze.test.ts`, `extensions/index.ts`, `scripts/lint-claims.ts`, `README.md`
   - **docs:** `docs/known-debt.md`, `changes/tool-result-images/tasks.md`
   - **reviews:**
     - `gates-task-5.log`, `gates-task-6.log`, `gates-task-7.log`
     - `adversarial-task-5.md`, `adversarial-task-7.md`, `adversarial-task-7-cycle0.md`
     - `code-reviewer-task-6.md`, `security-auditor-task-6.md`, `test-engineer-task-6.md`, `web-performance-auditor-task-6.md`
     - `build-stop-7.md`

After the checkpoint, with the manual runs recorded and task 6 ticked, every task is done and the next step is `/ship-change`.
