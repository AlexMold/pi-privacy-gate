```
reviewed: HEAD 3e6959e + worktree (extensions/index.ts, src/toolResult.ts, test/toolResult.test.ts, scripts/lint-claims.ts) | reviewedBy: code-reviewer (fresh context) | decisionLog: D001-D014 active rows (D006, D007, D011, D013, D014 touched by task 3) | recheckCondition: diff changed / gates re-run / spec amended
scope: remediation cycle 1/3, narrow recheck on T2, T4, C2. Other rows carry over from code-reviewer-task-3-cycle0.md because the production diff is unchanged. Only test/toolResult.test.ts part 1b was added.
gate log: reviews/gates-task-3.log. The last header reads gates@3e6959e+worktree (after Fix T2 cycle 1). It matches the reviewed worktree. I did not re-run the suite. The log shows 18/18 in toolResult.test.ts, 99/99 in npm test, and lint:claims OK.
```

| # | Subject | State | Req | Result |
|---|---|---|---|---|
| T1 | gate log green, `gates@` matches the diff | evaluated | required | PASS |
| T2 | the new `ensureConfig()` catch branch has a test | evaluated | required | PASS |
| T4 | edge cases tested: cold config, invalid config file | evaluated | required | PASS |
| C2 | acceptance evidence in code | evaluated | required | PASS |
| C12 | semantic coupling the import graph cannot see | evaluated | optional | FINDING C12-1 (carried, unchanged) |
| C1, C3, C4, C5, C8, C13 | carried from cycle 0 | evaluated | required | PASS |
| C6, C7 | carried from cycle 0 | evaluated | optional | PASS |
| C9, C10, C11 | carried from cycle 0 | notApplicable | optional / required if configured | |
| T3, T5, T8 | carried from cycle 0 | evaluated | required | PASS |
| T6 | carried; the new tests restore `PI_PRIVACY_DIR` to a defined value | evaluated | optional | PASS |
| T7 | no load budget in the spec | notApplicable | optional | |

Evidence for the rechecked rows:
- **T2**: the gate log records two mutations against `extensions/index.ts`.
  - Mutation (a) removed the `try { ensureConfig(); } catch {...}` line. `hook, cold config: allowlisted session on the first tool result returns undefined (A-3)` fails.
  - Mutation (b) replaced the line with a bare `ensureConfig();`. `hook, cold config: invalid privacy-router.json does not throw and matches no allowlist entry` fails, with the JSON parse error as the red reason.
  - The log says the file was restored identical after both runs. The worktree diff matches that: the hook holds the try/catch line.
  - Each branch of the line now has one test that fails without it.
- **T4**: `coldHook` imports a fresh module instance, so `config` starts null. The invalid-file test asserts no throw, `r === undefined` and no notices.
- **C2**: the `tool_result` hook in `extensions/index.ts` builds the deps and calls `handleToolResult`. `ensureConfig()` runs before `isAllowed`, and `initGate` uses the same `ensureConfig`. `toolResult.test.ts` is in `GATE_TEST_FILES`, and lint:claims is OK in the log.

## Findings

**C12-1 (optional, DEGRADE, carried from cycle 0, unchanged).**
- `isAllowed` reads the module-level `config`. It returns `false` when `config` is null.
- The hook must call `ensureConfig()` first. The order is now tested, but `isAllowed` does not make it visible.
- Suggestion: pass the config to `isAllowed`, or call `ensureConfig()` inside it.
- Record it in `docs/known-debt.md` unless the user asks for the fix.

**Nit (no row).** `scripts/lint-claims.ts:13` still has no space after `"store.test.ts",`.

## Verdict: DEGRADE

T2, T4 and C2 pass. No required check fails. Only the optional C12-1 remains, so task 3 can be marked `[x]` and the C12-1 row goes to `docs/known-debt.md`. No further pass is needed.

Because the mutation runs come from the gate log and I did not repeat them, the human gate for this `risk: high` task can re-run mutation (a) once if it wants a live check.
