reviewed: git diff a61131f -- README.md (sha1 f5d7d4567c2e) @ a61131f+worktree | reviewedBy: adversarial (fresh context) | decisionLog: D006, D007, D008, D016, D017, D024, D025, D027 (active rows checked; D018 superseded by D025) | recheckCondition: README diff changed / gates re-run / spec amended

Gate log: `reviews/gates-task-7.log` has header `gates@a61131f+worktree`. Its recorded sha1 `f5d7d4567c2e` equals the sha1 of the reviewed diff. The 4 acceptance greps and the log's exit codes show no failure. I did not re-run the suite.

| ID | Subject | State | Result |
|---|---|---|---|
| C1 | Diff stays in task 7 scope (the rewritten "Images in tool results" bullet is needed, because the old text contradicts the new section) | evaluated | PASS |
| C2 | Each README claim has evidence in code | evaluated | **FAIL** (F1) |
| C3 | No type escapes | notApplicable | text-only diff |
| C4 | Failure paths | notApplicable | text-only diff |
| C5 | No committed junk | evaluated | PASS |
| C6 | No duplicate blocks over 30 lines | evaluated | PASS |
| C7 | Naming | notApplicable | text-only diff |
| C8 | No contradiction of an active decision-log row | evaluated | PASS (D025 and D027 are stated as the log states them) |
| C9 | Observability | notApplicable | no new failure path |
| C13 | No stub passed off as the task | notApplicable | text-only diff |
| C10 | Import cycles | notApplicable | no structural config |
| C11 | Reach-through into another module | notApplicable | no structural config |
| C12 | Semantic coupling | notApplicable | text-only diff |
| S1 | No secrets in the diff | evaluated | PASS |
| S2 | Input reaches no SQL, shell or URL | notApplicable | text-only diff |
| S3 | Permission checks | notApplicable | text-only diff |
| S4 | No PII in logs; no data sent to third parties | evaluated | PASS (placeholders only) |
| S5 | New dependencies | notApplicable | none added |
| S6 | File and network surfaces | notApplicable | none added |
| T1 | Gate log green and `gates@` matches the diff | evaluated | PASS (see header) |
| T2 | New behavior covered by a test | notApplicable | text-only task; the greps are the verify step |
| T3 | Assertions check the criterion | notApplicable | text-only task |
| T4 | Edge cases tested | notApplicable | text-only task |
| T5 | No existing test tweaked | evaluated | PASS (diff touches README.md only) |
| T6 | Fixtures independent of order, network and clock | notApplicable | no tests in diff |
| T7 | Load budget | notApplicable | no budget in spec |
| T8 | `red@` evidence | notApplicable | risk: normal |
| W1 | UI change | evaluated | notApplicable (backend and docs only) |
| W2 | Measurand named | notApplicable | per W1 |
| W3 | Number with tool, conditions and baseline | notApplicable | per W1 |
| W4 | No unbounded critical-path dependency | notApplicable | per W1 |
| W5 | No forced reflow | notApplicable | per W1 |
| W6 | No a11y regression | notApplicable | per W1 |

Claim-by-claim check of the new README text (all rows evaluated):
- PASS: images and adjacent text are withheld whole, with one placeholder and one notice (`src/toolResult.ts:132`).
- PASS: allowlisted results pass. `/privacy-allow session:<id>` and `file:<path>` match `isAllowed` (`extensions/index.ts:94`). The `file:` entry matches only `input.path`, which fits "for one file".
- PASS: the warning text matches `src/vision.ts:45`, and `/privacy on` (`extensions/index.ts:154`) and `/privacy-status` emit it.
- PASS: `privacy_analyze` refuses image results with a text-only model and sends nothing (`src/analyze.ts:84`).
- PASS: user-message images pass as is, because the `context` hook skips non-string content (`extensions/index.ts:316`).
- PASS: before `/privacy-setup`, or when the detector fails to start, text results take the `detector_down` path (`src/toolResult.ts:153-156`, D027).
- Not checkable in the repo: the `models.json` `input` instruction. It matches README line 78 and `supportsImages` (`src/vision.ts:23`).

## Findings

**F1 — check C2, required, FAILED.** The README says: "While the gate is on, an unloadable `privacy-router.json` blocks every tool result until you fix the file."
- `ensureConfig()` caches the config (`extensions/index.ts:31-33`: `if (!config) config = loadConfig()`).
- The hook sets `configFailed` only when the first load in the session fails.
- Scenario: the session loads a valid config, then the user breaks the file. The hook keeps the cached config, and tool results are not blocked.
- Only a first failed load, or a `/privacy-allow` write that resets the cache (`extensions/index.ts:255`), triggers the block.
- The sentence is wrong for a mid-session edit, and the README does not state that limit. The delta spec has the same unqualified wording, and the code matches neither.
- Fix: state the condition in the README ("when the file cannot be loaded; a file you break mid-session is read at the next session"), or make the hook reload the config. Do not change the README text without a spec amendment, because the delta spec requires this sentence.

**F2 — optional, DEGRADE.** The README says `/privacy-status` warns about a text-only local model.
- On the early returns, `/privacy-status` emits no image warning: a config error, or a managed detector that is not installed (`extensions/index.ts:226`).
- The delta spec states this limit. The README says nothing about it.
- A user on those paths sees the error or the "not installed" notice instead.

**F3 — optional, DEGRADE.** The README says the verbatim-diff backstop needs text to compare against.
- This is true for an image-only entry.
- For a mixed entry, the diff runs against the entry's text `content` (delta scenario "mixed entry"). The README text can read as "no backstop for any image entry".
- Add "image-only" to remove the doubt.

## Verdict
Recorded: F2 and F3 go to `docs/known-debt.md`. Do not fix them in the loop.

**BLOCK**. Check C2 failed on F1, and C2 is required.

Recommend: one `/fix` round for F1, then re-run only this reviewer on check C2. Also recommend a spec amendment or a code decision on the stale-config behavior, because the delta spec and the code disagree.
