**review: task 6 (security-auditor)**

reviewed: `git diff a61131f -- src/analyze.ts test/analyze.test.ts`, plus the import and `privacy_analyze` hunks of `extensions/index.ts`, @a61131f+worktree (sha1 f6f9f547e329) | reviewedBy: security-auditor (fresh context) | decisionLog: D001, D003, D005, D006, D007, D008, D009, D012, D013, D016, D017, D019, D021, D022, D023, D024, D025, D027 (active rows checked; D003, D005, D008, D009, D013 and D021 bear on this diff) | recheckCondition: diff changed / gates re-run / spec amended

**Gate evidence.** `gates-task-6.log` is present and its header is `gates@a61131f+worktree`. The fingerprint recomputed by me is `f6f9f547e329`, which matches the log. I did not re-run the suite. The log shows 18/18 analyze tests and 180/180 in `npm test`, and `lint:claims` is OK.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | diff (analyze.ts, analyze.test.ts, index.ts hunks) | no secrets, keys or tokens | required | evaluated | PASS |
| S2 | `fileRef`, `question`, `entry.images` | no input reaches SQL, shell or URL unparameterized | required | evaluated | PASS: no SQL, shell or URL sink in the diff |
| S3 | `privacy_analyze` image path | image data only goes to the configured local model after the vision check. Unknown key, `"no"`, `"not_found"`, a missing resolver and a resolver throw all end with 0 completion calls | required | evaluated | PASS |
| S3b | `resolveImageSupport` default | missing resolver fails closed (`"no"`, D005) | required | evaluated | PASS |
| S3c | `fileRef` | key is looked up in an in-memory Map; there is no path or ID trust | required | evaluated | PASS |
| S4 | error strings in `analyze.ts` | they carry only `<p>/<m>` and `<N>`. They never carry `entry.content`, image `data` or `mimeType` (known-debt S4 row held) | required | evaluated | PASS |
| S4b | outbound data from the image path | the data goes only to `streamSimple` of the configured local model. There is no log, no `console` call and no cloud call | required | evaluated | PASS |
| S4c | answer path (D-3, D009) | the answer is re-scanned. A rescan error returns the fixed text and withholds the answer. Layer-1 diff on an image-only entry is a named limit (D009) | required | evaluated | PASS |
| S4d | resolver exception | it propagates to the extension catch. The text is fixed and ends "NOT sent anywhere" | required | evaluated | PASS |
| S5 | dependencies | there is no new dependency. `@earendil-works/pi-ai` is imported as type only | required | evaluated | PASS |
| S6 | file and network surface | there is no new path, upload or URL surface. Stored image shape is validated earlier (DT-2, D021) | required | evaluated | PASS |
| S6b | message construction | `buildAnalyzeMessage` is pure. It returns the string form for undefined or `[]` images, so text-only analyze is unchanged | required | evaluated | PASS |
| S6c | model lookup | the resolver and `complete` use the same `findLocalModel(modelRef)`. A registry change between the two calls ends in a throw, which the catch handles. That is fail-closed | required | evaluated | PASS |
| T1 (context) | gate log | `red@` and `gates@` are present and the fingerprint matches | n/a | evaluated | context only |

**Findings:** none. No required check failed or was `notRun`.

**Notes (no verdict impact).**
- The image path trusts that `config.localModel` is really local. `isLocalModelValid` checks that provider and model are non-empty and does not check locality. This trust model existed for text before this change, and D003 states it. Images now travel the same route. Add a README line in the Task 7 documentation step if it is not already there.
- The manual checkpoint with an image-capable model (`manual-checkpoint.md`) is still open in `tasks.md`. The task 6 checkbox stays open until that run is recorded or marked `notRun`. This is a process gate, not a code finding.

**verdict: PASS**

recheckCondition: diff changed / gates re-run / spec amended
