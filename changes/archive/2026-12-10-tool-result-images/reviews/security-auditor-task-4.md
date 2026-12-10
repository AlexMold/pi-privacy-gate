reviewed: git diff 3e6959e -- src/toolResult.ts src/gate.ts extensions/index.ts test/toolResult.test.ts (uncommitted tree on 053156d) | reviewedBy: security-auditor (fresh context) | decisionLog: D006, D007, D011, D013, D016, D017, D019, D021, D022, D023, D024, D025 | recheckCondition: diff changed / gates re-run / spec amended

Gate log: `reviews/gates-task-4.log` has a second block headed `gates@053156d+worktree`. It was re-run for this recheck. I re-ran `node --test test/toolResult.test.ts` myself: 72 tests, 72 pass, exit 0. This matches the log. I did not re-run `npm test` (153 pass in the log).

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | diff | no secrets, keys or tokens | required, always block | evaluated | PASS |
| S2 | diff | tool-supplied input reaches no SQL, shell or URL | required | evaluated | PASS |
| S3 | `handleToolResult` | allowlist (A-3) is checked first; `configFailed` disables allowlist matches; event content cannot bypass it | required | evaluated | PASS |
| S4 | `src/gate.ts` `imageMimesText`, `src/toolResult.ts` | no tool-controlled text reaches the cloud placeholder or notice (F1) | required | evaluated | PASS |
| S5 | `package.json` | no new dependency | required | notApplicable | no dependency added; the `pi-ai` import is type-only and already present |
| S6 | `src/toolResult.ts` `elementShape`, `withFailClosed`, `src/store.ts` | tool-supplied image fields are validated before `put`; a throw stays fail-closed (F2) | required | evaluated | PASS |

**F1 is closed.**
- `imageMimesText` applies an exact-match allowlist of 10 values (D019). Any other value becomes `unknown`, and non-strings are covered.
- The placeholder and the notice use only `imageMimesText`, the numeric count, the hex key and the text length.
- The raw `mimeType` stays only in the side-store.
- The old class pattern is gone, so `image/4026318119008877` no longer passes.
- Tests cover the four hostile cases, all 10 allowlisted values, and a mixed order.
- No other tool string reaches the placeholder. `toolName` and `toolCallId` appear only in the store entry.

**F2 is closed.**
- `elementShape` validates `data` (non-empty string) and `mimeType` (string) before `put`.
- An invalid block gets the fixed D016 text, with nothing stored.
- `withFailClosed` wraps the whole hook body. Its helpers are null-safe and never throw, and the catch path returns a fixed block with no tool text.
- After `put`, the notice, the log and the placeholder cannot throw (D024). A test with a throwing `ui.notify` keeps the placeholder.
- Tests cover five invalid-image cases and a getter that throws in the error.

**Observations (no row change):**
- **Fail-open text path (pre-existing, out of scope).** When the gate is `null`, a text-only result returns `undefined` and enters context unscanned. This includes the case where `buildScanner` fails inside `initGate`, which logs "gate unavailable" and returns `null`. I did not check whether a D-7 requirement covers this; D017 covers exceptions, not a `null` gate. Recommend the user check that this was a deliberate choice. If it was not, make it a separate Discovered Task. It does not block this fix.
- The local notice for detector-down includes the detector error message. It goes to `ui.notify` only and does not reach the cloud.
- The raw `mimeType` stays in the store. Task 6 must not echo it to the cloud when it reads stored images. Check this in the task 6 review.

**Verdict: PASS.** F1 and F2 are closed. S4 and S6 now pass, so the task 4 fix checkbox may close. Run the checkpoint after DT-3 next.
