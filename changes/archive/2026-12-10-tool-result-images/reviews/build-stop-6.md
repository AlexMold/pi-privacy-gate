# Stopped: the checkpoint after DT-4 and DT-5 is due

DT-4 and DT-5 are done and reviewed. All 159 tests pass and the claim lint is OK. The next step is your review, before task 5. Nothing is committed. This report is also saved as `changes/tool-result-images/reviews/build-stop-6.md`.

## DT-4: `configFailed` is now required — verdict DEGRADE

- `ToolResultDeps.configFailed` is now a required field (`src/toolResult.ts:20`). The extension already set it.
- I added two hook tests that pin the evaluation order:
  - When the session is allowlisted and the content is `null`, the hook returns the D017 "gate failed" block, because step 2 runs before step 4.
  - When the session is allowlisted and the content is `[null]`, the hook returns `undefined` and stores nothing, because step 4 runs before step 5.
- I deleted the three DT-3 debt rows that D026 closes. The DT-3 test-engineer F3 row stays, because DT-4 does not cover it.
- **Review:** one reviewer, because the task is normal risk. Verdict DEGRADE (`reviews/adversarial-task-DT-4.md`):
  - **F1:** nothing enforces that the field is required. The repo has no typecheck step and `node --test` strips types, so only the grep check guards it. It is now a debt row.
- **Gates:** `reviews/gates-task-DT-4.log` (`gates@941a8cd+worktree`). Results: 74/74 tests, 155/155 in the full suite, lint OK, both grep checks 0.

## DT-5: text results are withheld when the gate is unavailable — verdict DEGRADE

**What changed:**
- When the gate is null (detector not installed, or the gate failed to start), a text tool result now takes the existing detector_down path:
  - the text is stored locally
  - the placeholder replaces the result
  - one warning is shown: `pi-privacy: detector unavailable (gate unavailable) — tool result withheld (key <K>)`
- An empty result (`[]`) still returns `undefined`.
- The null-gate case and the detector-error case now share one `detectorDown` helper.
- The SPEC.md D-1 row has the D027 sentence word for word.
- I deleted the debt row "Managed detector not installed".

**Tests, written first:**
- Before the change, 3 tests failed for the expected reason: the text passed unscanned (`actual: undefined`).
- After the change, all 78 tests in `test/toolResult.test.ts` pass, and 159/159 in the full suite. The test file was not edited after the failing run.
- One existing test changed, as the task allows (basis: D027). The task 3 test "gate null … returns undefined for text" now expects the placeholder. I renamed it to "… withholds text on the detector_down path (was: returns undefined for text)", because the old name would now be wrong.
- Mutation testing did not run, because StrykerJS isn't set up.

**Reviews:**

| Reviewer | Verdict | Findings (all optional) |
|---|---|---|
| security-auditor | DEGRADE | **S6-F2:** stored text has no size limit. With a null gate every text tool result is now kept in memory until /privacy-setup (new row). **S4-F4:** the warning can't tell "not installed" from "failed to start" (new row). Two other findings already have rows. |
| code-reviewer | DEGRADE | **F1:** no hook-level test for "gate failed to start". **F2:** while the gate is null, a start failure writes its error line again on every tool result. Both are new rows. |
| test-engineer | DEGRADE | **F1:** no test where the warning call throws on the null-gate path (added to an existing row). **F2:** no null-gate test with several text blocks (new row). **F3:** two tests check the same scenario (new row). **F4:** same as DT-4 F1 (added to that row). |
| web-performance-auditor | PASS | Not a UI change. |

The security-auditor suggested another test review. The test-engineer had already reviewed the same diff at the same time, so I didn't launch another.

## What I need from you

1. **Checkpoint review.** Please look at:
   - the gate-null branch and the `detectorDown` helper in `src/toolResult.ts`
   - test parts 7 and 8 and the renamed test in `test/toolResult.test.ts`
   - the D-1 row in SPEC.md

   The automated part passes: `npm test` 159/159 and the claim lint is OK. I have not ticked the checkpoint. Your OK ticks it, and then task 5 starts.
2. **Unbounded stored text (S6-F2).** This finding matters most in practice. It is only a debt row for now. Leave it as debt, or make it a Discovered Task (for example a size limit for text, or not storing on the gate-null path)? Either fix changes D012 or D027 behaviour, so it needs your decision.
3. **Other optional findings.** There are 6 new and 2 updated rows in `docs/known-debt.md`. Tell me if you want any of them fixed in this change.
4. **Commit.** Your call. The two new gate logs need `git add -f`, because `*.log` is ignored. Use explicit paths only:
   - code: `src/toolResult.ts`, `test/toolResult.test.ts`, `SPEC.md`
   - docs: `docs/known-debt.md`, `changes/tool-result-images/tasks.md`
   - reviews: the five new DT-4 and DT-5 review files and `build-stop-6.md`

   Your own uncommitted spec-revision files are in the same worktree.

**Decisions to log:** none. All work stayed within D026 and D027, and I added no Discovered Task.
