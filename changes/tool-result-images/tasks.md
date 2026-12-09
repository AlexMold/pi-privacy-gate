# Tasks — tool-result-images (revision 5)

Status: APPROVED 2026-12-09.
Claim lint: `scripts/lint-claims.ts` reads a fixed `GATE_TEST_FILES` list and fails on a
missing file, so each task that creates a gate test file adds it to that list in the same task.

## Tasks

### 1. Claim register: A-4, D-6, D-3 image limit — risk: normal, size: XS
- [x] Add A-4 and D-6 rows to SPEC.md Claim Register; append the D009 limit to D-3; replace the assurance limitation "image content in tool results is not scanned in v1" with "image content in tool results is withheld unscanned (A-4); answers over image-only entries get no layer-1 diff (D-3)"
Acceptance: `grep -c "^| A-4 \|^| D-6 " SPEC.md` = 2 · `grep -c "not scanned in v1" SPEC.md` = 0 · `npm run lint:claims` exits 0
Verify: `grep -n "^| A-4 \|^| D-6 \|not scanned in v1" SPEC.md; npm run lint:claims` · Depends: none · Files: SPEC.md

### 2. Side-store entries with images — risk: normal, size: S
- [x] `WithheldEntry.images?: ImageContent[]`; key over text + images (text-only key unchanged); bound in base64 characters (default 67,108,864); new exports `setImageBound(chars)` and `clearStore()` (test isolation; each store test calls `clearStore()` first); eviction in Map insertion order (first = oldest), replace = delete + set; add `store.test.ts` to `GATE_TEST_FILES`
Acceptance: scenarios "two image-only results" and "same result withheld twice" pass · scenarios "bound exceeded" and "single entry larger than the bound" pass with text-only entries kept · `put({content:"x",...})` returns `sha256("x")[0:16]`
Verify: `node --test test/store.test.ts && npm run lint:claims` · Depends: 1 · Files: src/store.ts, test/store.test.ts, scripts/lint-claims.ts

### Checkpoint after tasks 1-2
- [x] `npm test` and `npm run lint:claims` green · human review before continuing (user ok 2026-12-09)

### 3. Extract the tool_result handler (no behaviour change) — risk: high, size: S
- [ ] Move the hook body to `handleToolResult(event, deps)` in src/toolResult.ts (deps: `allowed: boolean`, `gate: PrivacyGate | null`, `notify`, `put`); the extension loads the config (`loadConfig`, independent of `initGate`) before it computes `allowed`; tests pin the current text-only outputs; add `toolResult.test.ts` to `GATE_TEST_FILES`
Acceptance: tests for withhold, redact, pass and detector_down assert the exact returned content and notice text of the pre-change code · `extensions/index.ts` `tool_result` handler only builds deps and calls `handleToolResult` · `npm run lint:claims` exits 0
Verify: `node --test test/toolResult.test.ts && npm test && npm run lint:claims` · Depends: 1 · Files: src/toolResult.ts, extensions/index.ts, test/toolResult.test.ts, scripts/lint-claims.ts

### 4. Image withhold in the handler (A-4) — risk: high, size: S
- [ ] Image check after the allowlist, before the gate; placeholder and notice strings per the delta; store with images
Acceptance: delta scenarios "image-only", "text with PII plus an image", "clean text plus an image", "two images" pass (single placeholder, image data absent, one `info` notice, scan fn called 0 times) · "detector absent or down" passes · "allowlisted" and "allowlisted while the detector is not installed" return `undefined`
Verify: `node --test test/toolResult.test.ts` · Depends: 2, 3 · Files: src/toolResult.ts, src/gate.ts, test/toolResult.test.ts

### Checkpoint after tasks 3-4
- [ ] `npm test` and `npm run lint:claims` green · text-only regression tests from task 3 unchanged · human review before continuing

### 5. Image notice for the local model (D-6) — risk: normal, size: S
- [ ] `supportsImages(model)` and `imageNotice(cfg, find)` in src/vision.ts; wired into `/privacy on` (after the gate-ON notice, config loaded with failure → no notice) and `/privacy-status` (after the D-2 check); add `vision.test.ts` to `GATE_TEST_FILES`
Acceptance: delta scenarios "text-only local model", "model not in the registry", "no notice cases" pass · `grep -c "imageNotice(" extensions/index.ts` = 2 (call sites only; the import line has no parenthesis) · `npm run lint:claims` exits 0
Verify: `node --test test/vision.test.ts && npm run lint:claims; grep -n "imageNotice(" extensions/index.ts` · Depends: 1 · Files: src/vision.ts, extensions/index.ts, test/vision.test.ts, scripts/lint-claims.ts

