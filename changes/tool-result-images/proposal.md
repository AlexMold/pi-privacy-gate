# Withhold images in tool results (tool-result-images)

Revision 5 (2026-12-08), after spec-critic pass4 (BLOCK). Revisions 2-4 followed pass1-pass3 and answers D006-D010.
Status: APPROVED 2026-12-09 (user YES); decisions D011-D014 logged.

## Goal
When the gate is active, a tool result that carries an image never reaches the cloud
provider: it is withheld to the local side-store with a placeholder and a notice, and
`privacy_analyze` can answer over it with a local model that accepts images.

## Context
- SPEC assurance card: "image content in tool results is not scanned in v1".
- `extensions/index.ts` `tool_result` hook reads only `text` blocks. Pi's `ImageContent` is
  `{ type: "image", data: <base64>, mimeType }` (pi-ai types).
  - Image-only result → `textBlocks.length === 0` → `return undefined` → image goes to the cloud.
  - Detector not installed → `initGate()` null → `return undefined` → image goes to the cloud.
  - Mixed result with PII text → content replaced by text-only → image dropped, no notice.
  - Mixed result with clean text → `pass` → image goes to the cloud.
- No `ui.notify` exists for images.
- `privacy_analyze` sends `entry.content` (string) to the local model through
  `ctx.modelRegistry.streamSimple`; `LocalCompleteFn` takes `userPrompt: string`.
- pi-ai `Model.input: ("text" | "image")[]` states whether a model accepts images (D008).
- No test drives the `tool_result` handler today; the logic lives inline in the extension.
- Must not break: text-only withhold / redact / pass / detector_down outputs (A-1, A-2, D-1),
  allowlist bypass (A-3), D-3 re-scan of analyze answers, injected-context exemption (D-4).
- Capability `tool-result-gate` is new: `specs/` does not exist; legacy `SPEC.md` is the
  baseline (claim register edits land there).

## Approach
- Extract the hook body into a pure `handleToolResult(event, deps)` in `src/toolResult.ts`
  (deps: allowed, gate-or-null, notify, put). The extension delegates. Testable without Pi.
- The extension loads `privacy-router.json` itself before computing `allowed` (today only
  `initGate()` loads it, so with no detector `isAllowed` sees no config and returns false).
- Image check runs first, after the allowlist (D006) and before the detector (D007): any
  `image` block → withhold the whole result. The text part is NOT scanned in that case:
  the whole result is withheld anyway, so a scan would only add the D-1 retry delay and a
  detector dependency. Reason shown to the user: `image`.
- `image` is a withhold reason like `detector_down`, not a PII label: L-1 stays 9 labels.
- Store: `WithheldEntry` keeps `content: string` (the joined text, the text view used by
  analyze and `diffMask`) and gains `images?: ImageContent[]`. No caller changes type.
- Vision: `supportsImages(model) = model?.input?.includes("image") === true` (D008).
  `imageNotice(cfg, find)` (pure) decides the command warning. `analyzeWithheld` gains an
  optional `resolveImageSupport()` → "yes" | "no" | "not_found", called after the key check
  and only for entries with images, so text-only analyze keeps its exact behaviour.
- Analyze: `LocalCompleteFn` gains an optional `images` argument; the extension appends them
  as image blocks to the user message. Entries with images and a non-image model → explicit
  error, `complete` never called.
- Rejected: Ollama `/api/show` probe (provider-specific, needs URL + parser, D008); OCR (no
  engine, no measurement, D001); scanning the text of image results for categories (delay
  and detector dependency for no change in the outcome); bypassing images through the gate
  cache (`decide` stays text-only, so no cache-key change is needed).

## Data design
- Store: in-memory, session-scoped `Map` (unchanged).
- Key: sha256 over `content` + for each image `mimeType` + `data`, first 16 hex chars.
  Text-only entries keep exactly the current key (`sha256(content)`), so existing keys and
  tests are unchanged.
- Bound (PROPOSED, user decision at approval): total base64 `data` length of stored images
  ≤ 67,108,864 characters (64 Mi) per session. A put evicts the oldest image-holding entries,
  never itself, until the total fits; a single entry above the bound is kept alone.
  A put to an existing key replaces the entry and counts its images once.
  An evicted key behaves like an unknown key: analyze returns the existing
  "no withheld content with key" error. Text-only entries are never evicted.
- API: `put` / `get` / `list` keep their signatures; new exports `setImageBound(chars)` and
  `clearStore()` (test isolation; the store is one module-level `Map`).
- Age: "oldest" = first in Map insertion order (`ts` is not used: millisecond ties). A
  replace deletes and re-inserts, so a replaced entry is the newest.
- Text view: `content` = text blocks joined by `\n`, as today.
- No migration: the store does not persist.

