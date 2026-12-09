review: task 2 | reviewed: git diff HEAD (src/store.ts, scripts/lint-claims.ts) + test/store.test.ts @1a8f678+worktree | reviewedBy: adversarial (fresh context) | decisionLog: D001, D002, D003, D004, D005, D006, D007, D008, D009, D010, D011, D012, D013, D014 | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `gates@1a8f678+worktree` matches HEAD plus the worktree. I read the log: `npm test` pass 81, fail 0; `lint:claims` OK with 18 claims; `store.test.ts` pass 8, fail 0; every command exit=0. I did not re-run the suite. `gtimeout` is missing, and `timeout` is missing on this machine. I did not run `node --test` by hand either.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| C1 | diff | Only task 2 files change: `src/store.ts`, `test/store.test.ts`, `scripts/lint-claims.ts` | required | evaluated | PASS |
| C2 | task 2 acceptance | Each criterion has evidence in code: `images?`, `keyOf`, `DEFAULT_IMAGE_BOUND`, `setImageBound`, `clearStore`, delete+set replace, eviction loop | required | evaluated | PASS |
| C3 | trust boundary | No `any` or casts; `import type ImageContent` only | required | evaluated | PASS |
| C4 | failure paths | No new throw paths; an oversize entry is kept by design | required | evaluated | PASS |
| C5 | junk | No TODO, FIXME or debug output | required | evaluated | PASS |
| C6 | duplicates | None over 30 lines | optional | evaluated | PASS |
| C7 | naming | Names match behavior | optional | evaluated | PASS |
| C8 | decision log | D012 bound matches `DEFAULT_IMAGE_BOUND` 67_108_864; D012 eviction rule is implemented; D011 and D013 are outside task 2 | required | evaluated | PASS |
| C9 | observability | No new failure paths | optional | notApplicable | N/A |
| C13 | stubs | Real store logic; the tests call the real module | required | evaluated | PASS |
| C10 | import cycles | No structural config; the adoption offer stands | required if configured | notApplicable | N/A |
| C11 | reach-through | No structural config; the adoption offer stands | required if configured | notApplicable | N/A |
| C12 | semantic coupling | `imageBound` is module-level state, reset by `clearStore`; the spec names this | optional | evaluated | PASS |
| S1 | secrets | None in the diff | required | evaluated | PASS |
| S2 | injection | No SQL, shell or URL surface | required | notApplicable | N/A |
| S3 | permissions | No endpoint | required | notApplicable | N/A |
| S4 | PII in logs or third parties | No logging; images stay in memory | required | evaluated | PASS |
| S5 | dependencies | `@earendil-works/pi-ai` is already a peer dependency; the change adds a type import only | required | evaluated | PASS |
| S6 | file/network surfaces | None | required | notApplicable | N/A |
| T1 | gate log | Green, and the commit matches the worktree diff | required | evaluated | PASS |
| T2 | new behavior covered | Tests cover: unchanged text-only key, image keys, mime in key, replace counted once and newest, eviction, oversize entry, text-only never evicted, `clearStore` | required | evaluated | PASS |
| T3 | assertions | Assertions check observable `get`, `list` and key results | required | evaluated | PASS |
| T4 | edge cases | Same data with a different mime, replace, oversize and the bound of 1 are all tested | required | evaluated | PASS |
| T5 | tweaked tests | Only a new test file; the one edit to existing files adds `store.test.ts` to `GATE_TEST_FILES` | required | evaluated | PASS |
| T6 | fixtures | No clock, network or order dependence; `beforeEach` calls `clearStore` | optional | evaluated | PASS |
| T7 | load budget | None in the spec | optional | notApplicable | N/A |
| T8 | red evidence | Task risk is normal | required if risk: high | notApplicable | N/A |
| W1 | UI change | Pure backend | required | evaluated | PASS (N/A) |
| W2–W4, W6 | web performance | No UI change | required if applicable | notApplicable | N/A |
| W5 | reflow | No UI change | optional | notApplicable | N/A |

## Findings

**F1 (optional, T4, DEGRADE).** No test pins `DEFAULT_IMAGE_BOUND`.
- D012 names the value 67,108,864.
- A typo in the constant would pass all 8 tests.
- Add one assertion on the exported constant. A value in `docs/known-debt.md` also covers it. I did not edit the file.

**F2 (nit, no new row).** The store key has no separator between content, mime and data.
- A concatenation collision can occur between an image entry and a text-only entry.
- A put with the colliding key deletes the text-only entry.
- This breaks "text-only entries are never evicted" in that rare case.
- `docs/known-debt.md` already holds this as spec-critic O3 (pass2 F8). I added no new row.
- The task keeps the text-only key unchanged, so the fix needs a spec decision.

**F3 (nit).** `setImageBound` does not validate its input.
- With `NaN` or a negative number, a put evicts every other image entry.
- The function is internal and used only by tests. No spec requirement covers it.

No required check failed. No required check is `notRun`.

I recommend one more pass at Phase 7. The `tool_result` handler and the `analyze` wiring in tasks 3 to 6 are `risk: high` and carry the main exposure.

verdict: DEGRADE — F1 only (optional)
