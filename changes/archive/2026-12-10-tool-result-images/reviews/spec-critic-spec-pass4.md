**reviewed:** HEAD~1..worktree@1a8f678 (changes/tool-result-images/, revision 4, untracked) | **reviewedBy:** spec-critic (fresh context) | **decisionLog:** D001, D002, D003, D004, D005, D006, D007, D008, D009, D010 | **recheckCondition:** F1 and F2 change tests or requirements. After the revision that fixes them, run one pass limited to A3, H2 and H3. F3 is mechanical, so it gets no new pass (rule 2b(a)). This is pass4. Record `pass4: 3 findings, requirements` in `## Annotations`.

| ID | subject | criterion | requirement | state | result |
|---|---|---|---|---|---|
| A1 | tasks.md 1-7 | each task has a done state that you can check objectively | required | evaluated | PASS |
| A2 | tasks.md order | no task uses the output of a later task | required | evaluated | PASS |
| A3 | Testing Strategy vs tasks and scenarios | each required behaviour has a test or a verify step that can show it | required | evaluated | FAIL (F1) |
| A4 | exact strings (P-C) | the user-facing strings have one literal form | required | evaluated | FAIL (F3) |
| A5 | Approach vs D001-D010, ADR-0001, SPEC A-1..A-3, D-1..D-5 | no conflict with an active row or an ADR | required | evaluated | PASS |
| A6 | task → delta trace, Files vs Context | every task traces to a requirement, and no task touches code outside Context | required | evaluated | PASS |
| H1 | missing requirement | the delta covers every behaviour that the tasks change | required | evaluated | PASS |
| H2 | ambiguous SHALL | each SHALL has one interpretation | required | evaluated | FAIL (F2) |
| H3 | untestable scenario | each THEN can be seen in a test or in the manual checkpoint | required | evaluated | FAIL (F1) |
| H4 | storage change → Data design | a store change has a Data design section | required | evaluated | PASS |
| H5 | contract gap between tasks | each interface that one task gives to another is specified | required | evaluated | PASS |
| T-shape | task titles | no title contains "and" | required | evaluated | PASS |
| A7 | refusal space | this pass covers A1-A6 and the spec-hole checks only, and no task adds a parser | optional | notApplicable | — |
| P-B | 64 Mi bound value | the user decides the bound | required | notApplicable | The Phase 4 approval gate decides the value. This is not a finding for this pass. |

### Findings

**F1 (A3/H3, required, requirements). Nothing verifies the extension path that sends images to the local model.**
- The delta says: "`privacy_analyze` SHALL pass the images to the local model when the resolver returns `"yes"`."
- Task 6 makes the extension do two things: implement `resolveImageSupport` (lookup, one refresh, `supportsImages`), and append image blocks to the `streamSimple` user message (`extensions/index.ts:357`).
- `test/analyze.test.ts` uses a fake `complete` and a fake resolver. It shows only that `analyzeWithheld` gives the images to `complete`. It does not show that the extension puts them into the message.
- The Testing Strategy covers the extension only for notice order and count. The checkpoint after tasks 5-7 uses a text-only local model, so the `"yes"` path never runs.
- D003 records that the user's local model (ollama:qwen4) is unverified. If the extension drops the images, the model answers from an empty document, and no gate detects it.
- Failure: the extension still sends `content: user` as a string. Every unit test passes, and the manual checkpoint passes. Image analysis then fails silently in real use.
- Fix: Add a manual checkpoint step that uses a local model with `input` `["text","image"]`. Ask one question about a withheld image and record the answer in `reviews/manual-checkpoint.md`. As an alternative, extract the message builder into a pure function and unit-test that it outputs `[text block, ...image blocks]`.

**F2 (H2, required, requirements). Two entries with the same `ts` make "oldest" ambiguous.**
- The delta defines "oldest" as "the smallest `ts`". `put` sets `ts` from `Date.now()` (`src/store.ts:21`), which has millisecond resolution.
- Store tests use short synthetic strings, so several puts happen in the same millisecond. This occurs in almost every run.
- With equal `ts`, the spec does not say which entry gets evicted. In scenario "same result withheld twice", the replaced entry can have the same `ts` as another entry. "The entry is the newest" then has no single meaning.
- Failure: an implementation that picks the last entry with the minimum `ts` evicts the wrong entry. Scenario "bound exceeded" passes or fails depending on timing.
- Fix: Define "oldest" as the first entry in Map insertion order, where a replace is delete followed by set. Alternatively, break `ts` ties by Map order. State the rule in the delta and in Data design.

**F3 (A4, required, mechanical). The separator for "the joined text blocks" is not given.**
- `<C>` in the placeholder is the length of "the joined text blocks". The Approach says `content` is "the joined text".
- The current code joins with `"\n"` (`extensions/index.ts:275`). The delta does not give that literal.
- With two text blocks `"a"` and `"b"`, `<C>` is 3 with `"\n"` and 2 with `""`. The store key changes in the same way.
- Fix: State "joined by `\n`, as for text-only results" in the delta notation for `<C>` and in Data design.

### Verdict: BLOCK

The required checks A3, A4, H2 and H3 failed. F1 and F2 are requirements-class, so after the revision one fresh spec-critic pass is needed, limited to A3, H2 and H3. F3 is mechanical. This pass has no optional findings, so `docs/known-debt.md` gets no new rows. I did not edit any files.
