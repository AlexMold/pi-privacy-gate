reviewed: 1a8f678..2caecf4 (HEAD 2caecf4) | reviewedBy: code-reviewer (fresh context) | decisionLog: D001-D014, D016, D017, D019, D021-D030 (all active rows) | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `reviews/gates-ship.log` carries `gates@2caecf4`. This matches the reviewed HEAD, so I did not re-run the suite. The log shows `npm test` 180 pass and 0 fail, and `lint:claims` OK. It records typecheck, lint, build and mutation as notRun because the repo has no scripts for them. The working tree was clean at the start. One untracked file, `reviews/web-performance-auditor-ship.md`, is another ship reviewer's output and is outside this diff.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| C1 | whole-change diff | touches only spec tasks and Discovered Tasks (the 19 non-review files all map to tasks 1-7 and DT-1..DT-5, plus the `.gitignore` scratch rule) | required | evaluated | PASS |
| C2 | A-4, D-6, D-7, D-1 code evidence | every acceptance criterion has evidence in code (see F2 for the two manual scenarios) | required | evaluated | PASS |
| C3 | trust boundaries | no type escapes at trust boundaries (`(raw as unknown[])` and `e as Error` follow shape validation or a try/catch) | required | evaluated | PASS |
| C4 | failure paths | handled by `withFailClosed`, D016 and D017 rows, `notifySafely` and `logSafely` | required | evaluated | PASS |
| C5 | committed junk | no TODO, FIXME or debug code | required | evaluated | PASS |
| C6 | duplicates and function size | `logSafely` appears twice (`extensions/index.ts:37`, `src/toolResult.ts:47`), each under 10 lines | optional | evaluated | PASS |
| C7 | naming | names match behavior | optional | evaluated | PASS |
| C8 | decision log | no contradiction of any active row; D028 and D029 match the code | required | evaluated | PASS |
| C9 | observability | notice or stderr line on each new failure path, with F3 below | optional | evaluated | DEGRADE (F3) |
| C13 | stubs | no stub passed off as implementation; the `resolveImageSupport` default of "no" is fail-closed by D029 | required | evaluated | PASS |
| C10 | import cycles | no dependency-cruiser config in the gate log | required if configured | notApplicable | adoption offer stands |
| C11 | reach-through | no ast-grep rules in the gate log | required if configured | notApplicable | adoption offer stands |
| C12 | semantic coupling | one shared mutable store (module-level `entries` and `imageBound`), reached only through `put`, `get`, `list`, `setImageBound` and `clearStore` | optional | evaluated | DEGRADE (F1) |

## Findings

**F1 (C12, optional).** `keyOf` in `src/store.ts` hashes `content`, then each image `mimeType` and `data`, with no delimiter.
- Two different results can hash to the same key when their bytes concatenate to the same string. For example, a text-only result whose text equals `"A" + mimeType + data` collides with a text-plus-image result.
- The newer `put` replaces the older entry, so the older withheld content is lost.
- The tool controls the strings, but nothing leaks and no content reaches the cloud.
- Fix: hash a length prefix or separator between fields. Text-only keys must stay unchanged.

**F2 (C2, optional).** Two spec scenarios have no run evidence: "real image-capable model" and "wiring order (manual)".
- The user accepted this in D030. `docs/known-debt.md` lines 57-58 record both as open.
- Unit and hook-harness tests cover the logic. A live Pi session has not shown the notice order or a real image round trip.

**F3 (C9, optional).** The D017 config, non-array and malformed-element paths emit a UI notice but no stderr line.
- Only the catch path in `withFailClosed` writes to stderr.
- A headless run with `ui.notify` suppressed leaves no trace of these blocks.
- Fix: add one `logSafely` call to each of the three paths.

## Notes
- No living `specs/<capability>/spec.md` exists. `SPEC.md` holds the claim register and was updated for A-4, D-1, D-3, D-6 and D-7. Phase 7 creates `specs/tool-result-gate/` from the delta.
- I found no required-check failure. I checked for correctness bugs in the allowlist, validation, image, detector_down and decision ordering of `handleToolResult`, and found none.
- Recommended next pass: run the test-engineer, security-auditor and web-performance-auditor personas of the Phase 7 fan-out. This report covers only the code-reviewer table.

**verdict: DEGRADE** (F1, F2 and F3 are optional; write them to `docs/known-debt.md`)
