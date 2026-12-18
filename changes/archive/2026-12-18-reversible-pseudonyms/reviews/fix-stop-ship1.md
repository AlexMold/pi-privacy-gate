# Fix stop report - ship review, fix cycle 1

fixImplementer: fresh single Fix-Implementer (no subagents)
finding: C15 F1 (required, BLOCK) - `sessionPseudonymizers` (extensions/index.ts:32) unbounded Map, no eviction, no named limit
fixCommit: 675130be7482d20804ff1b4a3c1390bf21d62cdf
gateLogCommit: 75dcad4

## What changed

Comment-only named limit, exactly as prescribed. Extended the existing one-line comment above `const sessionPseudonymizers` (extensions/index.ts:31):

- before: `/** R2/D035: one pseudonymizer per session id, memory-only; lazily created, reset on every session_start (D038) */`
- after: `/** R2/D035: one pseudonymizer per session id, memory-only; lazily created, reset on every session_start (D038); C15 named limit: one entry per session id, never evicted; bounded by process lifetime (few sessions per process) - add LRU eviction if a long-lived process hosts many sessions */`

One line, plain hyphen, no em dash. No eviction logic added, no behavior change. Diff: 1 insertion / 1 deletion in extensions/index.ts, nothing else.

## Tests

No new RED test: this is a comment-only named-limit fix, not a behavioral guard (per task instruction). Existing tests are the regression witness and stayed green.

## Gates at 675130b (honest EXIT codes, pipefail)

- `npm test`: 206 tests / 197 pass / 0 fail / 9 skipped / 0 cancelled, duration ~5.2s - EXIT=0
- `npm run lint:claims`: Claim Register 19 claims (L-1..L-3, A-1..A-4, D-1..D-7, E-1..E-5), claim lint: OK - EXIT=0

Output pasted append-only into `changes/reversible-pseudonyms/reviews/gates-ship.log` under header `gates@675130be7482d20804ff1b4a3c1390bf21d62cdf:` (file on disk 40 -> 68 lines, 28 added, 0 removed; the log was gitignored/untracked, so its commit shows the full file via `git add -f`). Temp capture file removed after append.

## Bans respected

- No subagents spawned.
- No `[x]` marks written.
- `specs/` and `docs/decision-log.md` untouched.
- Only `extensions/index.ts` edited (the one comment) plus the required gate-log append and this report.
- Commits used explicit paths only (`git add extensions/index.ts`; `git add -f` for the gate log). Never `git add -A`.
- Pre-existing working-tree items left untouched: modified `changes/reversible-pseudonyms/tasks.md`, untracked ship review artifacts (code-reviewer-ship.md, security-auditor-ship.md, test-engineer-ship.md, web-performance-auditor-ship.md, scratch-prove.txt).

## Recheck condition for the reviewer

C15 companion now present: the named limit comment at extensions/index.ts:31 states one entry per session id, never evicted, bounded by process lifetime, with the LRU upgrade trigger. Re-run the C15 check against 675130b.

children closed: n/a (no subagents spawned)