**Review report: task DT-5 (test-engineer)**

reviewed: git diff HEAD (worktree vs 941a8cd) | reviewedBy: test-engineer (fresh context) | decisionLog: D007, D017, D022, D023, D024, D026, D027 | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `gates@941a8cd+worktree` matches HEAD 941a8cd. The test file sha1 is 24a461c69e0f, the same as in the log. I re-ran `node --test test/toolResult.test.ts` myself: 78 pass, 0 fail. I did not re-run `npm test`; I relied on the log for that (159 pass, `lint:claims` OK).

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| T1 | `gates-task-DT-5.log` | green and commit matches | required | evaluated | PASS |
| T2 | new gate-null branch in `handleToolResult` | covered by the 4 spec scenarios (text, handler-level, allowlisted, empty), plus the renamed task 3 test | required | evaluated | PASS |
| T3 | part 8 assertions | exact placeholder, notice text, stored categories and key (D027), not implementation details | required | evaluated | PASS |
| T4 | edge cases | allowlisted and empty content return `undefined` with nothing stored. Mixed text+image is covered by the existing A-4 test. See F1 and F2 for gaps. | required | evaluated | PASS |
| T5 | renamed gate-null test | the changed expectation has a spec basis (D027, delta scenario, DT-5 acceptance) and a red log entry | required | evaluated | PASS |
| T6 | part 8 fixtures | each hook test uses a temp managed dir and a cold hook per tag. Handler-level `get(HELLO_K)` reads shared store state, but the `puts` spy also pins the result. | optional | evaluated | PASS |
| T7 | load budget | none in the spec | optional | notApplicable | n/a |
| T8 | red@ evidence | DT-5 is `risk: high`. `red@941a8cd+worktree` shows 3 failures with the expected reason (gate null returns `undefined`). The test sha1 is unchanged since red. | required if risk: high | evaluated | PASS |

**Findings (optional, DEGRADE)**

- **F1 (T4).** No test covers the D024 guard on the new `detectorDown` path.
  - A `ui.notify` that throws after `put` with a null gate is untested.
  - This matches the open debt row "T4 (DT-2 F3)", which says detector_down is untested for throwing notify. Task DT-5 adds a second caller of that path.
  - Add a debt reference to that row.
- **F2 (T4).** No test covers a null gate with several text blocks, or a text block plus a non-image, non-text element. Part 8 only uses a single text block `"hello"`.
- **F3 (T3).** The renamed handler test and the handler-level DT-5 test duplicate the same assertion. Each covers the same scenario with a different payload, so the overlap is low-value but harmless.
- **F4 (process).** The gate log has `grep -c "configFailed?:"` in the DT-4 debt row (`T2/T3 (DT-4 F1)`). `npm test` still cannot detect that a caller omits the now-required `configFailed`. The tests pass it explicitly, so DT-5 relies on the same unenforced typing.

I found no required-check failures. The debt row "Managed detector not installed" is deleted (grep count 0). The SPEC.md D-1 row text matches the task wording, and `grep -c "null gate" SPEC.md` returns 1.

**Verdict: DEGRADE**

Recommended next pass: none for DT-5. F1 and F2 go to `docs/known-debt.md` as optional rows. The Phase 7 ship fan-out should check that the `context` hook gap (open debt row "context hook, null gate") has a decision.
