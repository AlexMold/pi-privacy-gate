Collision confirmed. Writing the report now.

```
reviewed: 1a8f678..2caecf4 (whole change) | reviewedBy: test-engineer (fresh context) | decisionLog: D001-D014, D016-D019, D021-D030 (active; D015, D018, D020 superseded) | recheckCondition: diff changed / gates re-run / spec amended
```

Gate log: `reviews/gates-ship.log` reads `gates@2caecf4`. HEAD is `2caecf4`, so the log is current and I did not re-run the suite. The log shows 180 pass, 0 fail, and `claim lint: OK`. I ran one probe script outside the suite, for the key collision (T4).

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| T1 | `gates-ship.log` | green and `gates@2caecf4` matches HEAD | required | evaluated | PASS |
| T2 | A-4 handler, store, vision, analyze, D-7 fail-closed | each new behavior has a test | required | evaluated | PASS with finding F2 |
| T3 | assertions | check exact strings and store state from the delta, not internals | required | evaluated | PASS |
| T4 | edge cases | empty, boundary and failure paths tested | required | evaluated | FAIL, finding F1 |
| T5 | existing tests | none tweaked without a spec basis | required | evaluated | PASS |
| T6 | fixtures | independent of order, network and clock | optional | evaluated | PASS |
| T7 | load budget | no p95/p99 budget in the spec | optional | notApplicable | n/a |
| T8 | red@commit on risk: high tasks | per-task logs `gates-task-*.log` carry the RED evidence | required if risk: high | evaluated | PASS |

T5 basis: all new test files are additions. The `analyze.test.ts` and `store.test.ts` diffs add lines only. The task 3 text-null-gate test changed under D027.

T6 basis: the tests use a loopback `127.0.0.1` HTTP server and a temp `PI_PRIVACY_DIR`, which the tests restore. Nothing depends on the clock.

T8 basis: I did not re-open the per-task logs. I rely on the earlier per-task reviews.

## Findings

**F1 — T4, required, FAIL.** The store key has no field separators.
- `keyOf` in `src/store.ts` hashes `content`, then each image's `mimeType` and `data`, with no delimiters.
- Two different results can therefore produce the same key.
- I confirmed this with a probe. Entry A has `content:"x"` and an image with mime `image/png` and data `AAA`. Entry B has `content:"ximage/png"` and an image with an empty `mimeType` and data `AAA`. Both returned the same key.
- Entry B overwrote entry A. `get(key).toolCallId` returned `2`.
- A tool controls both `mimeType` and `content`, because D021 allows an empty or arbitrary `mimeType` string.
- A tool can overwrite an earlier withheld result.
- `privacy_analyze` on the placeholder key for result A then reads the images and text of result B.
- The spec scenarios "two image-only results" and "same data with a different mimeType" do not cover a boundary shift.
- Fix: hash a length-prefixed or JSON encoding. Keep `sha256(content)` for text-only entries (the spec fixes that).
- Add a boundary-shift test in `test/store.test.ts`.
- The Data design key text needs an amendment, so this needs the user's word.

**F2 — T2, optional, DEGRADE.** Two pieces of extension wiring have no automated test.
- First: the `resolveImageSupport` mapping, the one refresh, and the `buildAnalyzeMessage` call site in `extensions/index.ts`.
- Second: the order and count of the `imageNotice(` notices.
- The delta scenarios "real image-capable model" and "wiring order" are `notRun`. `reviews/manual-checkpoint.md` records both as `notRun`.
- D030 (user) accepted this, and `docs/known-debt.md` carries the rows.
- It stays optional because of D030. A real image round trip has never run.

**F3 — T4, optional, DEGRADE.** Mutation testing is `notRun` because StrykerJS is not configured. This is already a known-debt row (T4-F3). Typecheck, lint and build are also `notRun`, because `package.json` has no scripts for them.

## Verdict

**BLOCK.** One required check, T4, has a failed finding (F1). F2 and F3 are DEGRADE and write known-debt rows.

Recommended next steps:
- Run `/fix` on F1 with one RED/GREEN pair.
- Re-run only the test-engineer and security-auditor on the failing check IDs.
- Consider a security-auditor pass on F1, because it lets a tool overwrite another stored result. I did not run it.
