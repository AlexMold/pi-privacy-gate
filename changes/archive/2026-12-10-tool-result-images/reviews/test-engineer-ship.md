reviewed: `git diff 345e3c4 -- src/store.ts test/store.test.ts test/toolResult.test.ts docs/known-debt.md` @345e3c4+worktree (sha1 95b19e464f08) | reviewedBy: test-engineer (fresh context) | decisionLog: D001-D014, D016, D017, D019, D021-D032 (active) | recheckCondition: diff changed / gates re-run / spec amended

Gate log: the last entry of `reviews/gates-ship.log` is `gates@345e3c4+worktree`. Its sha1 95b19e464f08 matches the diff that I computed. I did not re-run the suite and I did not run any probe.

| # | Subject | Criterion | Requirement | State | Result |
|---|---|---|---|---|---|
| T1 | `reviews/gates-ship.log`, `reviews/gates-task-DT-6.log` | green (183/183, `claim lint: OK`) and matches the diff | required | evaluated | PASS |
| T2 | `keyOf`, `lengthPrefixed` in `src/store.ts` | each new branch has a test | required | evaluated | PASS |
| T3 | 3 new tests in `test/store.test.ts` | assertions check the delta scenarios and the D031 formula | required | evaluated | PASS |
| T4 | cycle-0 F1: boundary shift, text-only against image key, `images` undefined or `[]` | edge cases are tested | required | evaluated | PASS (F1 closed) |
| T5 | `test/toolResult.test.ts` | only `imgKey` and its comment changed, basis D031/D032, no assertion changed | required | evaluated | PASS |
| T6 | new tests | no dependency on order, network or clock | optional | evaluated | PASS |
| T7 | load budget | the spec names no p95/p99 budget | optional | notApplicable | n/a |
| T8 | Fix T4 and DT-6 (risk: high) | tests failed before the change for the correct reason, no later edit without basis | required | evaluated | PASS |
| F2 (cycle 0, T2) | wiring in `extensions/index.ts` | automated test or manual run exists | optional | evaluated | DEGRADE (carried) |
| F3 (cycle 0, T4) | mutation check on `src/store.ts` | mutation tool ran | optional | notRun | DEGRADE (carried) |

## Findings

**F2: optional, DEGRADE, carried from cycle 0.**
- This remediation does not touch the `resolveImageSupport` wiring or the `imageNotice(` call sites.
- The two manual runs stay `notRun` (D030).
- `docs/known-debt.md` already has these rows. No new row is necessary.

**F3: optional, DEGRADE, carried from cycle 0.**
- StrykerJS is not configured, so the mutation check is `notRun` for `src/store.ts`.
- The `T4-F3` row in `docs/known-debt.md` names only tasks 4 and DT-1..DT-3.
- Add Fix T4 to that row.

## Evidence for the closed BLOCK
- **RED:** the log shows 3 failures at `red@345e3c4+worktree`. Both scenario tests got the colliding key `07aea790a482ac41`. The formula test got a different key.
- **Test file after RED:** `test/store.test.ts` still has sha1 `b07b180b7c6a`.
- **DT-6 RED:** `npm test` showed 24 failures, all in `test/toolResult.test.ts`. The sample that I read is an image key mismatch.
- **Independent oracle:** `imgKey` repeats the formula in `src/store.ts`. The formula test in `test/store.test.ts` pins the same formula from the delta, with non-ASCII `content` and two images. By reading, it catches a missing 0xFF byte, a character count instead of a byte count, and a changed field order.

## Verdict

**DEGRADE.** All required checks pass, and cycle-0 F1 is closed. Only the optional findings F2 and F3 remain. No further test-engineer pass is necessary unless the `recheckCondition` occurs.
