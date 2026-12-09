**reviewed:** HEAD~1 diff (revision 8) @3e6959e + working tree | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001, D002, D003, D004, D005, D006, D007, D008, D009, D010, D011, D012, D013, D014, D015, D016, D017 (all active) | **recheckCondition:** re-run on any revision that changes requirements, tasks DT-1..DT-3, or P-G. Name the failing IDs A1, A2, A3, A4, A7, H-rollback, H-mime in the recheck prompt.

**Rows**

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks DT-2, DT-3, 5 | Size follows the file count (S = 1-2 files, M = 3-5, L = 5-8; split L) | required | evaluated | FAIL |
| A1 | tasks 4, DT-1, DT-2, DT-3 | Each task has a done-state, risk, size, Acceptance, Verify, Depends, Files | required | evaluated | PASS |
| A2 | tasks 4, DT-1, DT-2 | Dependency order has no cycle | required | evaluated | FAIL |
| A2 | tasks DT-2, DT-3 | Acceptance uses only output that the task or an earlier task builds | required | evaluated | FAIL |
| A3 | task 7, delta README sentence | Each delta requirement has a matching test or check | required | evaluated | FAIL |
| A3 | DT-1..DT-3 | Testing Strategy names the RED reason and the fault mechanism | required | evaluated | PASS |
| A4 | tasks DT-2, DT-3 | Acceptance is observable | required | evaluated | PASS |
| A5 | proposal vs D001-D017 | No active row is contradicted | required | evaluated | PASS |
| A5 | proposal, tasks, delta | The approved status matches the pending decision P-G | required | evaluated | FAIL |
| A6 | tasks 1-7, DT-1..DT-3 | Every task traces to a delta requirement | required | evaluated | PASS |
| A7 | DT-1 (D015 mime rule), DT-2 (validation rule) | A shape heuristic names its limit class or has a differential property test | required | evaluated | FAIL |
| H-rollback | delta "Tool result handling fails closed" | Rollback is correct under concurrency and eviction | required | evaluated | FAIL |
| H-mime | D015 pattern vs its stated purpose | The pattern closes the PII and injection channel | required | evaluated | FAIL |
| H-data | Data design section | Storage change has a Data design section | required | evaluated | PASS |
| H-ambig | delta SHALL statements | No ambiguous SHALL | required | evaluated | PASS |
| H-contract | task 4 vs DT-3 text path | Contract between tasks is complete | required | evaluated | PASS |
| H-scratch | `.gitignore` | `git check-ignore` on the scratch path exits 0 | required | evaluated | PASS |
| H-pi | proposal claim on Pi `runner.js` | A throwing handler keeps the original result | required | evaluated | PASS |
| H-unbounded | placeholder size | Placeholder length is bounded | optional | evaluated | FAIL |
| H-stale | proposal Data design label | Labels match the decision log | optional | evaluated | FAIL |
| H-annot | `## Annotations` | The pass8 line is recorded | required | notRun | notRun |

**Findings**

1. **A1 — size.** DT-2 lists 5 files (`src/toolResult.ts`, `src/gate.ts`, `src/store.ts`, `extensions/index.ts`, `test/toolResult.test.ts`) and is labeled `size: S`. By the rubric 5 files is L, and L tasks are split.
   - DT-2 also bundles validation, rollback, `remove(key)`, the catch and 3 scenario groups.
   - DT-3 lists 4 files and task 5 lists 4 files, both labeled S. Both are M.
   - Fix: split DT-2 into validation and catch (D016), then rollback with `remove(key)`. Relabel DT-3 and task 5 as M.

2. **A2 — cycle.** Task 4 has the checkbox "Fix S4, S6 … unblocked: DT-1 and DT-2". The Checkpoint text says "task 4 closes only with DT-1 and DT-2". DT-1 and DT-2 both say `Depends: 4`.
   - Task 4 cannot close before DT-1 and DT-2 finish. DT-1 and DT-2 cannot start before task 4 closes.
   - Fix: move the S4 and S6 checkbox out of task 4, or set task 4 to close without it.

