reviewed: git diff a61131f -- extensions/index.ts scripts/lint-claims.ts + new src/vision.ts + new test/vision.test.ts @ a61131f+worktree (sha1 17054ef62a9f) | reviewedBy: adversarial (fresh context) | decisionLog: D001, D005, D007, D008, D010, D013, D014, D017, D025, D026, D027 (D005, D008 and D013 apply to this task; the others were read and found unaffected) | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `gates-task-5.log` has header `gates@a61131f+worktree` with sha1 17054ef62a9f, which matches the worktree. The log is green: vision tests 11/11, `npm test` 170/170, lint exit 0. The log's own correction line fixes two empty `exit:` lines. I re-ran `npm run lint:claims` myself (OK, 19 claims) and `grep -c "imageNotice(" extensions/index.ts` (2).

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| C1 | diff scope | only src/vision.ts, extensions/index.ts, test/vision.test.ts, scripts/lint-claims.ts (task 5 files) | required | evaluated | PASS |
| C2 | acceptance evidence in code | 3 scenarios in `imageNotice`; call-site count = 2; lint exit 0 | required | evaluated | PASS |
| C3 | type escapes | none in src; the only cast is in a test for a negative case | required | evaluated | PASS |
| C4 | failure paths | undefined cfg, invalid model and missing model return a value or nothing, with no throw. `/privacy on` wraps `loadConfig` in try/catch | required | evaluated | PASS |
| C5 | junk | no TODO, FIXME or debug output | required | evaluated | PASS |
| C6 | duplicates / size | none | optional | evaluated | PASS |
| C7 | naming | names match behavior | optional | evaluated | PASS |
| C8 | active decision rows | D005, D008 (`Array.isArray` and `includes("image")`, fail-closed) and D013 (strings match the delta) hold | required | evaluated | PASS |
| C9 | observability | warnings go through `ui.notify`; no new silent failure | optional | evaluated | PASS |
| C13 | stubs | real logic; tests use only a registry fake | required | evaluated | PASS |
| C10 | import cycles | no dependency-cruiser config | required if configured | notApplicable | N/A; adoption offer stands |
| C11 | reach-through | no ast-grep config; `vision.ts` imports only the config public API | required if configured | notApplicable | N/A |
| C12 | semantic coupling | see finding F2 | optional | evaluated | DEGRADE |
| S1 | secrets in diff | none | required | evaluated | PASS |
| S2 | input to SQL/shell/URL | none | required | evaluated | PASS |
| S3 | permission checks | no endpoint or data added | required | notApplicable | N/A |
| S4 | PII in logs or third parties | notices carry only config `<p>/<m>` and fixed text; no cloud call | required | evaluated | PASS |
| S5 | new dependencies | none | required | evaluated | PASS |
| S6 | file/network surfaces | none | required | notApplicable | N/A |
| T1 | gate log green and matching commit | header `gates@a61131f+worktree` and sha1 match; lint re-run OK | required | evaluated | PASS |
| T2 | new behavior covered | `supportsImages` and all `imageNotice` branches covered; call-site wiring is not covered (F1) | required | evaluated | PASS (the spec assigns wiring to a manual checkpoint scenario) |
| T3 | assertions check the spec criterion | exact strings, `deepEqual` on level and text, lookup-call assertions | required | evaluated | PASS |
| T4 | edge cases | undefined cfg, 3 invalid-localModel shapes, missing `input`, string `input`, null model | required | evaluated | PASS |
| T5 | existing tests tweaked | none; only the `GATE_TEST_FILES` list grew | required | evaluated | PASS |
| T6 | fixtures order/network/clock | pure fakes | optional | evaluated | PASS |
| T7 | load budget | none in spec | optional | notApplicable | N/A |
| T8 | red@ evidence | risk: normal | required if risk: high | notApplicable | N/A |
| W1 | UI change | terminal notices only | required | notApplicable | N/A |
| W2–W4, W6 | web performance | no UI | required if applicable | notApplicable | N/A |
| W5 | layout thrash | no UI | optional | notApplicable | N/A |

## Findings (optional, DEGRADE)

**F1 (T2, optional).** No automated test checks the two call sites in `extensions/index.ts`:
- No test covers the order "gate-ON notice, then image warning" in `/privacy on`.
- No test covers the order "D-2 check, then image warning, then gate ON/OFF line" in `/privacy-status`.
- A reorder or a deleted call passes `npm test`.
- Only the `grep -c "imageNotice("` = 2 check would catch a deleted call.
- The spec assigns this to a manual scenario at the checkpoint after tasks 5-7. Run that scenario there.

**F2 (C12, optional).** `imageNotice` calls `find` once and does not refresh the registry.
- A freshly added local model may give a false "not in the model registry" warning at `/privacy on` or `/privacy-status`.
- The warning is harmless, because the image stays withheld.
- The spec requires a single `find` for the notice. Task 6 adds a refresh only for `privacy_analyze`.
- Record this as known debt. No fix is needed in task 5.

**F3 (C7, nit).** The `GATE_TEST_FILES` edit in `scripts/lint-claims.ts` has uneven spacing: `"vision.test.ts","secretRules.test.ts"` has no space after the comma. Behavior is correct.

I found no required failure. The wiring in `/privacy on` and `/privacy-status` matches the delta spec order.

Another pass is not needed for task 5. The risk: high review of task 6 will consume `supportsImages` and should re-check the `ModelInputInfo` contract.

**verdict: DEGRADE** (optional findings F1, F2 and F3 go to `docs/known-debt.md`; task 5 may be marked `[x]`)
