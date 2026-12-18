# Fix stop report — Checkpoint 1, fix cycle 1 (C3 F1)

Fix-Implementer: one fresh agent, no subagents. Commit: `32b89c6` (fix), `3b5691c` (gate log append).

## Finding fixed
- **C3 F1 (required, BLOCK)**: `src/pseudonym.ts` `restore` used `this.reverse.get(token)!` — a non-null assertion without justification.

## What changed
One function, one loop (`Pseudonymizer.restore`, src/pseudonym.ts lines 73-76):

```diff
-    const tokens = [...this.reverse.keys()].sort((a, b) => b.length - a.length);
-    for (const token of tokens) {
-      out = out.split(token).join(this.reverse.get(token)!);
+    const entries = [...this.reverse.entries()].sort((a, b) => b[0].length - a[0].length);
+    for (const [token, original] of entries) {
+      out = out.split(token).join(original);
     }
```

The escape is removed, not justified: iterating `reverse.entries()` yields the original text directly, so no `.get(...)!` lookup exists. Sort key changed from `b.length - a.length` (token strings) to `b[0].length - a[0].length` (entry keys) — same ordering, longest-token-first. Epoch guard line untouched. No other file touched; diff is 3 insertions / 3 deletions in that one function.

## Behavior change: none (confirmed)
- Same iteration order: entries sorted by token length descending, identical to the previous keys sort (Map iteration order is insertion order in both cases; sort comparator is equivalent on the same keys).
- Same replacement: `out.split(token).join(original)` where `original` is exactly the value the old `.get(token)!` returned for that key — the lookup is now destructured instead of asserted.
- Epoch guard (`messageTimestamp !== undefined && Date.parse(messageTimestamp) < this.epoch → return markdown`) unchanged.
- No new RED test required: type-escape cleanup, no behavioral guard added. Regression witness = existing restore tests, all green: R3.S3 (unknown tokens literal), R3.S4 (multiple occurrences incl. code span), R3.S6 (fresh epoch keeps pre-reset tokens literal), longest-token-first (`<PERSON_1>` vs `<PERSON_10>`), epoch guard (D038), empty-map pass-through, R1.S4 round-trip.

## Gates (honest EXIT codes, pipefail; full output appended to gates-checkpoint-1.log under `gates@32b89c6296a2856046c2016db46e5f9e15c1df44:`)
| Gate | Result | EXIT |
|---|---|---|
| `node --test test/pseudonym.test.ts` | 13 tests, 13 pass, 0 fail | 0 |
| `npm test` | 201 tests, 192 pass, 0 fail, 9 skipped (same as prior checkpoint run) | 0 |
| `npm run lint:claims` | 19 claims, claim lint: OK | 0 |

Gate log append was append-only (248 insertions, 0 deletions); prior entries untouched. Commits used explicit paths only (`git add src/pseudonym.ts`, `git add -f` the gate log); no `git add -A`.

## Bans respected
No subagents; no [x] marks; specs/ and docs/decision-log.md untouched; only src/pseudonym.ts edited (plus the required gate-log append and this report).

children closed: n/a (no subagents spawned)