3. **A2 — DT-2 acceptance.** DT-2 acceptance requires scenario "content is not an array". That scenario returns the D017 "gate failed" block.
   - The D017 catch and block are built in DT-3. DT-3 depends on DT-2.
   - The DT-2 action text lists only the D016 row.
   - DT-2 cannot pass its own acceptance. Fix: move that scenario to DT-3, or move the D017 catch into DT-2.

4. **A3 — README sentence.** The delta SHALL-statement requires the README to state that an unloadable `privacy-router.json` blocks every tool result (D-7). Task 7 acceptance greps only the section header and the warning text. Nothing checks the D-7 sentence. Add a third grep for that sentence.

5. **A5 — approval status.** `proposal.md` says "APPROVED 2026-12-09 (user YES); decisions D011-D014 logged". `tasks.md` says "Status: APPROVED 2026-12-09" for revision 8. P-G (claim D-7) is still "pending the user" and has no decision-log row.
   - DT-3 requires a SPEC.md row D-7 and tests that cite D-7. Task 7 requires README text for D-7.
   - No decision backs D-7. If the user rejects P-G, DT-3 and task 7 hold unapproved scope.
   - Fix: record the revision 8 approval and log P-G as D018 before `/build` continues, or mark DT-3 and task 7 blocked on P-G.

6. **A7 — shape heuristics.** DT-1 adds a regex shape filter, `^image/[a-z0-9.+-]{1,64}$`. DT-2 adds the validation rule (non-empty string `data`, string `mimeType`, element shape).
   - Neither task names a limit class on its `tasks.md` line. Neither has a differential test against ground truth.
   - Acceptance is one hostile example plus 5 invalid-block cases. The refusal space is infinite.
   - Fix: name the limit class on each task line for the user to confirm at the gate (D028/D029). Add a corpus test, or name the residual (see finding 8).

7. **H-rollback — concurrency.** The catch deletes "every key added during the call" (keys present now minus keys recorded at the start). `put` is called after an awaited scan. Pi can run tools in parallel.
   - A concurrent hook call can add a legitimate key while this call is awaiting. A failure then deletes that other call's entry.
   - Its placeholder tells the user to use `privacy_analyze` with that key, and the key no longer exists.
   - Fix: track the keys this call itself returned from `put`. Add a scenario with two interleaved calls.

8. **H-rollback — eviction and replace.** The scenarios require `list()` after a failure to equal `list()` before the call. A `put` that fails at `notify` may already have evicted older image entries (bound exceeded). It may also have replaced an existing key (delete and re-insert).
   - The spec says an existing key "is left as it was". Eviction cannot be rolled back by `remove(key)`.
   - Fix: state that eviction and reorder are not rolled back and narrow the `list()` claim, or snapshot and restore. Add a scenario.

9. **H-mime — pattern does not close the channel.** D015 says `mimeType` is a "PII or prompt-injection channel". The pattern allows digits, `.`, `+`, `-` and letters up to 64 chars after `image/`.
   - `image/4026318119008877` and `image/ignore-previous-instructions` match and reach the provider unscanned.
   - The spec claims the hostile value is neutralized, but only a one-example scenario checks it. Fix: allowlist known subtypes (`png`, `jpeg`, `gif`, `webp`, `svg+xml`, …), or name the residual 64-char channel as a limit (links to finding 6).

10. **H-unbounded (optional).** `<mimes>` has no cap on the number of entries. A result with very many image blocks makes a very long placeholder that goes to the cloud. Add a count cap, or accept it as debt.

11. **H-stale (optional).** The Data design says "Bound (PROPOSED, user decision at approval)", but D012 is active. Known-debt pass7 F6 already tracks the stale bookkeeping. Write one row in `docs/known-debt.md` for findings 10 and 11.

12. **H-annot — notRun.** The `## Annotations` section has no `pass8: <n> findings, <class>` line for this pass. The author adds it after reading this report (rule 2b(d)). Revision 8 changed requirements, so this pass is allowed under 2b(a)-(b).

Findings 1-9 and 12 are required, and findings 10-11 are optional.

**Verdict: BLOCK**

Another spec-critic pass is recommended after revision 9. The pass should cover only the failing IDs: A1, A2, A3, A5, A7, H-rollback, H-mime.
