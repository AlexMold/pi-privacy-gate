**review: task-DT-2 @ HEAD(3e6959e)+worktree | reviewedBy: code-reviewer (fresh context) | decisionLog: D001–D014, D016, D017, D019, D021–D025 (active) | recheckCondition: diff changed / gates re-run / spec amended**

The gate log header is `gates@3e6959e+worktree`, which matches HEAD. I did not run the full suite. I re-ran `node --test test/toolResult.test.ts` myself: 56 pass, 0 fail. The test file sha1 is `bd96449c1625`, the same as the log. The red@ entry in the log shows the tests failed for the stated reasons before implementation.

| # | Subject | State | Req | Result |
|---|---|---|---|---|
| C1 | Diff stays inside DT-2 | evaluated | required | PASS. The extra `initGate` edits (`ensureConfig`, `logSafely`) come from task 3 and D024 guards. |
| C2 | Acceptance evidence in code | evaluated | required | PASS. Validation is at `src/toolResult.ts` `elementShape` and the pre-`put` branch. Guarded notices use `notifySafely`. `withFailClosed` is exported. `grep -c "withFailClosed(" extensions/index.ts` = 1. |
| C3 | No type escapes at trust boundaries | evaluated | required | PASS. `event.content as unknown[]` widens to `unknown`, and the shapes are checked field by field. `(e as Error).message` sits inside try/catch. |
| C4 | Failure paths handled | evaluated | required | PASS. `put` is the last fallible step. All notices and logs are guarded. `withFailClosed` rethrows text-only exceptions on purpose, with a comment, until DT-3. |
| C5 | No committed junk | evaluated | required | PASS. No TODO, FIXME or `console.log`. |
| C6 | No large duplicates | evaluated | optional | See F1. |
| C7 | Naming | evaluated | optional | PASS. |
| C8 | No contradiction with active decisions | evaluated | required | PASS against D016, D019, D021, D022, D023, D024 and D025. The D016 strings match the delta text exactly. No rollback exists. |
| C9 | Failure paths emit a log | evaluated | optional | PASS. The catch path calls `logSafely`. |
| C10 | Import cycles | notApplicable | required if configured | No dependency-cruiser config. The adoption offer stands. |
| C11 | Reach-through into module internals | notApplicable | required if configured | No ast-grep config. The adoption offer stands. |
| C12 | Semantic coupling | evaluated | optional | See F2. |
| C13 | No stub passed off as implementation | evaluated | required | PASS. The behaviour is real. The tests drive the real `extensions/index.ts` through the hook harness. |

**F1 (C6, optional).** `logSafely` is defined twice, in `src/toolResult.ts` and in `extensions/index.ts`. The two bodies are identical. Export one copy and import it in the other file.

**F2 (C12, optional).** `lint-claims.ts` has a formatting slip: `"store.test.ts","secretRules.test.ts"` has no space after the comma. It has no effect on behaviour. It is not part of DT-2, because task 3 added `toolResult.test.ts` to that list.

**Residual risks (none block).**
- The `[null]` and non-array cases that need DT-3 rows are out of scope for DT-2.
- A text-only element with a null item throws in `event.content.filter` and the wrapper rethrows. This is the unchanged pre-DT-2 behaviour, and DT-3 owns the fix.
- Shape-only validation (D021) is a named limit.
- The gate log marks the mutation check `notRun` because StrykerJS is not configured. This is not a code-reviewer check.

I recommend a security-auditor re-run on task 4 after DT-2 and DT-3 close, as `tasks.md` already requires.

**Verdict: DEGRADE** (F1 and F2 are optional findings; the required checks pass). Write F1 and F2 to `docs/known-debt.md`.
