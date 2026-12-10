# Tasks — tool-result-images (revision 15)

Status: APPROVED 2026-12-09 (baseline revision 5); discovered tasks DT-1..DT-5 approved 2026-12-09 (D015-D027; D015, D018 and D020 superseded).
Build order: 1, 2, 3, 4 (code), DT-1, DT-2, (checkpoint after DT-1 and DT-2), DT-3, then task 4's fix checkbox closes with a security-auditor re-run, then the checkpoint after tasks 3-4 and DT tasks, then DT-4, DT-5 and their checkpoint, then 5, 6, 7.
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
- [x] Move the hook body to `handleToolResult(event, deps)` in src/toolResult.ts (deps: `allowed: boolean`, `gate: PrivacyGate | null`, `notify`, `put`); the extension loads the config (`loadConfig`, independent of `initGate`) before it computes `allowed`; tests pin the current text-only outputs; add `toolResult.test.ts` to `GATE_TEST_FILES`
- [x] Fix T2 (cycle 1): code-reviewer T2-1 + test-engineer F1 (T2, T4) — no test fails when the hook's config pre-load (`ensureConfig()` before `allowed`) is removed; add cold-config hook tests (allowlisted session on first call; invalid config file does not throw)
Acceptance: tests for withhold, redact, pass and detector_down assert the exact returned content and notice text of the pre-change code · `extensions/index.ts` `tool_result` handler only builds deps and calls `handleToolResult` · `npm run lint:claims` exits 0
Verify: `node --test test/toolResult.test.ts && npm test && npm run lint:claims` · Depends: 1 · Files: src/toolResult.ts, extensions/index.ts, test/toolResult.test.ts, scripts/lint-claims.ts