## Decisions
Logged already (user answers): D001-D009.
Proposed in this revision, logged on approval:
- P-A image results are withheld without scanning their text; reason `image` (Approach)
- P-B image bound 64 Mi base64 characters per session, oldest image entries evicted, oversized single entry kept (Data design)
- P-C exact user-facing strings as written in the delta (notice, placeholder, warning, error)
- P-D new claim IDs: A-4 (image block triggers withhold, after A-3, independent of the
  detector) and D-6 (non-image local model: warning; analyze refuses image entries)

## Notes
- Friction: browser / desktop screenshot tools are withheld every time; `/privacy-allow`
  is the escape hatch (D006).
- `privacy_analyze` still needs the detector for the D-3 re-scan; D007 covers only withhold.
- D009 limit: numbers read from an image are caught only by the detector, not by the
  layer-1 diff.
- Pi may list a vision-capable Ollama model with `input: ["text"]`; then analyze refuses
  (fail-closed). The fix is the model entry in Pi's models config, not this package.
- Evidence: unit level only. A real-session egress proof with an image (E-4 method) is not
  part of this change.
- Out of scope: images in user messages (known-debt row), OCR, tool-call arguments, Windows.

## Annotations

(revision 2: pass1 findings below; status of each is in the "revision 2 response" list)

### revision 2 response
- A1 → fixed: every task has risk, size, Acceptance · Verify · Depends · Files
- A3 → fixed: handler extraction (task 3) creates the test harness; warning test (task 5); no reference to a non-existent serialization test
- A4 → fixed: task 5 of r1 removed (images never enter `decide`); strings fixed in the delta (P-C)
- A5 → fixed: D006 (allowlist first), D009 (D-3 limit named), D003b → D005
- A6 → fixed: README traces to the new "user is told" requirement; task 9 removed; duplicate known-debt sub-task removed
- H1 → fixed: key derivation (Data design), detector absent/down (D007, scenario), placeholder (delta), status scenario, mixed result = one notice
- H2 → fixed: vision = pi-ai Model.input (D008), no URL, no probe
- H3 → fixed: scenario THEN rewritten as observable output
- H4 → fixed: Data design section; bound is P-B, pending user decision
- H5 → fixed: `content` stays string (text view), `images` added; `LocalCompleteFn` signature task; `supportsImages` passed into analyze
- T-shape → fixed: titles split
- O1, O2 → DEGRADE rows in docs/known-debt.md; O2 closed by D008 (row removed)
- self-check A2 (tasks 4/5 cache order) → moot: cache task removed
- self-check A7 (probe parser) → moot: no parser (D008)

Phase 4 was skipped on the first pass (2026-12-08): the proposal was shown for approval
without self-check, critic or plannotator. Recovered below.

Self-check (A1-A7, by the authoring context — findings, not decisions):
- A1 task 8: "README: image behaviour ..." has no checkable done-state; needs named sections or a grep
- A2 task 4 → task 5: the hook tests (task 4) run through `decide()`, whose cache bug is fixed only in task 5; an image-only hook test can pass or fail by cache order. Swap 4/5 or fold the cache key into task 3
- A3 task 2: the store key change (sha256 over `content` string) has no test for "two results with the same text and different images get different keys"
- A4 scenarios "notice names image count and MIME type" and the image placeholder: exact text unfixed (P3); `placeholderText(key, chars, ...)` reports chars, meaningless for images
- A5 no conflict found with D001-D005, ADR-0001, or SPEC D-4 (scan scope = user messages + tool results)
- A6 task 5 (gate cache) and task 2 (store) have no requirement in the delta; they are implementation of A-4, acceptable only if the delta names "distinct images yield distinct withhold entries"
- A7 task 6 adds a parser (Ollama `/api/show` capabilities) with neither a named limit class nor a differential test against a real Ollama; spec-hole until the user names the limit or the test plan adds a recorded real response
- spec-hole (Data design): storage change with no Data design section. `src/store.ts` is in-memory, session-scoped, key = sha256(content string)[0:16]; with blocks the key must cover image data, and memory grows by base64 image size per withhold

