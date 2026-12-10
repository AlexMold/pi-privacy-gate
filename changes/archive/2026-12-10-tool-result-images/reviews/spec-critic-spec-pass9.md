**Report: spec-critic, scope: spec, change: tool-result-images, revision 9**

reviewed: HEAD~1..working tree @3e6959e | reviewedBy: spec-critic (fresh context) | decisionLog: D001-D014, D016-D021 active (D015 superseded by D019) | recheckCondition: re-run when the delta, tasks.md or the Approach/Data design change a requirement. A wording-only edit earns no pass.

No gate log exists for this pass. I judged the artifacts only.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks.md, all tasks and DT-1..DT-3 | Each task has risk, size, ≤3 acceptance, verify, depends, files | required | evaluated | PASS |
| A2 | tasks.md, DT-1, DT-2 | A task's Depends lists every task whose output it changes | required | evaluated | FAIL (F1) |
| A2 | tasks.md, task 7 | Depends covers the DT-3 claim D-7 | required | evaluated | FAIL (F2) |
| A3 | Testing Strategy | Each task has a matching test plan | required | evaluated | PASS |
| A4 | delta, scenario "concurrent call keeps its entry" | The scenario can fail for the defect it names | required | evaluated | FAIL (F3) |
| A4 | delta, D016 and D017 strings | A fixed string states only true facts | required | evaluated | FAIL (F4) |
| A5 | proposal.md, Approach and Decisions | No contradiction of an `active` decision-log row | required | evaluated | FAIL (F5) |
| A6 | tasks.md, DT-3 Files | Files list covers every file the delta requires | required | evaluated | FAIL (F6) |
| A7 | tasks.md, DT-3 | The validation heuristic has a named limit class or a differential test | required | evaluated | FAIL (F7) |
| A7 | tasks.md, DT-1, DT-2, DT-2b | Limit class named on the task line | required | evaluated | PASS |
| H-ambig | delta, evaluation order and catch path | The catch path is defined for every input shape | required | evaluated | FAIL (F8) |
| H-storage | proposal.md, Data design | Every store API change is listed | required | evaluated | FAIL (F9) |
| H-checkpoint | tasks.md | A checkpoint follows every 2-3 tasks | required | evaluated | FAIL (F10) |
| H-missing-req | delta | Each task traces to a requirement | required | evaluated | PASS |
| Annotations | proposal.md | One pass line per pass and a valid convergence record | required | evaluated | PASS |
| Judgement | known-debt rows | Stale bookkeeping and the mime cap are recorded | optional | evaluated | PASS (existing rows) |

**Findings**

- **F1 (A2).** DT-1 and DT-2 say `Depends: 3`. The `<mimes>` output and the image path first exist in task 4. DT-1 changes `src/gate.ts` placeholder code that task 4 writes. DT-2 validates image blocks that only task 4 handles. Add "task 4 (code checkbox)" to both. The build order already runs task 4 first.
- **F2 (A2).** Task 7 says `Depends: 5`. Its third acceptance grep checks the D-7 README sentence. That sentence needs DT-3 (D018). Add DT-3 to Depends.
- **F3 (A4).** The scenario "concurrent call keeps its entry" is sequential. Call A finishes before call B starts. A broad rollback that diffs `list()` before and after B also passes it. The RED reason "a broad rollback removes a concurrent call's key" cannot occur. Interleave the calls: A's `put` must happen between B's start and B's failure.
- **F4 (A4).** The D016 string says "Nothing was kept for privacy_analyze". The D017 strings say "Nothing from this result was kept". D020 keeps a pre-existing key on failure, and the scenario "pre-existing key survives a failed call" requires it. The entry for the same result then stays in the store. The strings and the scenario contradict each other. The proposal's r8 claim "the strings are then always true" is false. Reword the strings to "this call stored nothing", or drop the survival rule.
- **F5 (A5).** The Approach line "`<mimes>` filter (D015): … matches the pattern" contradicts D019, the active exact allowlist. D015 is superseded. The Decisions list still says "Proposed in revision 8, pending the user: P-G", but D018 is logged. Rewrite the Approach line to cite D019. Mark P-G as logged.
- **F6 (A6).** DT-3 Files omits `src/toolResult.ts`. The delta puts validation in `handleToolResult`. The D017 "malformed element without an image" and "content is not an array" rows need code there. Add the file, or move the D017 validation to the extension and say so.
- **F7 (A7).** DT-3 adds a shape heuristic: an element is malformed unless it is `type` `text` with a string `text`, or `type` `image`. DT-3 names no limit class. D021 covers image-block validation only. This heuristic changes pre-change behavior: a text block with a non-string `text` is now blocked. Name the limit class on the DT-3 line for the user to confirm.
- **F8 (H-ambig).** The catch path and step 3 test "≥1 element has `type` `image`". The delta does not say this test is null-safe. For `[null]` plus a config failure, or `[null]` plus an exception, a plain `e.type` read throws inside the catch. No scenario covers `[null]` on those paths. State that the image test is null-safe. Add a scenario for `[null]` with an unloadable config.
- **F9 (H-storage).** Data design lists only `setImageBound` and `clearStore` as new exports. The delta and DT-2b require `remove(key)`. Add `remove(key)` to Data design with its semantics: it deletes the entry and its image count.
- **F10 (H-checkpoint).** Six tasks run between checkpoints: 3, 4, DT-1, DT-2, DT-2b and DT-3. The rule is a checkpoint every 2-3 tasks. Add a checkpoint after DT-2, or after DT-2b.

**Verdict: BLOCK**

10 required checks failed: F1-F10. The changes in F3, F4, F7 and F8 alter requirements, so they earn one more critic pass. F1, F2, F5, F6, F9 and F10 are mechanical.
