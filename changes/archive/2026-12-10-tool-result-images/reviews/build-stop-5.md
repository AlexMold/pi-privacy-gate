DT-3 is implemented and its gates pass. The four reviewers (code, security, test, web-performance) are still running in the background. I'll read each report when the run finishes, before marking DT-3 `[x]`.

# I stopped because the checkpoint after tasks 3–4 and DT-1 to DT-3 is due

DT-3 and task 4's fix checkbox are both done, so all code for tasks 3, 4 and DT-1 to DT-3 is finished. The next step is your review, before task 5. The full suite passes 153 of 153 and the claim lint is OK. Nothing is committed yet. This report is also in `changes/tool-result-images/reviews/build-stop-5.md`.

## DT-3: text-path and config failures now block the result — verdict DEGRADE

**What changed:**
- A tool result whose content is not a list is blocked with the "gate failed" text.
- If `privacy-router.json` can't be loaded and the result has no image, it is blocked with the "config could not be loaded" text. An allowlist entry no longer lets it through. A result with an image still goes the normal image route.
- Content the gate doesn't recognise (`null`, `{type:"audio"}`, a text block whose `text` isn't a string) is blocked with the "gate failed" text when there's no image.
- If anything in the hook throws on a result without an image, it now returns the "gate failed" block instead of re-throwing. Re-throwing let Pi pass the original content through.
- I added claim row D-7 to SPEC.md with the D025 text.

**Tests, written first:**
- I added 16 new tests. Before the change, 15 tests failed for the expected reasons; afterwards all 72 in `test/toolResult.test.ts` passed. The test file was not edited after the RED run.
- One existing test changed, as the task allows: the cold-start invalid-config test now expects the config-failure block (basis: D017).
- One snag: the first RED run hung because the test runner froze printing an error object that throws when read. That test now turns any rejection into a plain marker, with the assertion unchanged. The gate log records this.
- Mutation testing did not run, because StrykerJS isn't set up.

**Reviews:**

| Reviewer | Verdict | Findings |
|---|---|---|
| security-auditor | PASS | none |
| web-performance-auditor | PASS | not a UI change |
| code-reviewer | DEGRADE | `configFailed` is optional, so a caller that leaves it out would let results through when the config is broken |
| test-engineer | DEGRADE | no test that non-list content is blocked for an allowlisted call; no test that a malformed element on an allowlisted call passes; the text-path exception is tested only on the wrapper, not through the real hook |

These 4 optional findings are now rows in `docs/known-debt.md`.

## Task 4 fix checkbox (S4/S6): closed — security-auditor PASS

- I re-ran the gates for task 4 (all green) and then the security-auditor. It reports both earlier problems fixed:
  - F1, image type text reaching the cloud: fixed by DT-1's list of allowed types.
  - F2, a malformed image block throwing during storage: fixed by DT-2's check before storing and its fail-closed wrapper.
- The original BLOCK report is kept as `security-auditor-task-4-cycle0.md`.
- Two of task 4's optional findings (`put`/notify not guarded, empty image type) were already fixed by DT-2 and DT-1, so they got no debt rows. The test-engineer's three got rows.

## What I need from you

1. **Checkpoint review** of:
   - `src/toolResult.ts` and `extensions/index.ts`
   - the D-7 row in SPEC.md
   - part 6 of `test/toolResult.test.ts`, plus the changed cold-config test

   The automatic checkpoint checks pass, and task 3's tests are unchanged except the D017 case. Your approval ticks the checkpoint, and then task 5 starts.
2. **Optional fixes:** say whether to fix any of the 7 new known-debt rows now. The cheap ones are making `configFailed` required and adding the two allowlist-order tests. Both touch `src/toolResult.ts`, a sensitive file, so fixing them in this change needs your go-ahead recorded as a decision-log row.
3. **Two things reviewers noticed that aren't formal findings.** I've added no rows or tasks for them:
   - **Text passes when the gate can't start.** If `initGate` returns `null` (for example because `buildScanner` throws), text-only results still go through unscanned. D017 covers exceptions, not this case, and the existing debt row covers only "managed detector not installed". Keep it out of this change, or make it a Discovered Task?
   - **Possible key collision.** `keyOf` in `src/store.ts` hashes the text, image type and data back to back with no separator, so two different entries could get the same key and one would overwrite the other. This dates from task 2. Should it be a Discovered Task?
4. **Commit:** your call. `*.log` is in `.gitignore`, so the new `reviews/gates-task-DT-3.log` needs `git add -f`. Commit with explicit paths only.

**KEY decision proposals:** none. All work stayed within D016, D017, D019 and D021–D025.
