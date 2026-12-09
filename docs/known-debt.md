# Known debt

| check | task | finding | verdict |
|-------|------|---------|---------|
| D002 scope | tool-result-images | Images in user messages (context hook) are not withheld | open |
| spec-critic O1 | tool-result-images | Living spec tool-result-gate at archive would hold only image requirements; A-1..A-3 stay in legacy SPEC.md | DEGRADE |
| spec-critic O3 (pass2 F8) | tool-result-images | Store key over text+mime+data has no separator or domain tag; an image entry can collide with a text-only entry whose content is the concatenation | DEGRADE |
| spec-critic O4 (pass2 F9) | tool-result-images | An evicted key gets "no withheld content ... Ask the user for the correct key"; the user cannot supply an evicted key (not-found half is moot: r3 keeps the existing registry not-found error) | DEGRADE |
| spec-critic O5 (pass3 F6) | tool-result-images | `/privacy-allow file:` matches only `input.path`; screenshot tools usually have no path, so only `session:<id>` (whole-session bypass) works; README/Notes call /privacy-allow the escape hatch without this limit | DEGRADE |
| spec-critic O6 (pass3 F7) | tool-result-images | `imageNotice` uses `find` without a registry refresh, analyze refreshes once: /privacy-status can say "not in the model registry" while analyze then finds the model | DEGRADE |
| C2 (task 1 F1) | tool-result-images | SPEC.md states A-4, D-6 and the D-3 image limit as current behavior from task 1; code lands in tasks 2-6. Do not release between task 1 and task 6 | DEGRADE |
| C2 (task 1 F2) | tool-result-images | D-6 register row does not repeat the exact warning/error strings (delta owns them); check register against shipped strings at Phase 7 | DEGRADE |
| T4 (task 2 F1) | tool-result-images | No test pins DEFAULT_IMAGE_BOUND = 67,108,864 (D012); a typo in the constant passes all store tests | DEGRADE |
| C12 (task 3 C12-1) | tool-result-images | `isAllowed` reads module-level `config` and returns false when it is null; the hook must call `ensureConfig()` first (temporal coupling, now pinned by the cold-config test, not visible in `isAllowed`) | DEGRADE |
| webperf N1 (task 3) | tool-result-images | With an invalid privacy-router.json, each tool_result reads the config file twice (hook `ensureConfig()` + `initGate()`); before task 3 once | DEGRADE |
| T6 (task 3 F3) / security C-note 2 | tool-result-images | `scripts/lint-claims.ts` GATE_TEST_FILES: no space after `"store.test.ts",` (cosmetic) | DEGRADE |
| spec-critic pass6 F9 | tool-result-images | No scenario for an invalid config while the gate is inactive (delta states the hook returns undefined before the config load, as today) | DEGRADE |
| spec-critic pass7 F6 | tool-result-images | proposal.md carries stale revision bookkeeping (P-A..P-D shown as proposed, status line); header refreshed at revision 8 only | DEGRADE |
| spec-critic pass8 H-unbounded, H-stale | tool-result-images | `<mimes>` has no cap on the number of entries (very many image blocks → long placeholder to the cloud); Data design still labels the bound PROPOSED although D012 is active | DEGRADE |
| spec-critic pass10 F4 | tool-result-images | "config cannot be loaded" not defined for a missing file (loadConfig returns defaults then, so no block); no scenario pins it | DEGRADE |
| spec-critic pass12 F3 | tool-result-images | No single line records user approval of the full revision 12 text; approvals are per decision (D022-D025) | DEGRADE |
| spec-critic pass12 F4 | tool-result-images | DT-1, DT-2, DT-3 titles contain "and"; DT-2 holds validation and the catch wrapper | DEGRADE |
| T3 (DT-1 code-reviewer F3, test-engineer T3) | tool-result-images | Test "hostile and allowlisted mimeTypes mix in block order" asserts the notice only, not the placeholder | DEGRADE |
| T2/T4 (DT-1 test-engineer, security-auditor S6-O1) | tool-result-images | No direct test of `imageMimesText` with a non-string mimeType (42, null, undefined) → `unknown`; DT-2 validation rejects these before the helper | DEGRADE |
| S4 (DT-1 security-auditor S4-O2) | tool-result-images | The raw (possibly hostile) mimeType stays in the side-store; task 6 must not copy it into any text sent outside the local model | DEGRADE |
| C6 (DT-2 code-reviewer F1) | tool-result-images | `logSafely` is defined twice with identical bodies (src/toolResult.ts, extensions/index.ts) | DEGRADE |
| T2/T4 (DT-2 test-engineer F1, F4) | tool-result-images | No test drives the D016 catch through the real hook (e.g. `isAllowed`/`initGate` throws on an image result); wiring is pinned only by the source-text count of `withFailClosed(` | DEGRADE |
| T2 (DT-2 test-engineer F2) | tool-result-images | No test for a throwing `console.error` inside the `withFailClosed` catch path (`logSafely` guard) | DEGRADE |
| T4 (DT-2 test-engineer F3; DT-5 test-engineer F1) | tool-result-images | Throwing-notify (D024) is tested on the image and text-withhold paths only; detector_down (now also reached by a null gate, DT-5), redact and text+image paths are not | DEGRADE |
| T4 (DT-2 test-engineer F5) | tool-result-images | No test pins that an allowlisted call with an invalid image block returns undefined (allowlist before validation) | DEGRADE |
| T2/T3 (DT-4 adversarial F1; DT-5 test-engineer F4) | tool-result-images | No gate enforces the required `configFailed` field: no typecheck script, `node --test` strips types; only the `grep -c "configFailed?:"` pin guards it | DEGRADE |
| T4 (DT-5 code-reviewer F1) | tool-result-images | "Gate failed to start" (e.g. `buildScanner` throws in `initGate()`) is not tested through the hook; only "not installed" is, plus `gate: null` at handler level | DEGRADE |
| C9/C12 (DT-5 code-reviewer F2) | tool-result-images | While the gate is null, every tool result calls `initGate()` again; a start failure writes its stderr line once per call (pre-existing, more visible now that each call withholds) | DEGRADE |
| S6 (DT-5 security-auditor S6-F2) | tool-result-images | Text-only side-store entries have no size bound (D012 bounds image chars only); with a null gate every text tool result is now stored, so memory grows for the whole session before /privacy-setup | DEGRADE |
| S4 (DT-5 security-auditor S4-F4) | tool-result-images | The notice reason `gate unavailable` does not tell "not installed" from "failed to start"; only a start failure leaves a stderr line (related: spec-critic pass14 F3) | DEGRADE |
| T4 (DT-5 test-engineer F2) | tool-result-images | Gate-null path tested with one text block only; no test with several text blocks (join by `\n`) under a null gate | DEGRADE |
| T3 (DT-5 test-engineer F3) | tool-result-images | The renamed task 3 gate-null test and the DT-5 handler-level test assert the same scenario with different payloads (overlap) | DEGRADE |
| T3 (DT-3 test-engineer F3) | tool-result-images | D017 "gate failed" via an exception is tested only through `withFailClosed` directly; no hook-level test makes a text-path dependency throw | DEGRADE |
| T4-F1 (task 4 test-engineer) | tool-result-images | Image entries store `categories: ["image"]`; the delta does not require it and no test covers a consumer until task 6 | DEGRADE |
| T4-F2 (task 4 test-engineer) | tool-result-images | No test makes `put` throw; since DT-2 `withFailClosed` returns the D016 block, but "stored nothing" may be false if `put` threw after `Map.set` (D024 named limit) | DEGRADE |
| T4-F3 (task 4 test-engineer) | tool-result-images | Mutation check notRun on tasks 4, DT-1..DT-3: StrykerJS is not configured | DEGRADE |
| spec-critic pass13 F6 | tool-result-images | Annotations carry revision bookkeeping drift (status lines, launch-vs-count lines); refreshed per revision only | DEGRADE |
| spec-critic pass13 F7 | tool-result-images | DT-5 "≥1 text block" does not say what happens when every text block is "" (key over "", `<C>` = 0) | DEGRADE |
| context hook, null gate | tool-result-images | The `context` hook passes user messages unscanned when `initGate()` is null (`extensions/index.ts`, `if (!g) return undefined`); DT-5 closes this only for tool results; strains D-1 | open |
| spec-critic pass14 F2 | tool-result-images | With a null gate, a detector_down entry cannot be analyzed (privacy_analyze needs the detector for the D-3 re-scan) although the placeholder points to privacy_analyze; escape hatch is /privacy-allow session; not in README | DEGRADE |
| spec-critic pass14 F3 | tool-result-images | D027 says "no new strings" but the notice reason `gate unavailable` is new (the delta fixes its exact text); the evaluation-order list has no explicit gate-null step | DEGRADE |
