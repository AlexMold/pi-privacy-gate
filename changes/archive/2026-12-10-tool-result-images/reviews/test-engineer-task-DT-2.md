reviewed: task-DT-2 @ HEAD 3e6959e + worktree diff | reviewedBy: test-engineer (fresh context) | decisionLog: D016, D021, D022, D023, D024, D025 (also read D019, D017) | recheckCondition: re-run when `src/toolResult.ts`, `extensions/index.ts` or the DT-2 tests change, or when DT-3 edits `withFailClosed`.

| Check | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| T1 | gates-task-DT-2.log | Log is green and its commit matches the diff | required | evaluated | PASS. The log says `gates@3e6959e+worktree`, which matches HEAD plus the worktree. I re-ran `npm test` (137 pass, 0 fail), `npm run lint:claims` (OK) and `grep -c "withFailClosed(" extensions/index.ts` (1). All match the log. |
| T2 | DT-2 behaviors | Each new branch has a test | required | evaluated | PASS with optional gaps, see F1 to F3. Covered: the 5 invalid-image cases, the 2 notify-throws cases, `withFailClosed` throw, pass-through, null-safety, and a malformed neighbour. |
| T3 | assertions | They check the spec criterion, not the implementation | required | evaluated | PASS with F4. Tests assert exact returned content, notices, level and store keys. |
| T4 | edge cases | Empty, boundary and failure paths are tested | required | evaluated | PASS. Covered: `data` missing or empty, `mimeType` undefined, null or 42, a `null`, audio or `text:42` neighbour, and a throwing notify. |
| T5 | existing tests | Nobody tweaked them without a spec basis | required | evaluated | PASS. The diff only appends part 5. The earlier parts are unchanged. |
| T6 | fixtures | They do not depend on order, network or clock | optional | evaluated | PASS. Each test uses its own `ctxFor` and `storeKeys` snapshot. `console.error` is restored in `finally`. |
| T7 | load budget | A budget in the spec was exercised | optional | notApplicable | The spec names no load budget. |
| T8 | RED evidence | `red@<commit>` shows failure for the right reason, and no later test edit | required (risk: high) | evaluated | PASS. The log has `red@3e6959e+worktree`, with 12 failures that match the stated RED reasons. The current test sha1 `bd96449c1625` equals the sha1 recorded in the log, so no test was edited after RED. |
| T-mut | mutation check | StrykerJS ran | optional | notRun | The log says StrykerJS is not configured. |

## Findings (optional, DEGRADE)

- **F1 (T2, T4).** No test drives the D016 catch through the real hook.
  - `withFailClosed` is tested directly with a fake body. The wiring in `extensions/index.ts` is only checked by counting the string `withFailClosed(`.
  - Failure case: `isAllowed` or `initGate` throws on an image result. A refactor could drop the wrapper and every test would stay green.
  - Suggested test: `isAllowed` or `initGate` throws on an image result, and the hook returns D016.
- **F2 (T2).** The `logSafely` guard has no test.
  - A throwing `console.error` inside the catch path is untested.
  - Failure case: the guard is removed and a throwing `console.error` escapes the catch, so Pi keeps the original image content.
- **F3 (T4).** Three D024 paths have no throwing-notify test.
  - These are the `detector_down` path, the redact path, and a mixed text-plus-valid-image result. Only a pure image and a text withhold are tested.
  - Failure case: a throwing notify on `detector_down` escapes the hook after `put`.
- **F4 (T3).** The `withFailClosed(` count test is a source-text check.
  - It passes if the call sits in dead code or a comment.
  - It matches the task acceptance, so I kept it as a nit. F1 would replace it.
- **F5 (T4).** An allowlisted session with an invalid image block has no test.
  - It should return `undefined` and not block, because `allowed` is checked before validation. The code does this, but no test pins it.

verdict: DEGRADE — all required checks passed. The optional findings F1 to F5 go to `docs/known-debt.md`. A further pass should add the hook-level catch test (F1) before DT-3 builds on `withFailClosed`.
