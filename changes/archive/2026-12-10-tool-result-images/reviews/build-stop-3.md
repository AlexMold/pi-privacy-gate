**Stopped: the checkpoint after DT-1 and DT-2 is due.** Both tasks are done with verdict DEGRADE: no required check failed, and the optional findings are in `docs/known-debt.md`. I need your review before DT-3 starts. The full suite passes 137/137 and the claim lint is OK. Nothing is committed. The report is also in `changes/tool-result-images/reviews/build-stop-3.md`.

## Task 4 code checkbox: I ticked it
- I marked it `[x]` because the approved build order makes DT-1 and DT-2 depend on it. Its reviews are still the ones from the last run: code-reviewer DEGRADE, test-engineer DEGRADE, web-performance PASS.
- The security block (S4/S6) is still open on task 4's separate fix checkbox. That one closes with a security-auditor re-run on task 4, which the build order places after DT-3.
- Task 4's optional findings go into known-debt when that fix checkbox closes.

## DT-1: only known image types shown (D019) — DEGRADE
- **What it does:** a new `imageMimesText` in `src/gate.ts` shows an image type only if it exactly matches one of the 10 allowed values. Anything else, including a non-string, shows as `unknown`. The placeholder and the notice both use it. The raw value stays only in the local side-store.
- **Tests:** I wrote 15 tests first. The 4 hostile cases and the mixed case failed because the raw value appeared in the output. The 10 allowed types already passed. All 15 passed after the change, and the tests were not edited in between.
- **Gates:** handler tests 44/44, full suite 125/125, claim lint OK. The exit code was missing from the first log entry (zsh has no `PIPESTATUS`), so I appended a correction with `exit=1`.
- **Reviews:** web-performance PASS; code-reviewer, security-auditor and test-engineer DEGRADE. This added 4 known-debt rows.

## DT-2: malformed image blocks blocked, hook made fail-closed — DEGRADE
- **Validation:** `handleToolResult` checks each element's shape before anything is stored. An image block without a non-empty string `data` and a string `mimeType` returns the fixed D016 block. So does any malformed element next to an image. Either case emits one `warning` notice and stores nothing.
- **Nothing throws after storing (D024):** every `ui.notify` and `console.error` call that the hook can reach is wrapped in its own try. Notice strings are now built before storing.
- **The catch:** `withFailClosed` is exported from `src/toolResult.ts`, and `extensions/index.ts` wraps the whole hook body in it.
  - If the body throws on a result with an image, it returns the D016 block.
  - On a result with no image it still rethrows, as today. DT-3 adds the D017 rows there.
- **Tests:** I wrote 12 tests first, and all failed for the expected reasons:
  - The hook crashed on an invalid block, or stored it.
  - A throwing notice escaped after storing.
  - `withFailClosed` did not exist.
  - The hook had no wrapper.

  All 12 passed after the change, and the tests were not edited in between.
- **Gates:** handler tests 56/56, full suite 137/137, claim lint OK.
- **Reviews:** security-auditor and web-performance PASS; code-reviewer and test-engineer DEGRADE. This added 5 known-debt rows. The most useful one is test-engineer F1: no test drives the catch through the real hook. Only a count of the `withFailClosed(` text in the source pins the wiring.

## What I need from you
1. **Checkpoint review** of DT-1 and DT-2:
   - `src/gate.ts`
   - `src/toolResult.ts`
   - `extensions/index.ts`
   - parts 4 and 5 of `test/toolResult.test.ts`
2. **The task 4 code checkbox:** confirm it, or tell me to undo the `[x]`.
3. **Optional fix:** say whether any of the new known-debt rows should be fixed now. Test-engineer F1 is cheap, and DT-3 builds directly on `withFailClosed`.
4. **Relaunch** for DT-3. The task 4 security re-run comes after it, then the checkpoint after tasks 3–4 and DT-1 to DT-3.
5. **Commits:** tasks 3, 4 and DT-1/DT-2 are all uncommitted, so each reviewer sees several tasks in one diff. The code-reviewer flagged this as known debt. Committing is your call.

**KEY decision proposals:** none. All work stayed within D016, D019, D021, D023 and D024.
