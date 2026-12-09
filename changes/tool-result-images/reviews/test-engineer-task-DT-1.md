**Report: task-DT-1**

reviewed: HEAD@3e6959e+worktree | reviewedBy: test-engineer (fresh context) | decisionLog: D019 (active), D025 (active), D024 (active); D015 is superseded and does not apply | recheckCondition: re-run when the `SHOWN_IMAGE_MIMES` list, `imageMimesText` or the DT-2 image validation changes.

| # | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| T1 | `gates-task-DT-1.log` | The log is green and `gates@3e6959e+worktree` matches the reviewed diff | required | evaluated | PASS. The log shows 44/44 in the toolResult tests, 125/125 in `npm test`, and `lint:claims` OK. I did not re-run the suite. The log's commit equals HEAD. |
| T2 | `imageMimesText`, `imagePlaceholderText` | Each new behavior is covered by a test from the spec | required | evaluated | PASS. The 4 hostile cases, the 10 allowlisted cases and the mixed-order case are tested. |
| T3 | DT-1 tests | Assertions check the spec criterion | required | evaluated | PASS. The tests assert the exact placeholder and notice. They assert that the raw value is absent from both. They assert that the raw value stays in the side-store. |
| T4 | hostile and boundary inputs | The spec edge cases are tested | required | evaluated | PASS. The tests cover prompt-injection text, the digits case `image/4026318119008877`, a hyphenated slug and the uppercase `image/PNG`. |
| T5 | existing tests | No existing test is edited without a spec basis | required | evaluated | PASS. The diff has 0 removed lines in `test/toolResult.test.ts`. It only appends part 4. |
| T6 | fixtures | Fixtures do not depend on order, network or clock | optional | evaluated | PASS. Each test calls `load()` and `deps()` and builds its own state. |
| T7 | load budget | A load budget named in the spec was exercised | optional | notApplicable | The spec names no budget. |
| T8 | `red@` evidence (risk: high) | `red@<commit>` shows the tests failed before implementation, for the right reason, and no test was edited afterwards | required if risk: high | evaluated | PASS. `red@3e6959e+worktree` records the tests sha1 and a stated RED reason: the raw value reaches the placeholder. The allowlisted cases already passed before the change. They act as guards. |

**Findings (optional, DEGRADE)**

- **T2/T4, `src/gate.ts` `imageMimesText`:** The `typeof m === "string"` branch has no direct test. A `mimeType` of `42`, `null` or `undefined` would reach it. No test calls `imageMimesText` or `imagePlaceholderText` with a non-string value. DT-2 should reject these inputs before they reach the function. DT-2 is not yet in the diff, so the branch can run today. Suggestion: add one direct unit test that expects `unknown` for `42`, `null` and `undefined`.
- **T3:** The mixed-order test checks only the notice. It does not check the placeholder text. The per-case tests cover the placeholder. The gap is small.

Mutation testing is not configured. The log records this as `notRun`.

**verdict: DEGRADE** (test-engineer: PASS on all required checks; 2 optional findings go to `docs/known-debt.md`).
