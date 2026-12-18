# Adversarial Review — Checkpoint 2 (tasks 3, 4, 5)

reviewed: diff `aa538bf..1789605` | reviewedBy: adversarial (1 fresh context) | decisionLog: D033-D038 | window: 2026-12-18T12:00Z | recheckCondition: new commit to tasks 3-5 files beyond the reviewed diff; test amendment to test/toolResult.test.ts; new data dependency crossing the display-only boundary

## Code-reviewer

| # | Subject | Req | State | Result |
|---|---|---|---|---|
| C1 | diff touches nothing outside the spec tasks and Discovered Tasks | required | evaluated | pass |
| C2 | every acceptance criterion of the task has evidence IN CODE | required | evaluated | pass |
| C3 | no type escapes at trust boundaries; every new escape carries a one-line justification | required | evaluated | pass |
| C4 | new failure paths are handled or explicitly rethrown with a comment | required | evaluated | notApplicable — no new failure paths in the diff |
| C5 | no committed junk: TODO/FIXME/debug/log breakage | required | evaluated | pass |
| C6 | no copy-paste duplicates > 30 lines and no new functions > 200 lines without a reason | optional | evaluated | pass |
| C7 | naming doesn't lie | optional | evaluated | pass |
| C8 | nothing in the diff contradicts an active decision-log row | required | evaluated | pass |
| C9 | new failure paths emit a metric or structured log | optional | evaluated | notApplicable — no new failure paths |
| C13 | no mock/stub implementations passed off as the task's implementation | required | evaluated | pass |
| C10 | no new import cycles or forbidden paths in the diff | required if configured | evaluated | notApplicable — no dependency-cruiser config |
| C11 | no reach-through into another module's internals | required if configured | evaluated | notApplicable — no ast-grep/dependency-cruiser config |
| C12 | no new semantic coupling the import graph cannot see | optional | evaluated | pass |
| C15 | plausible nonsense: trigger in diff lacks its companion | required if triggered | evaluated | notApplicable — no C15 triggers in the diff |
| C16 | every Invariants entry in the change delta holds in the diff | required if present | evaluated | notApplicable — no Invariants in pseudonymization delta or tool-result-gate delta |

## Security-auditor

| # | Subject | Req | State | Result |
|---|---|---|---|---|
| S1 | no secrets/keys/tokens in the diff | required | evaluated | pass |
| S2 | user input never reaches SQL/shell/URL without parameterization/allowlist | required | evaluated | pass |
| S3 | new endpoints/data have permission checks; no trust in client-sent IDs without validation | required | evaluated | pass |
| S4 | no PII/credentials in logs, no data sent to third parties without explicit consent | required | evaluated | pass |
| S5 | new dependencies: pinned version + known CVE check | required | evaluated | notApplicable — no new dependencies |
| S6 | file/network surfaces validated | required | evaluated | notApplicable — no new file/network surfaces |

## Test-engineer

| # | Subject | Req | State | Result |
|---|---|---|---|---|
| T1 | gate log green AND its gates@commit matches the reviewed diff | required | evaluated | pass |
| T2 | every new behavior/branch covered by a TEST from the spec's Testing Strategy | required | evaluated | pass |
| T3 | assertions check the criterion from the spec, not implementation details | required | evaluated | pass |
| T4 | edge cases from the spec tested | required | evaluated | pass |
| T5 | nobody's existing tests were tweaked "to pass" without a basis in the spec | required | evaluated | pass |
| T6 | fixtures don't depend on order/network/clock | optional | evaluated | pass |
| T7 | load budget named in the spec exercised by a verify command | required if present | evaluated | notApplicable — no load budget in the spec |
| T8 | risk: high tasks: gate log carries red@commit showing tests failed BEFORE implementation | required if risk: high | evaluated | pass |

## Web-performance-auditor

| # | Subject | Req | State | Result |
|---|---|---|---|---|
| W1 | applicability: UI change? | required | evaluated | notApplicable — non-UI change: backend markdown transformer + docs only |
| W2 | measurand named precisely | required if applicable | evaluated | notApplicable |
| W3 | number = indication with tool/device/network/window/baseline triple | required if applicable | evaluated | notApplicable |
| W4 | no unbounded dependencies in the critical path | required if applicable | evaluated | notApplicable |
| W5 | no forced reflow / layout thrash | optional | evaluated | notApplicable |
| W6 | no a11y regressions | required if applicable | evaluated | notApplicable |

## Evidence notes

- **C2 task 3**: R3.S1-S6 → `test/toolResult.test.ts` part 10 (lines 908-981). `grep -c "registerMarkdownTransformer" extensions/index.ts` = 1 (line 350). No `message_end` hook registered → asserted in R3.S1 test.
- **C2 task 4**: R4.S1 → `README.md` lines 41-55 ("Stable pseudonyms, local originals"). `grep -c "PERSON_1" README.md` = 1.
- **C2 task 5**: R5.S1-S10 → `SPEC.md` A-2 and D-3 rows updated. `grep -c "pseudonym" SPEC.md` = 2. Regression witnesses: `npm test` 197 pass / 0 fail / 9 skipped at `gates@1789605`.
- **C3**: type-escape grep matches in the diff are all from SPEC.md prose (`"as"` in "re-scan", "echoed", old `[REDACTED_category]`). Zero type escapes in code diff.
- **C4**: `extensions/index.ts` transformer is a pure lambda (string → string, no io, no catch needed). `test/toolResult.test.ts` adds test code only (assertions throw, test runner catches).
- **T1**: `gates@1789605` matches the reviewed commit. `npm test` green. Changed files exercised: test/toolResult.test.ts sha1 `8a6ff7dcad1e` identical at `red@97bf5db` and `gates@c703cee` → the 5 new tests exerciser the diff (fail without, pass with).
- **T8**: `red@97bf5db` shows 5/5 R3 transformer tests fail with `AssertionError: extension registers a markdown transformer (actual: undefined)`. Same tests (`sha1 8a6ff7dcad1e`) pass green at `gates@c703cee`. No test edits between RED and GREEN. Tasks 4-5 are normal risk.
- **C8**: D033-D038 are the only rows touched; all active, no contradiction. No `bundleRow` (not a fix cycle).
- **C15**: `.sort()` in `pseudonym.ts` has explicit comparators; `Date.parse` in `restore()` is in pseudonym.ts (not in this checkpoint's diff — was reviewed at checkpoint 1). No C15 trigger in the checkpoint-2 diff itself (README/SPEC/docs + 7-line transformer lambda + test harness).
- **W1**: markdown transformer changes rendered text locally, no DOM/CSS/layout. Non-UI → W2-W6 not applicable.