**Stop: a Discovered Task needs your approval (DT-1, DT-2).** The security-auditor blocked task 4. Both required fixes change the user-facing strings that D013 fixed as contract, so I can't make them inside the fix loop. Task 3 is `[x]`. Task 4 is still `[ ]`, and its first fix cycle has not started. The full report is in `changes/tool-result-images/reviews/build-stop-2.md`.

## Task 3: tool_result handler extraction (risk: high), done with verdict DEGRADE
- **What changed:** the hook body moved to `handleToolResult` in `src/toolResult.ts`. The extension now loads the config before it checks the allowlist, then only builds the deps and calls the function. `toolResult.test.ts` is added to the claim-lint list.
- **TDD:** the tests were written first and failed for the right reason. The first part drives the real extension hook through a fake `pi`; it passed 8/8 on the old code, which shows no behaviour changed. The direct tests failed 8/8 because `src/toolResult.ts` did not exist yet.
- **Fix cycle 1:** the code-reviewer and test-engineer blocked first: no test failed if the new config load in the hook was removed. I added two tests for the hook starting with no config loaded. I showed they fail by removing the config load, and by removing its error handling, one at a time. The file was restored unchanged after each run.
- **Final gates:** 18/18 task tests, 99/99 in the full suite, claim lint OK.
- **One review re-run:** the first test-engineer re-run, at the narrow scope I asked for, marked two required checks `notRun`. Under the rules that counts as a block, so I didn't accept its PASS. A re-run over the full table gave PASS, and that is the report of record.
- **Security note I rejected:** the security-auditor said the hook tests copy the old hook instead of testing the extension. That is wrong: they import and drive `extensions/index.ts`.
- **Known debt:** I added 3 rows to `docs/known-debt.md`.
- **Mutation testing:** StrykerJS isn't set up here, so that check is `notRun`. The manual mutations stand in for it.

## Task 4: withholding images (risk: high), BLOCK
- **Code:** the image check runs after the allowlist and before the detector. The placeholder and notice strings match the delta exactly. Gates: 29/29 task tests, 110/110 in the suite, claim lint OK, and the failing-first run is logged.
- **Security F1:** `mimeType` comes from the tool and is copied unscanned into the placeholder that the cloud model reads. A tool could put PII or an injected instruction there.
- **Security F2:** an image block with no `data` field makes the store throw. Pi catches a failing `tool_result` handler and keeps the **original** content (`runner.js:934-948`), so the image would go to the cloud.
- **Other reviewers:** code-reviewer DEGRADE, test-engineer DEGRADE, web-performance PASS. Their optional findings go into known-debt when task 4 gets its final verdict, because the F2 fix may close some of them.

## What I need from you
1. **DT-1:** approve, change or reject. Only show mime types matching `^image/[a-z0-9.+-]{1,64}$` in the placeholder and notice, and `unknown` for anything else. This needs decision P-E, which narrows D013 for this one field, plus a change to the delta.
2. **DT-2:** approve, change or reject. If an image block can't be stored, block the whole result with fixed text that contains nothing from the tool (decision P-F). My proposed wording:
   - placeholder: `[pi-privacy: tool result withheld — image block could not be stored, reason: image. Nothing was kept for privacy_analyze.]`
   - `warning` notice: `pi-privacy: tool result withheld (image: malformed block, not stored)`
3. **Relaunch:** once P-E and P-F are logged and the delta is amended, relaunch me. I'll fix S4 and S6 with one failing-first test per finding, then re-run only the security-auditor.
4. **Commit:** nothing is committed. I marked `src/toolResult.ts` and `test/toolResult.test.ts` as intent-to-add (`git add -N`) so the reviewers could see them in `git diff HEAD`. The gate logs are gitignored.

**Outside this change, for your decision:**
- This was already true before this change: with an invalid `privacy-router.json`, text tool results pass through with no check.
- Because Pi keeps the original content when a handler throws, any throw in the text path also lets the result through.

**KEY decisions (proposals only, not logged):** P-E and P-F above.
