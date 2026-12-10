I stopped because a Discovered Task needs your approval (DT-6). Fix T4 is implemented, but it is not reviewed or marked `[x]`. I launched no reviewers because the test suite is red, and nothing is committed.

## Fix T4 (cycle 1, class: store key)

- **Failing tests first:** I added 3 tests to `test/store.test.ts`. They failed for the expected reason: entries A and B both got the key `07aea790a482ac41`. This is recorded as `red@345e3c4` in the gate log.
- **The fix:** `keyOf` in `src/store.ts` now builds keys as D031 says:
  - Text-only entries (`images` undefined or `[]`) keep the key `sha256(content)`.
  - Image entries hash a 0xFF byte, then each field as an 8-byte big-endian length followed by its UTF-8 bytes.
- **Results:**
  - Store tests: 11/11 pass, and the test file was not edited after the failing run.
  - `lint:claims` passes.
  - The `spec-critic O3` row is removed from `docs/known-debt.md`.
- **`npm test` fails:** 183 tests, 159 pass, 24 fail. All 24 failures are in `test/toolResult.test.ts`.

## Why the suite is red

`test/toolResult.test.ts:305-309` has its own copy of the old key formula in a helper called `imgKey`. Every image assertion in that file checks a key built by this helper.

D031 changes every image key on purpose. So Fix T4's acceptance line, "every existing store and toolResult test passes unchanged", can't be met. That file is also not in Fix T4's Files list.

I checked this with a throwaway copy of the file where only the helper used the new formula: all 78 tests passed. I deleted the copy, and the real file is unchanged.

## What I need from you

1. **Approve DT-6.** It's in `tasks.md`, marked PENDING APPROVAL:
   - Change only the `imgKey` helper to the D031 formula, with no changes to any assertion.
   - Change Fix T4's acceptance to "every existing store test, and every toolResult test with only `imgKey` changed, passes".
   - This is a proposal only. I wrote no decision-log row; add one if you accept.
2. **Relaunch the build.** The next run applies DT-6, reruns the tests, and reruns only the test-engineer and security-auditor reviews. It marks Fix T4 and DT-6 `[x]` after reading both reports.
   - I suggest copying the current `test-engineer-ship.md` and `security-auditor-ship.md` to `*-ship-cycle0.md` first. The review script overwrites them.

## What's on disk

- **Modified (uncommitted):** `src/store.ts`, `test/store.test.ts`, `docs/known-debt.md`, `tasks.md`.
- **New:**
  - `reviews/gates-task-fix-T4.log`. `.gitignore` excludes `*.log`, so committing it needs `git add -f`, like the earlier gate logs.
  - `reviews/build-stop-9.md`, which holds this report.
- **Not touched:** `specs/`, `proposal.md`, the delta spec and `docs/decision-log.md`.
- **Mutation testing:** not run, because StrykerJS isn't set up.