### 6. privacy_analyze over stored images — risk: high, size: M
- [ ] `LocalCompleteFn` gains optional `images`; `analyzeWithheld` gains optional last argument `resolveImageSupport` (delta signature); the extension implements the resolver with the existing lookup + one refresh + `supportsImages`, and builds the user message with `buildAnalyzeMessage` (src/analyze.ts)
Acceptance: scenarios "image-capable local model" and "mixed entry" pass (diffMask on `content`) · scenarios "text-only local model", "local model not found" and "unknown key" pass in test/analyze.test.ts with a fake resolver (completion / resolver called 0 times as stated) · scenario "message with images" passes, and `grep -c "buildAnalyzeMessage(" extensions/index.ts` = 1; existing text-only analyze tests unchanged and green
Verify: `node --test test/analyze.test.ts && npm test` · Depends: 2, 5 · Files: src/analyze.ts, extensions/index.ts, test/analyze.test.ts

### 7. README section "Images in tool results" — risk: normal, size: XS
- [ ] Section states: images withheld unscanned, analysis needs a local model with image input, the warning text, `/privacy-allow` as the escape hatch, images in user messages not covered
Acceptance: `grep -c "^## Images in tool results" README.md` = 1 · `grep -c "does not accept images — images in tool results stay withheld, but privacy_analyze cannot read them" README.md` ≥ 1
Verify: `grep -n -A15 "^## Images in tool results" README.md` · Depends: 5 · Files: README.md

### Checkpoint after tasks 5-7
- [ ] `npm test` and `npm run lint:claims` green
- [ ] Manual run with a local model whose `input` contains `"image"` (scenario "real image-capable model"): one question about a withheld PNG with a known word; answer recorded in `changes/tool-result-images/reviews/manual-checkpoint.md`. If no such model is available, record `notRun` and the reason there; the task 6 checkbox then stays open
- [ ] Manual run, `pi -e ./` on `pi-privacy/auto` with a text-only local model: a tool returning an image shows one `info` notice and the placeholder; `/privacy on` shows the gate-ON notice, then the image warning, once; `/privacy-status` shows the image warning once, before the gate ON/OFF line. Result recorded in `changes/tool-result-images/reviews/manual-checkpoint.md`
- [ ] human review

## Testing Strategy
- Unit tests with `node --test`; each new gate test file cites its claim IDs (A-4, D-6, D-3, A-3, D-1) and is listed in `GATE_TEST_FILES` by the task that creates it.
- test/store.test.ts: key derivation, replace-on-same-key accounting and age, eviction order by Map insertion order, oversized single entry. Eviction order is Map insertion order, so same-millisecond puts are deterministic. Tests call `clearStore()` first and `setImageBound(small)`, with short synthetic base64 strings, not 64 Mi allocations. test/analyze.test.ts also calls `clearStore()` before it seeds entries.
- test/toolResult.test.ts: deps faked (notify recorder, scan fn call counter, put spy, allowed flag). Task 3 tests are written against the current code first and pass before and after extraction (regression witness). Task 4 RED reason: image-only result returns `undefined` (current code passes images).
- test/vision.test.ts: `supportsImages` and `imageNotice` on fixtures: `input` `["text"]`, `["text","image"]`, find → undefined, cfg undefined, invalid localModel.
- test/analyze.test.ts: task 6 RED reason: the completion receives no images, and a text-only model is still called for an image entry. Mixed-entry case asserts `[REDACTED_verbatim]`. `buildAnalyzeMessage` with images, with `[]` and with undefined (scenario "message with images").
- Egress at unit level: the handler's returned content is what enters context; tests assert the image `data` string is absent from it. A real-session egress proof with an image is out of this change (proposal Notes).
- Pi command wiring (order and count of notices) is verified by the manual checkpoint run, recorded in a file; it is not unit-tested.

## Discovered Tasks
(empty until execution finds work the change did not cover)
