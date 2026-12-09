**Review report: security-auditor, ship scope, `tool-result-images`**

reviewed: 1a8f678..2caecf4 (whole change) | reviewedBy: security-auditor (fresh context) | decisionLog: D001, D002, D004, D006, D007, D009, D010, D013, D014, D017, D018, D025, D027, D029, D030 | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `reviews/gates-ship.log` carries `gates@2caecf4`, which matches HEAD. The working tree is clean, so I did not re-run the suite. The log shows 180 tests, 180 pass, 0 fail. I read the code, not the test bodies, for the security checks below.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | Source, test and script diff | No secrets, keys or tokens. A grep for key patterns found nothing. | required, always block | evaluated | PASS |
| S2 | `src/toolResult.ts`, `src/analyze.ts`, `extensions/index.ts` | Input never reaches SQL, shell or URL. The diff adds none of these sinks. | required | evaluated | PASS |
| S3 | `tool_result` hook, allowlist, `privacy_analyze` | The allowlist is checked before the image path (D006). A config failure never matches an allowlist entry. Images go to the local model only after the `supportsImages` check. | required | evaluated | PASS |
| S3a | Fail-closed paths (D016, D017, D025, D027) | An exception, a non-array content, a malformed element, a null gate or a config failure all return a fixed block. `put` runs only after validation. Notices cannot throw. | required | evaluated | PASS |
| S4 | Logs, notices, placeholder text | Logs and notices carry only error messages and fixed text. The cloud sees only the allowlisted `<mimes>` (D019), the image count and the text length. | required | evaluated | PASS |
| S4a | Image bytes and raw `mimeType` | The raw `mimeType` and the image data stay in the side-store and reach only the local model. No path copies them outside. | required | evaluated | PASS |
| S5 | `package.json`, `package-lock.json` | No dependency change in the diff. The `pi-ai` import is type-only. | required | evaluated | PASS |
| S6 | Image and text blocks from tools (a tool-controlled surface) | Shape validation covers blocks, `mimeType` allowlist, non-empty `data` and the `put` order. The side-store bound has a gap (see S6-F1). | required | evaluated | PASS with optional finding |

**S6-F1 (optional, DEGRADE).** `put` in `src/store.ts` never evicts the entry it just stored. One image result larger than `DEFAULT_IMAGE_BOUND` (67,108,864 base64 characters) therefore stays in memory in full. Text-only entries have no bound at all. A hostile or faulty tool can use this to exhaust session memory. It is not a privacy leak. A fix would cap the size of a single entry, or withhold with a fixed block and no store when the entry exceeds the bound. The change needs a spec amendment first, because D012 names a total bound only.

**Open items already in `docs/known-debt.md` (not new, no verdict change):**
- Images in user messages are not withheld (D002 scope).
- The store key has no separator, so an image entry can collide with a text entry (spec-critic O3).
- The `<mimes>` list has no cap on entry count (pass8).
- `/privacy-allow file:` matches only `input.path` (O5).
- Task 6 and the checkpoint after tasks 5-7 ran without the two manual Pi runs (D030, recorded `notRun`).

**Residual risk, named in the spec (D009):** the D-3 verbatim diff does not apply to analyze answers over image entries. Only the detector re-scan covers those answers.

**Verdict: DEGRADE.** No required check failed or came back `notRun`. One new optional finding, S6-F1, goes to `docs/known-debt.md`. I recommend no further reviewer pass unless the user wants S6-F1 fixed.