### 4. Image withhold in the handler (A-4) — risk: high, size: M
- [x] Image check after the allowlist, before the gate; placeholder and notice strings per the delta; store with images (Phase 6: code-reviewer DEGRADE, test-engineer DEGRADE, web-performance-auditor PASS; security-auditor BLOCK S4/S6 is carried by the fix checkbox below per the approved build order; optional findings go to known-debt when the fix checkbox closes)
- [x] Fix S4, S6 (class: tool-supplied image fields): closes when DT-1 and DT-2 are [x] and a security-auditor re-run on task 4 returns PASS or DEGRADE (DT-1 and DT-2 depend on task 3 and on task 4's code checkbox, not on this fix checkbox) (security-auditor re-run 2026-12-09: PASS, reviews/security-auditor-task-4.md; cycle-0 BLOCK kept as reviews/security-auditor-task-4-cycle0.md; task 4 optionals in docs/known-debt.md)
Acceptance: delta scenarios "image-only", "text with PII plus an image", "clean text plus an image", "two images" pass (single placeholder, image data absent, one `info` notice, scan fn called 0 times) · "detector absent or down" passes · "allowlisted" and "allowlisted while the detector is not installed" return `undefined`
Verify: `node --test test/toolResult.test.ts` · Depends: 2, 3 · Files: src/toolResult.ts, src/gate.ts, test/toolResult.test.ts

### Checkpoint after tasks 3-4
- [x] Runs after DT-3 (folded into "Checkpoint after tasks 3-4 and DT-1..DT-3" below), because task 4 closes only with DT-1 and DT-2 (closed with that checkpoint, user ok 2026-12-09)

### 5. Image notice for the local model (D-6) — risk: normal, size: M
- [x] `supportsImages(model)` and `imageNotice(cfg, find)` in src/vision.ts; wired into `/privacy on` (after the gate-ON notice, config loaded with failure → no notice) and `/privacy-status` (after the D-2 check); add `vision.test.ts` to `GATE_TEST_FILES` (Phase 6: DEGRADE — adversarial F1-F3 optional, docs/known-debt.md; reviews/adversarial-task-5.md)
Acceptance: delta scenarios "text-only local model", "model not in the registry", "no notice cases" pass · `grep -c "imageNotice(" extensions/index.ts` = 2 (call sites only; the import line has no parenthesis) · `npm run lint:claims` exits 0
Verify: `node --test test/vision.test.ts && npm run lint:claims; grep -n "imageNotice(" extensions/index.ts` · Depends: 1 · Files: src/vision.ts, extensions/index.ts, test/vision.test.ts, scripts/lint-claims.ts

### 6. privacy_analyze over stored images — risk: high, size: M
- [x] `LocalCompleteFn` gains optional `images`; `analyzeWithheld` gains optional last argument `resolveImageSupport` (delta signature); the extension implements the resolver with the existing lookup + one refresh + `supportsImages`, and builds the user message with `buildAnalyzeMessage` (src/analyze.ts) (Phase 6: DEGRADE — security-auditor PASS, web-performance-auditor PASS, code-reviewer DEGRADE, test-engineer DEGRADE; optionals in docs/known-debt.md; checkbox stays open until the manual image-capable-model run at the checkpoint after tasks 5-7) (manual run notRun by user decision D030; reviews/manual-checkpoint.md)
Acceptance: scenarios "image-capable local model" and "mixed entry" pass (diffMask on `content`) · scenarios "text-only local model", "local model not found" and "unknown key" pass in test/analyze.test.ts with a fake resolver (completion / resolver called 0 times as stated) · scenario "message with images" passes, and `grep -c "buildAnalyzeMessage(" extensions/index.ts` = 1; existing text-only analyze tests unchanged and green
Verify: `node --test test/analyze.test.ts && npm test` · Depends: 2, 5 · Files: src/analyze.ts, extensions/index.ts, test/analyze.test.ts

### 7. README section "Images in tool results" — risk: normal, size: XS
- [x] Section states: images withheld unscanned, analysis needs a local model with image input, the warning text, `/privacy-allow` as the escape hatch, images in user messages not covered, and (D-7, D025) that while the gate is active an unloadable privacy-router.json blocks every tool result, and (D027) that before /privacy-setup text tool results are withheld while privacy/auto is on (Phase 6: cycle 0 BLOCK C2 → reviews/adversarial-task-7-cycle0.md; after Fix C2: DEGRADE — reviews/adversarial-task-7.md; F2-F4 optional in docs/known-debt.md)
- [x] Fix C2 (cycle 1): adversarial F1 (`reviews/adversarial-task-7.md`, BLOCK) — the D-7 bullet says an unloadable privacy-router.json "blocks every tool result until you fix the file", but `ensureConfig()` keeps the first copy that loads, so a file broken mid-session does not block; README states that limit (the D-7 sentence stays, spec basis: delta README requirement); RED/GREEN: `grep -c "keeps the first copy" README.md` 0 → 1 (cycle 1 recheck: C2 PASS, verdict DEGRADE)
Acceptance: `grep -c "^## Images in tool results" README.md` = 1 · `grep -c "does not accept images — images in tool results stay withheld, but privacy_analyze cannot read them" README.md` ≥ 1 · `grep -c "privacy-router.json.*blocks every tool result" README.md` ≥ 1 · `grep -c "before /privacy-setup" README.md` ≥ 1
Verify: `grep -n -A15 "^## Images in tool results" README.md` · Depends: 5, DT-5 · Files: README.md

### Checkpoint after tasks 5-7
- [x] `npm test` and `npm run lint:claims` green (180/180, lint OK @2eef381)
- [x] Manual run with a local model whose `input` contains `"image"` (scenario "real image-capable model"): one question about a withheld PNG with a known word; answer recorded in `changes/tool-result-images/reviews/manual-checkpoint.md`. If no such model is available, record `notRun` and the reason there; the task 6 checkbox then stays open (notRun, D030)
- [x] Manual run, `pi -e ./` on `pi-privacy/auto` with a text-only local model: a tool returning an image shows one `info` notice and the placeholder; `/privacy on` shows the gate-ON notice, then the image warning, once; `/privacy-status` shows the image warning once, before the gate ON/OFF line. Result recorded in `changes/tool-result-images/reviews/manual-checkpoint.md` (notRun, D030)
- [x] human review (user: "закрываем" 2026-12-09, D030)

## Testing Strategy
- Unit tests with `node --test`; each new gate test file cites its claim IDs (A-4, D-6, D-3, A-3, D-1) and is listed in `GATE_TEST_FILES` by the task that creates it.
- test/store.test.ts: key derivation, replace-on-same-key accounting and age, eviction order by Map insertion order, oversized single entry. Eviction order is Map insertion order, so same-millisecond puts are deterministic. Tests call `clearStore()` first and `setImageBound(small)`, with short synthetic base64 strings, not 64 Mi allocations. test/analyze.test.ts also calls `clearStore()` before it seeds entries.
- test/toolResult.test.ts: deps faked (notify recorder, scan fn call counter, put spy, allowed flag). Task 3 tests are written against the current code first and pass before and after extraction (regression witness). Task 4 RED reason: image-only result returns `undefined` (current code passes images).
- test/vision.test.ts: `supportsImages` and `imageNotice` on fixtures: `input` `["text"]`, `["text","image"]`, find → undefined, cfg undefined, invalid localModel.
- test/analyze.test.ts: task 6 RED reason: the completion receives no images, and a text-only model is still called for an image entry. Mixed-entry case asserts `[REDACTED_verbatim]`. `buildAnalyzeMessage` with images, with `[]` and with undefined (scenario "message with images").
- Egress at unit level: the handler's returned content is what enters context; tests assert the image `data` string is absent from it. A real-session egress proof with an image is out of this change (proposal Notes).
- Hook harness (exists since task 3): the `hook:` tests in test/toolResult.test.ts load `extensions/index.ts` with a fake `pi` and a temp `PI_PRIVACY_DIR`; DT-2 and DT-3 tests use it. Fault injection: (1) each hook call gets its own fake `ctx`, and the test chooses per call whether that call's `ui.notify` throws; with D024 that must NOT change the returned placeholder; (2) `withFailClosed` is called directly with a throwing `body` for the catch rows; on both the image path and the text withhold path the notice comes after `put`, so case (1) shows that a post-`put` notify failure does not escape (D024). Config failure: invalid JSON written to the temp `PI_PRIVACY_DIR` config. No other seam is added.
- DT-1 RED reason: the placeholder contains the raw hostile `mimeType`. DT-2 RED reason: the hook throws (or returns undefined) on an invalid image block. DT-2 RED reason (D024): a throwing `ui.notify` after `put` escapes the hook. DT-1 RED reason also covers `image/4026318119008877` passing the old pattern. DT-3 RED reasons: invalid config returns `undefined` (text passes), and a text-path exception escapes the hook.
- Pi command wiring (order and count of notices) is verified by the manual checkpoint run, recorded in a file; it is not unit-tested.

## Discovered Tasks

### DT-1. Allowlist `<mimes>` in the image placeholder and notice — risk: high, size: S — APPROVED 2026-12-09 (D015, superseded by D019)
Source: task 4 security-auditor F1 (S4, S6), `reviews/security-auditor-task-4.md`; spec-critic pass8 H-mime.
Limit class: exact-match allowlist of 10 MIME values (D019); everything else is `unknown`; no residual tool text reaches the placeholder.
- [x] Implement `<mimes>` per the delta notation (D019) (Phase 6: DEGRADE — code-reviewer DEGRADE, security-auditor DEGRADE, test-engineer DEGRADE, web-performance-auditor PASS; optionals in docs/known-debt.md)
Acceptance: scenario "hostile mimeType" (4 cases) and "every allowlisted mimeType" (10 cases) pass · existing A-4 tests unchanged
Verify: `node --test test/toolResult.test.ts` · Depends: 3, 4 (code checkbox) · Files: src/gate.ts, test/toolResult.test.ts

### DT-2. Validation and the D016 catch for image results — risk: high, size: M — APPROVED 2026-12-09 (D016, D021)
Source: task 4 security-auditor F2 (S6); code-reviewer F1 (C4); test-engineer T4-F2. Pi runner.js catch keeps the ORIGINAL content when the handler throws.
Limit class: shape-only validation (D021): `data` non-empty string, `mimeType` string; base64 not decoded, bytes not checked.
- [x] Validation before `put` in `handleToolResult` per the delta; guarded `ui.notify` / `console.error` everywhere after `put` (D024); `withFailClosed(content, body, notify)` in src/toolResult.ts with the D016 row (the D017 rows come in DT-3), used by the extension around its whole hook body (Phase 6: DEGRADE — security-auditor PASS, web-performance-auditor PASS, code-reviewer DEGRADE, test-engineer DEGRADE; optionals in docs/known-debt.md)
Acceptance: scenario "invalid image block" (5 cases) passes through the hook harness with the store unchanged · scenarios "notify throws after the store" (2 cases) and "body throws (image)" pass · `grep -c "withFailClosed(" extensions/index.ts` = 1
Verify: `node --test test/toolResult.test.ts` · Depends: 3, 4 (code checkbox) · Files: src/toolResult.ts, extensions/index.ts, test/toolResult.test.ts

### Checkpoint after DT-1 and DT-2
- [x] `npm test` and `npm run lint:claims` green · human review before continuing (user ok 2026-12-09)

### DT-2b. Rollback of this call's own key — REMOVED 2026-12-09 (D024 supersedes D020: no rollback; nothing after `put` may throw)

### DT-3. Text path and config failures fail closed (D-7) — risk: high, size: M — APPROVED 2026-12-09 (D017, D018, D022, D023)
Limit class: content-element shape allowlist (D023): only text with a string `text` and image elements are valid; future Pi content types block until supported.
Source: run 2 stop report ("outside this change"); user chose to include it here.
- [x] The two D017 rows: the hook catch returns the "gate failed" row when no element is an image; "content is not an array" and "config could not be loaded" per the evaluation order; add claim row D-7 to SPEC.md with the D025 text and cite it in the new tests (Phase 6: DEGRADE — security-auditor PASS, web-performance-auditor PASS, code-reviewer DEGRADE, test-engineer DEGRADE; optionals in docs/known-debt.md)
Acceptance: scenarios "exception on the text path", "config cannot be loaded", "malformed element without an image" (3 cases, incl. `text:42`), "precedence of config failure over a malformed element" and "content is not an array", "null element with an unloadable config" pass (hook harness; "exception on the text path" through `withFailClosed` directly) · task 3 regression tests unchanged except the invalid-config cold test, which now expects the D017 block (spec basis: D017) · `npm run lint:claims` exits 0 and `grep -c "^| D-7 " SPEC.md` = 1
Verify: `node --test test/toolResult.test.ts && npm test && npm run lint:claims` · Depends: DT-2 · Files: extensions/index.ts, src/toolResult.ts, test/toolResult.test.ts, SPEC.md

### Checkpoint after tasks 3-4 and DT-1..DT-3
- [x] `npm test` and `npm run lint:claims` green · text-only regression tests from task 3 unchanged except the D017 cases · task 4 fix checkbox closed · human review before continuing (runs before task 5) (user ok 2026-12-09)

### DT-4. Required `configFailed` plus allowlist-order tests — risk: normal, size: S — APPROVED 2026-12-09 (D026)
Source: DT-3 code-reviewer F1, test-engineer F1, F2 (known-debt rows; the closer deletes them).
- [x] `ToolResultDeps.configFailed: boolean` (required); tests for scenarios "allowlisted non-array content (DT-4)" and "allowlisted malformed element (DT-4)" (Phase 6: DEGRADE — adversarial F1 optional, docs/known-debt.md; reviews/adversarial-task-DT-4.md)
Acceptance: `grep -c "configFailed?:" src/toolResult.ts` = 0 · both scenarios pass through the hook harness · the three DT-3 known-debt rows are removed
Verify: `node --test test/toolResult.test.ts && npm test` · Depends: DT-3 · Files: src/toolResult.ts, test/toolResult.test.ts, docs/known-debt.md

### DT-5. Gate unavailable withholds text on the detector_down path — risk: high, size: M — APPROVED 2026-12-09 (D027)
Source: DT-3 reviewer note "gate null"; widens the known-debt row "Managed detector not installed + valid config" (the closer deletes it).
Limit class: only the `tool_result` hook; user messages (`context` hook) with a null gate still pass (known-debt row "context hook, null gate").
- [x] In `handleToolResult`, a null gate with ≥1 text block and no image takes the detector_down path per the delta (reason text `gate unavailable`); README task 7 later states that before /privacy-setup text tool results are withheld while privacy/auto is on (Phase 6: DEGRADE — code-reviewer DEGRADE, security-auditor DEGRADE, test-engineer DEGRADE, web-performance-auditor PASS; optionals in docs/known-debt.md)
- [x] SPEC.md D-1 row gains: "A null gate (detector not installed or failed to start) counts as unavailable: text tool results take the detector_down path (D027)."; new tests cite D-1 (same Phase 6 run)
Acceptance: scenarios "gate unavailable, text result" (hook harness, not installed), "gate unavailable, any cause (handler level)", "gate unavailable, allowlisted", "gate unavailable, empty content" pass; task 3 test "handleToolResult: gate null (detector not installed) returns undefined for text" now expects the detector_down placeholder (spec basis: D027) · `grep -c "null gate" SPEC.md` = 1 and `npm run lint:claims` exits 0 · `grep -c "Managed detector not installed" docs/known-debt.md` = 0
Verify: `node --test test/toolResult.test.ts && npm test && npm run lint:claims` · Depends: DT-4 · Files: src/toolResult.ts, test/toolResult.test.ts, SPEC.md, docs/known-debt.md
RED reason: the gate-null text result returns `undefined` (text passes unscanned).

### Checkpoint after DT-4 and DT-5
- [x] `npm test` and `npm run lint:claims` green · human review before continuing (runs before task 5) (user ok 2026-12-09; S6-F2 unbounded text stays debt by user decision)

### DT-6. Update the toolResult test key helper to D031 — risk: high (rides with Fix T4), size: XS — APPROVED 2026-12-10 (D032) (found 2026-12-09, build run 9)
Source: Fix T4 gate run, `reviews/gates-task-fix-T4.log` (triage entry). With D031 in `src/store.ts`, `npm test` fails 24 tests, all in test/toolResult.test.ts.
Cause: the helper `imgKey` (test/toolResult.test.ts:305-309) re-implements the pre-D031 image key; every image placeholder assertion pins that key.
Conflict: Fix T4 acceptance says "every existing store and toolResult test passes unchanged", but D031 changes every image key by design. test/toolResult.test.ts is not in Fix T4's Files.
- [x] Change only the `imgKey` helper to the D031 derivation (0xFF, then 8-byte BE length + UTF-8 bytes per field); no assertion changes (spec basis: D031, T5); Fix T4 acceptance reads "every existing store test, and every toolResult test with only `imgKey` changed, passes" (gates: reviews/gates-task-DT-6.log, 78/78 and 183/183; Phase 6 with Fix T4: DEGRADE — test-engineer DEGRADE T5 PASS, security-auditor DEGRADE; reviews/test-engineer-ship.md, reviews/security-auditor-ship.md)
Acceptance: `git diff -- test/toolResult.test.ts` touches only the `imgKey` helper · `node --test test/toolResult.test.ts` green (probe: 78/78 with only the helper changed) · `npm test` green
Verify: `node --test test/toolResult.test.ts && npm test` · Depends: Fix T4 (same Phase 6 run) · Files: test/toolResult.test.ts

## Ship remediation

### Fix T4 (cycle 1, class: store key) — risk: high, size: S — APPROVED 2026-12-09 (D031)
Source: reviews/test-engineer-ship.md F1 (required); same mechanism as known-debt O3 (the closer deletes that row).
- [x] `keyOf` in `src/store.ts` per the delta (D031); text-only keys unchanged; tests for scenarios "boundary shift does not collide (D031)" and "text-only entry never equals an image entry key (D031)" in `test/store.test.ts`, citing claim A-4 (cycle 1/3 recheck: test-engineer DEGRADE — cycle-0 F1 closed, F2/F3 optional; security-auditor DEGRADE — S6-F1 optional; optionals in docs/known-debt.md; cycle-0 reports kept as reviews/*-ship-cycle0.md)
Acceptance: both scenarios pass; every existing store test, and every toolResult test with only `imgKey` changed (D032), passes · `grep -c "spec-critic O3" docs/known-debt.md` = 0
Verify: `node --test test/store.test.ts && npm test && npm run lint:claims` · Depends: 2 · Files: src/store.ts, test/store.test.ts, docs/known-debt.md
RED reason: both entries get the same key and B overwrites A.
Re-run after the fix: test-engineer and security-auditor (ship label) only.

