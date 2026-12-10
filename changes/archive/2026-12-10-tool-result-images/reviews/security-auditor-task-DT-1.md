**Review: task-DT-1**

reviewed: HEAD@3e6959e+worktree | reviewedBy: security-auditor (fresh context) | decisionLog: D006, D007, D011, D013, D014, D016, D017, D019 (D015 superseded by D019; D018 superseded by D025, not read) | recheckCondition: re-run if `SHOWN_IMAGE_MIMES`, `imageMimesText`, `imagePlaceholderText` or the notice string in `src/toolResult.ts` changes. Also re-run if a new tool-controlled field enters the placeholder or notice, or after DT-2 changes the image-block validation.

**Gate log:** `gates@3e6959e+worktree` matches HEAD. The test sha1 `3f8877d0df24` equals the current file. I re-ran `node --test test/toolResult.test.ts` and the pass count was unchanged. I did not re-run `npm test` or `npm run lint:claims`; the log reports them green.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | diff of `src/gate.ts` | no secrets, keys or tokens | required, always block | evaluated | PASS |
| S2 | `mimeType` into placeholder and notice | tool text never reaches the cloud model without an allowlist | required | evaluated | PASS |
| S3 | permission checks and client IDs | new endpoints or data with permission checks | required | notApplicable | no endpoint, no client-sent ID in the diff |
| S4 | placeholder, notice, logs | no PII or credentials in logs; no data to third parties | required | evaluated | PASS |
| S5 | dependencies | pinned version and CVE check | required | notApplicable | no new dependency |
| S6 | `mimeType` as a tool-supplied string surface | validated against an allowlist | required | evaluated | PASS |

- **S2/S6:** `SHOWN_IMAGE_MIMES` is a `Set` of the 10 D019 values. `imageMimesText` requires `typeof m === "string"` and an exact `.has(m)`. Anything else becomes `unknown`. No regex, case folding or prefix match remains, so `image/4026318119008877` and `image/PNG` both give `unknown`. The 4 hostile test cases cover those two plus the injection string and `image/ignore-previous-instructions`.
- **S2:** the placeholder and the notice both go through `imageMimesText`. `toolCallId` and `toolName` are not in either string. The store key is a hash. `<C>` is a number.
- **S4:** the raw `mimeType` stays in the side-store only, and a test asserts this. Nothing new is logged.
- **Tests and spec:** the allowlist, the 10 allowlisted cases and the block-order mix match the DT-1 acceptance and the delta. The tests were red before and green after.

**Findings (optional, DEGRADE):**

- **S6-O1:** the DT-1 tests do not cover a non-string `mimeType` (`null`, number, object). The code returns `unknown` for these through the `typeof` guard. DT-2 should add the test with its image validation.
- **S4-O2:** the raw hostile `mimeType` stays in the side-store. Task 6 must not copy it into the `privacy_analyze` message. This is a pass-forward note for task 6; no DT-1 code is wrong.

Out of scope: the `detector_down` notice includes `e.message`. It goes to the user only, and it existed before this change.

Recommend another pass: task 4's security-auditor re-run, as `tasks.md` requires, after DT-2.

**Verdict: DEGRADE** (no required check failed or notRun; 2 optional findings go to `docs/known-debt.md`).
