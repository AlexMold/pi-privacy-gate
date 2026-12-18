# Build stop report — checkpoint 2 (tasks 3, 4, 5)

Stop reason: **last task done** (task 5). No Discovered Task, no secret in diff, no irreversible
operation, no work outside the change, no TEST_DEFECT. Nothing needed from the user.

Implementer: one fresh build agent (PI_AGENT_ID 36df6424-8618-434d-beb3-05e10a62f843), no subagents.
Baseline at aa538bf: npm test 201 tests / 192 pass / 0 fail / 9 skipped, lint:claims OK.

## Task 3 — display-only restore (risk high, TDD)

- RED first: 5 harness tests appended to `test/toolResult.test.ts` (part 10); the fake pi now
  records `registerMarkdownTransformer`. Committed `97bf5db`; verify run at that commit:
  101 tests / 96 pass / 5 fail, all five failing on "extension registers a markdown transformer"
  (actual: undefined) = transformer absent. `grep -c registerMarkdownTransformer extensions/index.ts` = 0.
  Recorded `red@97bf5db` in the gate log.
- GREEN: one `pi.registerMarkdownTransformer` in `extensions/index.ts` (commit `c703cee`),
  assistant-only; picks the map via `currentSessionId` (set on every session_start), returns
  markdown unchanged when there is no map; calls `Pseudonymizer.restore(markdown, context.timestamp)`
  (ISO string; undefined = live). Tests NOT edited between RED and GREEN
  (sha1 8a6ff7dcad1e before and after; pseudonym.test.ts untouched, sha1 bdfe5e0a182d).
- Acceptance: R3.S1 (restore + stored/cloud text keeps tokens + no message_end hook asserted),
  R3.S2 (user / assistant-thinking pass-through), R3.S5 (empty map after fresh session_start;
  and no map at all in a fresh module without session_start), R3.S6 (resume repopulates
  <PERSON_1> with Анна; pre-epoch ISO timestamp stays literal, post-epoch ISO and live restore)
  — all pass. `grep -c registerMarkdownTransformer extensions/index.ts` = 1. No message_end
  rewrite registered. 101/101 in the two verify files.

## Task 4 — README section (normal)

- Commit `7b47496`. New section "Stable pseudonyms, local originals": redacted spans reach the
  model as stable pseudonyms (`<PERSON_1>`, `<EMAIL_1>`, ...); assistant answer shows originals
  locally only; session history and cloud requests keep tokens; mapping memory-only per session,
  lost on restart, old tokens stay literal after resume; privacy_analyze keeps `[REDACTED_*]`.
- Two one-line consistency fixes in the same file (named, not silent): the Configure paragraph
  "blackened in place" → "replaced with a stable pseudonym token" (with anchor link), and the
  loyal-mode bullet `[REDACTED_SECRET]` → `<SECRET_1>` — both described the redact format that
  D033 changed; leaving them would contradict the new section. No other README text touched
  (intro tagline and table metaphors left as-is).
- Acceptance: R4.S1 covered; `grep -c PERSON_1 README.md` = 1 ≥ 1.

## Task 5 — SPEC.md A-2 / D-3 (normal)

- Commit `1789605`. Diff = exactly 2 rows (2 insertions / 2 deletions):
  - A-2: redact path (tool results + user messages) replaces spans with stable per-session
    pseudonym tokens (`<LABEL_n>`); memory-only mapping, assistant-display-only restore (D033-D038).
    The "withheld-then-allowed or residual content" parenthetical moved out of A-2.
  - D-3: pins directly that the privacy_analyze re-scan replaces spans (including any span in
    withheld-then-allowed or residual content) with `[REDACTED_category]`, not the A-2 pseudonym
    tokens; rest of D-3 (layer-1 diff, paraphrase limit, image limit) unchanged.
- No other claim, no assurance number, no design-tree row touched. specs/ and docs/decision-log.md
  NOT edited (no new decision row needed — D033-D038 already cover all of checkpoint 2).
- Acceptance: R5.S1-S10 regression witnesses green in npm test (A-4 image-only / PII+image /
  clean+image / detector absent-down / two images / mixed mimes / allowlist paths, hook
  withhold / pass / detector_down / allowlisted). `grep -c pseudonym SPEC.md` = 2 ≥ 1.

## Gates (full suite after each task; honest EXIT codes, pipefail)

Log: `changes/reversible-pseudonyms/reviews/gates-checkpoint-2.log` (committed `c25252c` via
`git add -f`; `*.log` is gitignored). Sections: `red@97bf5db` (EXIT=1, expected),
`gates@c703cee`, `gates@7b47496`, `gates@1789605` — each with the task Verify + npm test
(206 tests / 197 pass / 0 fail / 9 skipped) + npm run lint:claims (19 claims, OK) +
anti-slop (report-only, no findings), all EXIT=0. Raw outputs in gitignored
`reviews/scratch-c2/`.

## Constraints honored

- No map persistence; no message_end rewrite; no originals into stored or cloud-bound messages
  (transformer is a pure string function; R3.S1 asserts context-bound paths keep tokens).
- privacy_analyze format unchanged (analyze tests green); PrivacyGate unchanged; withhold /
  allowlist / image / detector / config untouched; no restore in tool output / thinking / user
  messages / tool-call args; no escaping of literal `<LABEL_n>`; epoch guard untouched
  (Date.parse(ISO) < epoch; undefined = live).
- No `[x]` marks, no subagents, no edits to specs/, docs/decision-log.md, proposal.md, tasks.md.
- Commits with explicit paths only (test/toolResult.test.ts, extensions/index.ts, README.md,
  SPEC.md, gate log via -f, this report). Never git add -A / commit -am.

## Left for the Coordinator

- `changes/reversible-pseudonyms/tasks.md` tasks 3-5 and the checkpoint box: unchecked (yours).
- Living `specs/tool-result-gate/spec.md` "text-only result unchanged" still pins the old redact
  wording; the change's MODIFIED delta (R5.S10) carves it out — merge is yours at checkpoint pass.
- Untracked `reviews/route-checkpoint-2.json` (your artifact) left untouched.
- Checkpoint acceptance for your reviewer: assistant answer renders originals, pre-epoch history
  shows tokens, session history shows tokens — harness-witnessed (R3.S1/S6); a live TUI run was
  not performed (no manual-run requirement in tasks 3-5).

children closed: n/a (no subagents spawned)