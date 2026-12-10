Reviewers are still running; I'll pick up when they finish.

I stopped because the last task is done: Fix T4 and DT-6 are both `[x]` and no task in `tasks.md` is open. Both reviewers returned DEGRADE, so nothing blocks. Nothing is committed.

**DT-6 (approved as D032):** I changed only the `imgKey` helper in `test/toolResult.test.ts` to the D031 key formula. No assertion changed; the diff is two hunks inside the helper and its comment.

**Gates** (logged in `gates-task-DT-6.log`, with new entries at the end of `gates-task-fix-T4.log` and `gates-ship.log`):

| Check | Result |
|---|---|
| `npm test` | 183/183 pass |
| `node --test test/toolResult.test.ts` | 78/78 pass |
| `node --test test/store.test.ts` | 11/11 pass |
| `npm run lint:claims` | OK |
| `spec-critic O3` row in known-debt | 0 matches (removed) |

`test/store.test.ts` is unchanged since the failing-test run, which shows it wasn't edited to make the fix pass. Lint, typecheck and build didn't run because `package.json` has no scripts for them. Mutation testing didn't run because StrykerJS isn't set up. The machine has no `timeout` or `gtimeout`, so I capped each gate command at 60 s with `perl alarm 60`.

**Review (cycle 1 of 3):** only the two reviewers that blocked last time ran again, and I read both reports.
- **test-engineer: DEGRADE.** The earlier blocking finding is closed. Two minor findings carry over: the extension wiring has no automated test, and mutation testing didn't run.
- **security-auditor: DEGRADE.** One new minor finding: a single image result larger than the store limit stays in memory in full. It's a memory risk, not a privacy leak, and fixing it needs a spec change.

I added these to `docs/known-debt.md`: Fix T4 now appears on the existing mutation-testing row, and the oversized-image finding has a new row. The original reports are kept as `reviews/*-ship-cycle0.md`. I didn't touch `specs/`, the proposal, the delta spec or the decision log, and I'm proposing no new key decisions.

**What I need from you:**
1. **Review and commit.** List each path rather than adding the whole folder. The three gate `.log` files are ignored by `.gitignore`, so they need `git add -f`. The full file list is in the stop report.
2. **Run `/ship-change`** for Phases 7 and 8.
3. **Optional:** decide whether to fix the oversized-image finding (it needs a spec amendment) or leave it as known debt.

The stop report is saved at `changes/tool-result-images/reviews/build-stop-10.md`.
