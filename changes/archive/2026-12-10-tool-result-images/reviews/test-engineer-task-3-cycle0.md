reviewed: HEAD@3e6959e+worktree (task-3) | reviewedBy: test-engineer (fresh context) | decisionLog: no active row read (the log has no `active` rows matching this task) | recheckCondition: diff changed / gates re-run / spec amended

Note on process: I made one temporary edit to `extensions/index.ts` for a mutation test, then restored it. The diff stat was identical afterwards (4 files, +333/−49). I did not edit anything else.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| T1 | `reviews/gates-task-3.log` | Green, and `gates@` matches the reviewed diff | required | evaluated | PASS. The log is `gates@3e6959e+worktree`, which equals HEAD plus the same 4 modified files. I re-ran `node --test test/toolResult.test.ts` myself: tests 16, pass 16, fail 0. The log shows `npm test` at 97 pass and `lint:claims` OK. I did not re-run those two. |
| T2 | New behaviour and branches | Covered by a test from the Testing Strategy | required | evaluated | FAIL (F1) |
| T3 | Assertions | Check the spec criterion, not implementation | required | evaluated | PASS. They assert exact content, notice text, level and put arguments. |
| T4 | Edge cases | Empty input, failure path and boundary are tested | required | evaluated | FAIL (F1). Empty, `detector_down`, gate `null` and allowed are covered. The config-load-before-allowlist ordering is not. |
| T5 | Existing tests | None tweaked to pass without a spec basis | required | evaluated | PASS. `toolResult.test.ts` is new, and `lint-claims.ts` only gains one list entry. |
| T6 | Fixtures | Do not depend on order, network or clock | optional | evaluated | FAIL (F2) |
| T7 | Load budget | A named budget was exercised | optional | notApplicable | The spec names no budget. |
| T8 | `red@<commit>` in the gate log (risk: high) | Tests failed before implementation, for the right reason | required | evaluated | PASS. The log has `red@3e6959e+worktree`. Part 2 fails 8/8 with `ERR_MODULE_NOT_FOUND`, and the reason is stated. Part 1 passes 8/8 as a regression witness. The tests are unchanged since red. |

## Findings

**F1 (T2, T4, required): no test pins the new config pre-load.**
- `extensions/index.ts` now calls `ensureConfig()` before it computes `allowed`. Task 3 requires this.
- I removed the line `try { ensureConfig(); } catch {…}` and ran the tests. Result: pass 16, fail 0. The mutation survived.
- Part 1 loads the config through earlier tests, and `initGate()` loads it too. So the allowlist tests never see a cold config.
- The test suite does not cover a cold config start or an invalid config. A broken ordering would ship green.
- The task 4 scenario "allowlisted while the detector is not installed" depends on this behaviour.
- Required action: add a hook test with a fresh module and a cold config where the allowlisted session returns `undefined`. Add one test for an invalid config file.

**F2 (T6, optional): the hook tests depend on test order.**
- Part 1 shares one extension instance and module-level `config` and `gate` state across tests.
- The allowlist test passes only because earlier tests already loaded the config.
- This is the same cause as F1.

**F3 (T6, optional): the `GATE_TEST_FILES` line in `scripts/lint-claims.ts` is missing a space** after `"store.test.ts",`. This is cosmetic.

**Not run:** the mutation tool (StrykerJS) is not configured, as the gate log states. My manual mutation in F1 stands in for it. I recommend a fresh pass after F1 is fixed.

verdict: BLOCK. T2 and T4 are required checks, and both failed on F1.
