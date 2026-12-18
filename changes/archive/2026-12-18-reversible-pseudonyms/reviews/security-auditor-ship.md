# Security Audit — ship: reversible-pseudonyms

**reviewed:** 59c6e76..82921ad | **reviewedBy:** security-auditor (fresh context) | **decisionLog:** D033 D034 D035 D036 D037 D038 | **recheckCondition:** new dependency added; new file/network surface; a secret or credential in test data

## Gate result

Gate log `changes/reversible-pseudonyms/reviews/gates-ship.log` at 82921ad: green. `npm test` 197 pass / 0 fail / 9 skipped, EXIT=0. `npm run lint:claims` OK, 19 claims, EXIT=0. `anti-slop` PROVE_EXIT=1 with reasons `measurement_changed` / `tests_changed` / `same_id` (0 new findings, 5 PERSISTS in `src/server.ts` — pre-existing, not from this change). None are BLOCK reasons. Not re-running.

## Rubric

| # | Subject | Req | State | Result |
|---|---|---|---|---|
| S1 | no secrets/keys/tokens in the diff | required | evaluated | pass |
| S2 | user input never reaches SQL/shell/URL without parameterization/allowlist | required | evaluated | pass |
| S3 | new endpoints/data have permission checks; no trust in client-sent IDs without validation | required | evaluated | pass |
| S4 | no PII/credentials in logs, no data sent to third parties without explicit consent | required | evaluated | pass |
| S5 | new dependencies: pinned version + known CVE check | required | evaluated | pass |
| S6 | file/network surfaces (uploads, paths) are validated | required | evaluated | notApplicable — no new file/network surfaces in this change |

## Verdict

All six checks pass or are not applicable. No findings.

**verdict:** PASS