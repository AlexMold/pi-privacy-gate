Status: the C2 recheck is finished. Here is the report.

reviewed: git diff a61131f -- README.md (sha1 7d9621a885d3) @ a61131f+worktree | reviewedBy: adversarial (fresh context) | decisionLog: D006, D007, D008, D016, D017, D024, D025, D027 (active rows checked) | recheckCondition: README diff changed / gates re-run / spec amended

Gate log: `reviews/gates-task-7.log` has the entry `gates@a61131f+worktree (Fix C2, cycle 1 GREEN)`. Its sha1 `7d9621a885d3` equals the sha1 of the reviewed diff. The log shows the RED pin (exit 1), then the GREEN pin, the 4 acceptance greps, `npm test` (180 pass, 0 fail) and `lint:claims` OK. I did not re-run the suite.

| ID | Subject | State | Result |
|---|---|---|---|
| C1 | Diff stays in task 7 scope | evaluated | PASS |
| C2 | Each README claim has evidence in code (recheck of F1) | evaluated | PASS |
| C3 | No type escapes | notApplicable | text-only diff |
| C4 | Failure paths | notApplicable | text-only diff |
| C5 | No committed junk | evaluated | PASS |
| C6 | No duplicate blocks over 30 lines | evaluated | PASS |
| C7 | Naming | notApplicable | text-only diff |
| C8 | No contradiction of an active decision-log row | evaluated | PASS |
| C9 | Observability | notApplicable | no new failure path |
| C13 | No stub passed off as the task | notApplicable | text-only diff |
| C10 | Import cycles | notApplicable | no structural config |
| C11 | Reach-through into another module | notApplicable | no structural config |
| C12 | Semantic coupling | notApplicable | text-only diff |
| S1 | No secrets in the diff | evaluated | PASS |
| S2 | Input reaches no SQL, shell or URL | notApplicable | text-only diff |
| S3 | Permission checks | notApplicable | text-only diff |
| S4 | No PII in logs; no data sent to third parties | evaluated | PASS |
| S5 | New dependencies | notApplicable | none added |
| S6 | File and network surfaces | notApplicable | none added |
| T1 | Gate log green and `gates@` matches the diff | evaluated | PASS |
| T2 | New behavior covered by a test | notApplicable | text-only task |
| T3 | Assertions check the criterion | notApplicable | text-only task |
| T4 | Edge cases tested | notApplicable | text-only task |
| T5 | No existing test tweaked | evaluated | PASS (README.md only) |
| T6 | Fixtures independent of order, network and clock | notApplicable | no tests in diff |
| T7 | Load budget | notApplicable | no budget in spec |
| T8 | `red@` evidence | notApplicable | risk: normal; the log still carries `red@` for the fix |
| W1 | UI change | evaluated | notApplicable (docs only) |
| W2 | Measurand named | notApplicable | per W1 |
| W3 | Number with tool, conditions and baseline | notApplicable | per W1 |
| W4 | No unbounded critical-path dependency | notApplicable | per W1 |
| W5 | No forced reflow | notApplicable | per W1 |
| W6 | No a11y regression | notApplicable | per W1 |

## C2 recheck for F1: claim-by-claim

- **"Reads the file when it first needs it".** This is true. `ensureConfig()` loads lazily (`extensions/index.ts:31-33`). The `session_start` hook and the commands call `loadConfig()` directly and do not fill the cache.
- **"Keeps the first copy that loads".** This is true. The module-level `config` is set once and never cleared except at `extensions/index.ts:255`.
- **"A later edit, even one that breaks the file, has no effect on the gate".** This is true. The tool_result hook runs `ensureConfig()` (`extensions/index.ts:296`), which returns the cache. `configFailed` stays false and `isAllowed` reads the cache (`extensions/index.ts:94`). A mid-session break therefore does not block, which is the F1 scenario.
- **"Until you restart Pi".** This is accurate. No `session_start` or `session_shutdown` code resets `config`, so a new session in the same process keeps the cache. "Restart Pi" is more accurate than "next session".
- **"A successful /privacy-allow also reloads it".** This is true. `config = null` runs only after a write (`extensions/index.ts:255`). The "already allowlisted" branch does not reset, and "successful" covers it.
- **"Blocks every tool result until you fix the file".** This is true when the first load fails. `ensureConfig()` does not cache a throw, so a later fix recovers on the next tool result.
- **Scope and spec basis.** The D-7 sentence stays, as the delta spec requires. The new text states the limit and removes the F1 false claim. It adds no contradiction of D016, D017, D024, D025 or D027.

## Findings

F1 is closed: C2 PASS.

**F4 — new, optional, DEGRADE (check C2).** The parenthetical "a successful `/privacy-allow` also reloads it" can read as "an edit takes full effect after `/privacy-allow`".
- The reload refreshes only the cached config. That affects `configFailed` and the allowlist.
- `gate` is built once (`if (!gate)`, `extensions/index.ts:51`) from the first config. `withholdCategories`, `redactCategories`, `spanConfidenceThreshold`, `retryTimeoutSec` and `secretRules` change only after a restart.
- Fix: write "(a successful `/privacy-allow` also re-reads the allowlist and config errors)". Or state that the gate settings need a restart.

Carried from cycle 0 and not re-raised: F2 and F3 are optional debt. Record F4 in `docs/known-debt.md` with them. Do not fix it in the loop.

## Verdict

**DEGRADE**. Check C2 passes for F1. The required checks have no failure. The only open items are optional: F4 plus the carried F2 and F3.

Recommend: mark the Fix C2 task `[x]` and move to the next task. No further review pass is needed for F1.
