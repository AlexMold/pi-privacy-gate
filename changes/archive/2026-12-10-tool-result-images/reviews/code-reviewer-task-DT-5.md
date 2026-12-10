**Report: task-DT-5, code-reviewer**

reviewed: git diff HEAD@941a8cd (worktree, uncommitted; src/toolResult.ts, test/toolResult.test.ts, SPEC.md, docs/known-debt.md) | reviewedBy: code-reviewer (fresh context) | decisionLog: D017, D024, D026, D027 (D-1 fail-closed claim also checked) | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `reviews/gates-task-DT-5.log` carries `gates@941a8cd+worktree`. That matches the reviewed diff. The sha1 of `test/toolResult.test.ts` is `24a461c69e0f`, the same as in the log. I re-ran `npm test` (159 pass, 0 fail) and `npm run lint:claims` (OK). `grep -c "null gate" SPEC.md` = 1. `grep -c "Managed detector not installed" docs/known-debt.md` = 0. The `timeout` command does not exist on this macOS, so I ran these without a time limit. They finished quickly.

| # | Subject | State | Req | Result |
|---|---|---|---|---|
| C1 | Diff stays inside DT-5 and the DT-4 changes in the worktree | evaluated | required | PASS |
| C2 | Each DT-5 acceptance criterion has evidence in code | evaluated | required | PASS |
| C3 | No type escapes at trust boundaries | evaluated | required | PASS |
| C4 | New failure path handled | evaluated | required | PASS |
| C5 | No committed junk (TODO, FIXME, debug) | evaluated | required | PASS |
| C6 | No copy-paste duplicate over 30 lines, no function over 200 lines | evaluated | optional | PASS |
| C7 | Naming does not lie | evaluated | optional | PASS |
| C8 | No contradiction of an active decision-log row | evaluated | required | PASS |
| C9 | New failure path emits a log or metric | evaluated | optional | PASS |
| C13 | No mock or stub passed off as the implementation | evaluated | required | PASS |
| C10 | Import cycles | notApplicable | required if configured | No dependency-cruiser config. The adoption offer stands. |
| C11 | Reach-through into another module | notApplicable | required if configured | No ast-grep config. The adoption offer stands. |
| C12 | New semantic coupling | evaluated | optional | DEGRADE (finding F1) |

Evidence per row:
- **C1:** The diff touches only the four DT-5 files. The DT-4 hunks are `configFailed` required, part 7 tests and their debt rows.
- **C2:**
  - `src/toolResult.ts` takes the detector_down path through `detectorDown("gate unavailable")` when `!g`.
  - The `textBlocks.length === 0` check now runs before the gate check, so `[]` still returns `undefined`.
  - The allowlist and image order is unchanged: the image path comes before the gate, and the allowlist comes before both.
  - The SPEC.md D-1 row gains the required sentence.
  - The debt row is deleted.
- **C3:** No new casts or `any`. The existing `raw as unknown[]` is unchanged.
- **C4:** The null gate and the throw case share one helper. `errorText(e)` is evaluated as an argument before `put`, so D024 order holds. The notice goes through `notifySafely`.
- **C8:** D027 matches the code. The notice text `gate unavailable` is the one fixed in the delta. D026 holds, and no `configFailed?:` remains in `src` or `extensions`. D017 order is unchanged.
- **C9:** The warning notice is emitted at the same level as the existing detector_down path.
- **C13:** The code has no stub. Hook-level tests run the real `extensions/index.ts` with a real managed config and no install state.

| # | Subject | State | Req | Result |
|---|---|---|---|---|
| T-lens (code-side) | Renamed gate-null test has a spec basis | evaluated | required | PASS. The rename cites D027 and the delta. The red evidence in the log shows the change. |
| Debt hygiene | Deleted row closed, new rows present | evaluated | required | PASS. The row "Managed detector not installed + valid config" is deleted. The rows "context hook, null gate", pass14 F2 and pass14 F3 are added. |

**Findings**

F1 (C12, optional, DEGRADE). The spec says "detector not installed, or the gate failed to start". The tests cover only the not-installed cause through the hook. The handler-level test passes `gate: null` directly. No test makes `buildScanner` throw inside `initGate()`. The code path `logSafely(... gate unavailable ...)` then leaves `gate` null on every call. A change to that path could break the "failed to start" cause without a test failing. Known-debt row: "T4 (DT-5 code-reviewer F1)".

F2 (C12, optional, DEGRADE). Each tool result calls `initGate()` again while the gate stays null. When `initGate()` fails to start the gate, each call writes the stderr line again. The delta does not limit this. This behaviour existed before DT-5. DT-5 makes it more visible, because each of those calls now withholds a text result. Known-debt row: "C9/C12 (DT-5 code-reviewer F2)".

Not run: the mutation check. StrykerJS is not configured, and the existing debt row T4-F3 already covers it.

Not a finding: `tasks.md` DT-5 checkboxes are still `[ ]`. The coordinator marks them after review.

verdict: DEGRADE

Recommend no further pass if the user accepts F1 and F2 as debt. Re-run this reviewer only if the diff changes.
