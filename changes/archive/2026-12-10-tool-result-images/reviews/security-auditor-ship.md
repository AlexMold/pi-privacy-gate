**Review report: security-auditor, ship remediation recheck, cycle 1/3, `tool-result-images`**

reviewed: `git diff 345e3c4 -- src/store.ts test/store.test.ts test/toolResult.test.ts docs/known-debt.md` @ 345e3c4+worktree (sha1 95b19e464f08) | reviewedBy: security-auditor (fresh context) | decisionLog: D012, D016, D017, D019, D021, D022, D023, D024, D025, D026, D031, D032 | recheckCondition: diff changed / gates re-run / spec amended

**Gate log:** The last entry of `reviews/gates-ship.log` is `gates@345e3c4+worktree`. The `reviews/gates-task-DT-6.log` and `reviews/gates-task-fix-T4.log` entries agree with it. The worktree diff sha1 that I computed matches 95b19e464f08. The log shows 183 tests, 183 pass, 0 fail, and `claim lint: OK`. I did not run the suite.

`specs/` does not exist, so there is no living spec to read. The delta states that the capability `tool-result-gate` is new.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | The 4-file diff | No secrets, keys or tokens | required, always block | evaluated | PASS |
| S2 | `keyOf`, `lengthPrefixed` | Input never reaches SQL, shell or URL | required | evaluated | PASS |
| S3 | Side-store keys (D031) | A tool-controlled field boundary shift cannot overwrite another entry | required | evaluated | PASS |
| S3a | Text-only and image key domains | No text-only input starts with byte 0xFF | required | evaluated | PASS |
| S3b | `put` on the fail-closed path (D024) | A `keyOf` exception occurs before `Map.set` | required | evaluated | PASS |
| S4 | The 4-file diff | No PII or credentials in logs, and no new data egress | required | evaluated | PASS |
| S5 | `package.json`, `package-lock.json` | No new dependency; `Buffer` and `node:crypto` are built in | required | notApplicable | — |
| S6 | Tool-controlled `content`, `mimeType`, `data` | The key encoding is unambiguous for validated input | required | evaluated | PASS |
| S6-F1 | Side-store memory, carried from cycle 0 | The open optional finding is bounded or recorded | optional | evaluated | DEGRADE |

**S6-F1 (optional, DEGRADE).**
- `docs/known-debt.md` has no row for S6-F1 from `reviews/security-auditor-ship-cycle0.md`.
- The finding stays open: `put` keeps one image entry larger than `DEFAULT_IMAGE_BOUND` in memory.
- D012 permits this behavior. It is a memory risk, not a privacy leak.
- The existing S6-F2 row covers text-only entries only.
- Add one S6-F1 row to `docs/known-debt.md`.

**Residual risk (no verdict effect):**
- The key keeps 16 hex characters, which is 64 bits. D031 and the delta fix this length.
- The delta says that different entries "never share a key". The encoding guarantees this for the hash input, not for the truncated hash.
- To overwrite a given entry, an attacker needs about 2^64 work.
- Strings that differ only in lone surrogates can share a key. The delta names this limit.

**Closed:** The change removes the known-debt row `spec-critic O3 (pass2 F8)`. D031 closes that collision for both the boundary shift and the text-versus-image case.

**Verdict: DEGRADE.** No required check failed or has state `notRun`. D031 and D032 add no security defect. I recommend no further security-auditor pass.
