The pass is done. I read the revision 5 artifacts, the pass4 report, the decision log and the current code (`src/store.ts`, `src/analyze.ts`, `extensions/index.ts`, and the pi-ai `UserMessage` type). The report follows.

**reviewed:** HEAD~1..worktree@1a8f678 (changes/tool-result-images/, revision 5, untracked) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001, D002, D003, D004, D005, D006, D007, D008, D009, D010 | **recheckCondition:** This is pass5. Pass4 F1, F2 and F3 are closed. The new findings F1 and F2 are mechanical-class. Fix them, then record `pass5: 2 findings, mechanical` and `recheck: mechanical, no pass` in `## Annotations`. Rule 2b(a) gives a mechanical revision no new critic pass. If the revision changes a requirement, run one pass limited to A3 and H2.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks.md 1-7 | each task has a done state that you can check objectively | required | evaluated | PASS |
| A2 | tasks.md order | no task uses the output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy vs tasks and scenarios | each required behaviour has a test or a verify step, and the Testing Strategy agrees with the delta | required | evaluated | FAIL (F1) |
| A4 | exact strings (P-C) | the user-facing strings have one literal form | required | evaluated | PASS |
| A5 | Approach vs D001-D010, ADR-0001, SPEC A-1..A-3, D-1..D-5 | no conflict with an active row or an ADR | required | evaluated | PASS |
| A6 | task → delta trace, Files vs Context | every task traces to a requirement, and no task touches code outside Context | required | evaluated | PASS |
| H1 | missing requirement | the delta covers every behaviour that the tasks change | required | evaluated | PASS |
| H2 | ambiguous SHALL | each SHALL has one interpretation | required | evaluated | FAIL (F1, F2) |
| H3 | untestable scenario | each THEN can be seen in a test or in the manual checkpoint | required | evaluated | PASS |
| H4 | storage change → Data design | a store change has a Data design section | required | evaluated | PASS |
| H5 | contract gap between tasks | each interface that one task gives to another is specified | required | evaluated | PASS |
| T-shape | task titles | no title contains "and" | required | evaluated | PASS |
| pass4-F1 | `buildAnalyzeMessage` + manual image-model step | the "yes" path is shown by a unit scenario and a manual step | required | evaluated | PASS |
| pass4-F2 | "oldest" in the delta and Data design | eviction order has one meaning | required | evaluated | PASS |
| pass4-F3 | `<C>` separator | the join literal is `\n` | required | evaluated | PASS |
| A7 | refusal space | no task adds a parser, a normalizer or a shape heuristic | optional | notApplicable | — |
| P-B | 64 Mi bound value | the user decides the bound | required | notApplicable | The Phase 4 approval gate decides the value. This is not a finding for this pass. |

### Findings

**F1 (A3/H2, required, mechanical). The Testing Strategy still holds revision 4 text.**
- `tasks.md:58` says "eviction order by `ts`".
- The delta (`spec.md:66-68`) and Data design (`proposal.md:66`) say "first in Map insertion order" and "`ts` … is not used for eviction".
- The same line `tasks.md:58` then says "Eviction order is Map insertion order". So one paragraph states two rules.
- Failure: the implementer writes a store test that orders by `ts`. That test passes or fails according to timing, and it contradicts the delta.
- `tasks.md:61` lists the analyze tests but does not list the "message with images" scenario for `buildAnalyzeMessage`. Task 6 acceptance names that scenario, but the Testing Strategy does not.
- Fix: In `tasks.md:58`, replace "eviction order by `ts`" with "eviction order by Map insertion order".
- Fix: In `tasks.md:61`, add "`buildAnalyzeMessage` with images, and with no images (scenario 'message with images')".

**F2 (H2, required, mechanical). The delta does not say what an empty image list means for `buildAnalyzeMessage`.**
- `spec.md:91-93` says the function returns blocks "when images are given" and returns `userPrompt` "otherwise".
- The scenario at `spec.md:111` says "with no images it returns `"Q"`".
- The function can get `images = []`. That list is "given", but it holds no images. One reading returns `[{type:"text", text:"Q"}]`. The other reading returns `"Q"`.
- `WithheldEntry.images?` is optional. A store that writes `images: []` for text-only entries then changes the message type for text-only analyze. That breaks "text-only entries … keep their current output".
- Fix: State "`images` undefined or empty → `userPrompt`". Add `buildAnalyzeMessage("Q", [])` → `"Q"` to the scenario.

### Verdict: BLOCK

Two required checks failed: A3 and H2. Both findings are mechanical-class wording fixes, so they get no new critic pass (rule 2b(a)). All three pass4 findings are closed. This pass has no optional findings, so `docs/known-debt.md` gets no new rows. I did not edit any files.
