**Security audit: task 3, `changes/tool-result-images`**

reviewed: HEAD@3e6959e+worktree (index.ts, lint-claims.ts, src/toolResult.ts, test/toolResult.test.ts) | reviewedBy: security-auditor (fresh context) | decisionLog: D001, D005, D006, D007, D009, D011, D013, D014 (active rows read; D003, D004, D008, D012 concern tasks 4–6) | recheckCondition: diff changed / gates re-run / spec amended

Gate log `gates-task-3.log` carries `gates@3e6959e+worktree`. That matches the reviewed diff, so I did not re-run the suite. The log shows 16/16 in `toolResult.test.ts`, 97/97 in `npm test` and `lint:claims` OK.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | diff | no secrets, keys or tokens | required, always block | evaluated | PASS |
| S2 | diff | user input never reaches SQL, shell or URL unvalidated | required | evaluated | PASS |
| S3 | `handleToolResult` / hook | allowlist (A-3) and gate checks keep the same trust path. The `allowed` flag still comes only from config plus session id or file path. The tool-result gate is a pure function of deps. | required | evaluated | PASS |
| S4 | notifications and logs | no new PII in logs and no new third-party egress. The `notify` strings are byte-identical to the old code. The detector-down notice still includes the error message, as before. | required | evaluated | PASS |
| S5 | dependencies | no new dependency. The `pi-ai` types were already imported. | required | notApplicable | N/A |
| S6 | file and network surfaces | no new upload or path surface. The `file:${path}` allowlist compare is unchanged. | required | notApplicable | N/A |

**Task-3 security claim: fail-closed behaviour is unchanged.**
- **Detector down:** the `detector_down` path still stores the full text, notifies a warning and returns the placeholder.
- **Gate null:** a null gate still returns `undefined` for text. This matches the pre-change code. D007 and task 4 will add the image path.
- **Allowlist order:** the old code ran `initGate()` first and `isAllowed` second. The new code computes `allowed` first and skips the gate when `allowed` is true. For an allowlisted call, the result is `undefined` in both versions. A non-allowlisted call reaches the same gate decision.
- **Config load order:** `ensureConfig()` runs before `isAllowed`, as the task requires. A load failure is swallowed in the hook and leaves `config` null, so `isAllowed` returns `false`. That is the safe direction.

**Findings (all optional → DEGRADE)**

- **C-note 1 — hook tests do not exercise `extensions/index.ts`.** The "hook:" tests in `test/toolResult.test.ts` (lines 90–145) re-implement the old hook inline. They are a regression witness against the old code. No test covers the new wiring in `index.ts` (allowlist, `ensureConfig`, deps). Allowlist-before-gate order in the extension is therefore unverified by tests. Evidence is in the code only. Task 4 should add a wiring check, or the manual checkpoint should cover it.
- **C-note 2 — `scripts/lint-claims.ts` formatting.** `"store.test.ts","secretRules.test.ts"` has no space after the comma. This is cosmetic.
- **Pre-existing, not caused by this diff:** an invalid `privacy-router.json` makes `initGate()` return null. Text tool results then pass ungated, and the console error repeats on each call. Task 4 and D007 address the image part. The text part needs a decision outside this task. No row has been added to `docs/known-debt.md`, because this review is read-only.

**verdict: DEGRADE** — no required check failed; the two optional notes above remain open.

**Recommended next pass:** after task 4, run a fresh review focused on the image-withhold ordering. The order is: allowlist, then image check, then gate. Also check that the gate-null path withholds images (D007).