specCritic: ran (fresh `claude -p`, exit 0) → `changes/tool-result-images/reviews/spec-critic-spec.md`, verdict BLOCK
pass1: 13 findings (11 required FAIL, 2 optional DEGRADE), requirements
- spec-critic: A1 tasks lack the Acceptance · Verify · Depends · Files line, risk and size; task 9 is not an action
- spec-critic: A3 no test for the D-6 warning in /privacy on and /privacy-status; the "context-serialization test" does not exist; no tool_result handler harness exists and no task builds one
- spec-critic: A4 task 5 has two exclusive outcomes (digest vs bypass); P3 defers wording to the implementer, wording is a user decision
- spec-critic: A5 A-4 "unconditional" vs A-3 allowlist bypass (index.ts:272) and the /privacy-allow advice in Risks; "D003b" should be D005; D-3 layer-1 diffMask needs a text source, so numbers from an image-only entry are not masked
- spec-critic: A6 tasks 8, 9 trace to no delta requirement; the known-debt sub-task is a duplicate
- spec-critic: H1 missing requirements: store key for block lists (image-only collide on sha256 of ""), detector not installed (initGate null → image leaks), detector down with an image, placeholder text for images, /privacy-status scenario, notice count and categories for mixed results
- spec-critic: H2 "accepts images" is defined only for Ollama; probe needs a base URL while "Config: no new keys"
- spec-critic: H3 "clean text plus an image" THEN is not observable
- spec-critic: H4 no Data design: unbounded in-memory Map grows by multi-MB screenshots; key, bound, eviction unspecified
- spec-critic: H5 contracts: text view of a block list (analyze.ts:61, diffMask); {text, images} vs {text, images, hasImage}; images bypass decide vs task 5 RED test; LocalCompleteFn takes string only; how analyze gets the probe result
- spec-critic: T-shape tasks 6 and 8 titles carry "and", split them
- spec-critic: O1 (DEGRADE) living spec at archive would hold only image requirements while A-1..A-3 stay in SPEC.md
- spec-critic: O2 (DEGRADE) pi-ai Model.input (ModelInputModality[]) can show image support for any provider; not named as an alternative to the Ollama probe
plannotator unavailable: no tool, no CLI

specCritic pass2: launched on revision 2 via scripts/review.sh (the script takes no check-ID list: the recheck scope reaches the critic only through "revision 2 response" above; rule 2b(c) is met only partially). pass1 report kept as reviews/spec-critic-spec-pass1.md

pass2: 9 findings (7 required: F1-F7; 2 optional: F8, F9), requirements (F1, F2, F3, F5) → report kept as reviews/spec-critic-spec-pass2.md
### revision 3 response
- F1 → fixed: bound unit (base64 chars), self never evicted, oversized single entry, replace counts once; scenarios added
- F2 → fixed: pure `imageNotice(cfg, find)`; placement in both commands; no notice on config error, D-2 and not-installed paths; registry not-found has its own warning
- F3 → fixed: diffMask runs on `content` for mixed entries; "mixed entry" scenario + task 6 acceptance
- F4 → fixed (mechanical): grep `imageNotice(` = 2, call sites only
- F5 → fixed: wiring order/count is a manual checkpoint step recorded in reviews/manual-checkpoint.md; `imageNotice` unit-tested
- F6 → fixed (mechanical): tasks 2, 3, 5 add their test files to `GATE_TEST_FILES`
- F7 → fixed (mechanical): README grep literal given; task 1 title has no "and"
- F8, F9 → DEGRADE rows in docs/known-debt.md (not fixed in the loop); F9 not-found half became moot through the F2 rewrite
- reviewer model: sonnet, passed explicitly (D010)

pass3: 7 findings (5 required: F1-F5; 2 optional: F6, F7), requirements (F1-F4) → report kept as reviews/spec-critic-spec-pass3.md
### revision 4 response
- F1 → fixed: config loads before the allowlist, independent of the detector; scenario "allowlisted while the detector is not installed"
- F2 → fixed: `resolveImageSupport` contract with "yes" | "no" | "not_found"; key check first; resolver only for image entries; not-found and unknown-key scenarios reachable in analyze.test.ts
- F3 → fixed: oldest = smallest `ts`; replace makes the entry newest; THEN line added
- F4 → fixed: `setImageBound(chars)` and `clearStore()` named in Data design and task 2
- F5 → fixed (mechanical): `<mimes>` = one entry per block, duplicates kept, joined by ", "; scenario "two images"
- F6, F7 → DEGRADE rows in docs/known-debt.md (not fixed in the loop)

pass4: 3 findings (3 required: F1-F3; 0 optional), requirements (F1, F2) → report kept as reviews/spec-critic-spec-pass4.md
### revision 5 response
- F1 → fixed: pure `buildAnalyzeMessage(userPrompt, images)` with a unit scenario and a call-site grep; manual checkpoint step with an image-capable local model (notRun is recorded, never assumed)
- F2 → fixed: oldest = first in Map insertion order; `ts` not used for eviction
- F3 → fixed (mechanical): `<C>` and `content` = text blocks joined by `\n`

pass5: 2 findings (2 required: F1, F2; 0 optional), mechanical → report kept as reviews/spec-critic-spec-pass5.md; all pass4 findings closed
- F1 → fixed: Testing Strategy says Map insertion order; lists the buildAnalyzeMessage cases
- F2 → fixed: empty or undefined `images` → `userPrompt`; scenario covers both
recheck: mechanical, no pass
