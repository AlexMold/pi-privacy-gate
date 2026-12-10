reviewed: task-6 diff @ a61131f+worktree (fingerprint sha1 f6f9f547e329, matches the gate log) | reviewedBy: code-reviewer (fresh context) | decisionLog: D005, D006, D007, D008, D009, D010, D011, D012, D013, D014, D015, D016, D017, D018, D019, D020, D021, D022, D023, D024, D025, D026, D027 (active rows D005–D014, D017, D019, D021–D027 checked) | recheckCondition: diff changed / gates re-run / spec amended

Gate log `gates-task-6.log` carries `gates@a61131f+worktree` and the same fingerprint, so it is fresh. I did not re-run the suite. It shows 18/18 in `test/analyze.test.ts`, 180/180 in `npm test`, `lint:claims` OK, and `buildAnalyzeMessage(` count 1.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| C1 | task-6 diff | touches only task-6 files and hunks | required | evaluated | PASS |
| C2 | acceptance evidence in code | all task-6 acceptance items have code evidence | required | evaluated | PASS |
| C3 | type escapes at trust boundaries | no `any`/casts | required | evaluated | PASS |
| C4 | new failure paths | handled or rethrown | required | evaluated | PASS |
| C5 | committed junk | no TODO/FIXME/debug in the diff | required | evaluated | PASS |
| C6 | duplicates / long functions | none over the limits | optional | evaluated | PASS |
| C7 | naming | names do what they say | optional | evaluated | FINDING F2 |
| C8 | active decision-log rows | no contradiction | required | evaluated | PASS |
| C9 | observability of new failure paths | metric or structured log | optional | evaluated | FINDING F3 |
| C13 | mock/stub passed off as implementation | none | required | evaluated | PASS |
| C10 | import cycles / forbidden paths | judged from dependency-cruiser result | required if configured | notApplicable | no structural config; adoption offer stands |
| C11 | reach-through into module internals | judged from ast-grep / dependency-cruiser result | required if configured | notApplicable | no structural config; adoption offer stands |
| C12 | semantic coupling the import graph cannot see | none new | optional | evaluated | FINDING F1 |

Notes on the PASS rows:
- **C1:** the extension hunks are the import line and the `privacy_analyze` hunks, and nothing else.
- **C2:** the code sits at `src/analyze.ts:15-29` and `src/analyze.ts:67-86`, and in `extensions/index.ts` at the `findLocalModel`, `complete` and `resolveImageSupport` hunks. The scenarios are covered at `test/analyze.test.ts:59-190`. The wording matches the D-6 delta and D013 exactly.
- **C3:** the pi-ai type imports resolve, since `package.json:31` lists the dependency.
- **C4:** the resolver throw propagates to the existing fail-closed catch in `extensions/index.ts`, which says nothing was sent. The default resolver is `"no"`, so a missing resolver is fail-closed (D005, D-1).
- **C8:** this is consistent with D005, D008 and D009. The layer-1 diff still runs on `entry.content` only.
- **C13:** the fakes are test doubles for the DI seams. The production code runs real logic.
- **C9:** the new refusal paths return an `isError` result. The existing code has no metric convention, so I found no other violation.
- **T8 witness (test-engineer's check, noted here for task 6):** the log has `red@a61131f+worktree` with real failure reasons. The `test/analyze.test.ts` sha1 `1cdfa2bbac3e` is the same at red and at green. No existing test line was removed.

**Findings (all optional, DEGRADE):**

- **F1 (C12).** The resolver and `complete` each call `findLocalModel`, and each may trigger a registry refresh. The support check is not bound to the model that `complete` sends the images to.
  - Failure scenario: a refresh between the two lookups changes the model. `complete` then sends images to a model that the resolver did not check.
  - Recommended fix: have the resolver return the checked model, or cache it for one call.
  - The window is small and both lookups are local, so there is no cloud egress.
- **F2 (C7).** With no resolver passed, `analyzeWithheld` returns "does not accept images" for an image entry. The model is unknown in that case, so the message is wrong. The path is fail-closed and no production caller omits the resolver.
- **F3 (C9, also a test gap).** The extension wiring is not unit-tested. This covers the `resolveImageSupport` mapping of `supportsImages` to `"yes"`/`"no"`/`"not_found"`, the single refresh in `findLocalModel`, and the `buildAnalyzeMessage` call in `complete`. The task's acceptance only requires a `grep -c` and the manual checkpoint. A mis-mapped `yes`/`no` would pass `npm test`.
  - Recommended fix: extract `resolveImageSupport` as a pure function with an injected `find`, then test it.

I found no required failure and no BLOCK.

**Open before the task 6 checkbox:** the manual run with a real image-capable local model is still open. It is a checkpoint item recorded in `reviews/manual-checkpoint.md`, not part of this diff. The task 6 checkbox stays open until the run is done or recorded `notRun`.

**Verdict: DEGRADE.** Write F1–F3 to `docs/known-debt.md`, one row per finding. I recommend another pass for F3 only if the user asks for the extraction.
