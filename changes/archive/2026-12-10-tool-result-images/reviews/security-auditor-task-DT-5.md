**Report**

reviewed: git diff HEAD@941a8cd (worktree) — src/toolResult.ts, test/toolResult.test.ts, SPEC.md, docs/known-debt.md | reviewedBy: security-auditor (fresh context) | decisionLog: D007, D016, D017, D022, D023, D024, D025, D026, D027 | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `reviews/gates-task-DT-5.log` carries `gates@941a8cd+worktree`. HEAD is 941a8cd. The test file sha1 is 24a461c69e0f, which matches the log. I did not re-run the suite. The log shows 78 pass and 0 fail for `toolResult.test.ts`, 159 pass and 0 fail for `npm test`, and `lint:claims` OK. The final `grep -c "Managed detector not installed"` exits 1 with count 0, which is the expected result.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | diff | no secrets, keys or tokens in the diff | required, always block | evaluated | PASS |
| S2 | `handleToolResult` | user input reaches no SQL, shell or URL | required | evaluated | PASS |
| S3 | `handleToolResult`, `privacy_analyze` | permission checks hold and no client IDs are trusted | required | evaluated | PASS |
| S4 | `detectorDown`, notice, placeholder | no PII or credentials in logs, no data sent to third parties | required | evaluated | PASS |
| S5 | `package.json` | new dependencies are pinned and CVE-checked | required | notApplicable | The diff adds no dependency. |
| S6 | store, notice, placeholder | file and network surfaces are validated | required | evaluated | PASS |

Checks behind the S3, S4 and S6 rows:
- A null gate now fails closed for text. The text goes to the local store, and the cloud receives only the key and the length.
- The allowlist (step 4) still runs before the gate. An allowlisted call with a null gate returns `undefined`. A test pins this.
- The notice reason is the fixed string `gate unavailable`. It carries no tool content.
- `privacy_analyze` with a null gate returns "detector not installed". It does not leak a stored `detector_down` entry.
- `configFailed` is required, which removes the fail-open-by-omission path.

Findings (all optional, so DEGRADE):

**S4-F1 (optional).** The `context` hook still passes user messages unscanned when `initGate()` is null. See `extensions/index.ts:302`, `if (!g) return undefined`.
- Before /privacy-setup, tool results are withheld but user messages go to the cloud unscanned. D-1 is only half closed.
- The known-debt row "context hook, null gate" already records this as `open`. No new row is needed.

**S6-F2 (optional).** Text entries in the store have no size bound. `src/store.ts` bounds only image characters.
- With a null gate, every text tool result is now stored, because `detectorDown` calls `deps.put`. Memory grows for the whole session before /privacy-setup.
- Before this change, only withheld text was stored. A null gate was the common case before setup, so the exposure is wider now.
- This finding is not in `docs/known-debt.md`. Recommend adding a row.

**S4-F3 (optional).** The `detector_down` placeholder tells the model to use `privacy_analyze`. With a null gate, that tool always fails with "detector not installed".
- The model may retry in a loop, and the user gets no clear reason.
- The known-debt row "spec-critic pass14 F2" covers this. No new row is needed.

**S4-F4 (optional).** The `detectorDown` reason `gate unavailable` merges "not installed" with "gate failed to start".
- The user cannot tell the two causes apart from the notice.
- The stderr line from `initGate` helps only for a start failure. The known-debt row "spec-critic pass14 F3" partly covers this.

Verdict: **DEGRADE**

Recommend one more pass. A test-engineer or adversarial reviewer should check T2 and T4 on the DT-5 test part 8. That pass should include the `context`-hook asymmetry and the unbounded text store.
