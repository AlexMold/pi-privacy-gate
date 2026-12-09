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
| delta revision 6 (pass6 F7) | tool-result-images | Managed detector not installed + valid config: text tool results pass unscanned while the gate is active (D-1/D-5 tension); out of this change by user scope (D017 covers exceptions and config only) | open |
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
| T4 (DT-2 test-engineer F3) | tool-result-images | Throwing-notify (D024) is tested on the image and text-withhold paths only; detector_down, redact and text+image paths are not | DEGRADE |
| T4 (DT-2 test-engineer F5) | tool-result-images | No test pins that an allowlisted call with an invalid image block returns undefined (allowlist before validation) | DEGRADE |
| C12 (DT-3 code-reviewer F1) | tool-result-images | `ToolResultDeps.configFailed` is optional; a caller that omits it fails open on an unloadable config (only production caller sets it) | DEGRADE |
| T4 (DT-3 test-engineer F1) | tool-result-images | No test pins step 2 before step 4: non-array content on an allowlisted call must return the D017 "gate failed" block | DEGRADE |
| T4 (DT-3 test-engineer F2) | tool-result-images | No test pins an allowlisted malformed element (`[null]`, loaded config) returning undefined (allowlist before validation) | DEGRADE |
| T3 (DT-3 test-engineer F3) | tool-result-images | D017 "gate failed" via an exception is tested only through `withFailClosed` directly; no hook-level test makes a text-path dependency throw | DEGRADE |
| T4-F1 (task 4 test-engineer) | tool-result-images | Image entries store `categories: ["image"]`; the delta does not require it and no test covers a consumer until task 6 | DEGRADE |
| T4-F2 (task 4 test-engineer) | tool-result-images | No test makes `put` throw; since DT-2 `withFailClosed` returns the D016 block, but "stored nothing" may be false if `put` threw after `Map.set` (D024 named limit) | DEGRADE |
| T4-F3 (task 4 test-engineer) | tool-result-images | Mutation check notRun on tasks 4, DT-1..DT-3: StrykerJS is not configured | DEGRADE |
