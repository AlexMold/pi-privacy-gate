**Review: task-DT-2, security-auditor**

reviewed: diff@3e6959e+worktree (HEAD plus worktree), test sha1 bd96449c1625 | reviewedBy: security-auditor (fresh context) | decisionLog: D006, D007, D011, D013, D016, D019, D021, D022, D023, D024 (active rows) | recheckCondition: diff changed / gates re-run / spec amended

Gate log `gates-task-DT-2.log` carries `gates@3e6959e+worktree`. That matches the reviewed diff, so I did not re-run the gates. The log shows 56 pass in `toolResult.test.ts`, 137 pass in `npm test`, `lint:claims` OK, and `grep -c "withFailClosed(" extensions/index.ts` = 1. I did not run the suite myself.

| # | Subject | Criterion | Req | State | Result |
|---|---|---|---|---|---|
| S1 | diff | no secrets, keys or tokens (regex scan of added lines) | required, always block | evaluated | PASS |
| S2 | `src/toolResult.ts`, `extensions/index.ts` | no tool input reaches SQL, shell or URL | required | evaluated | PASS |
| S3 | `handleToolResult` | image blocks are validated before `put` (`data` non-empty string, `mimeType` string; D021). An invalid image block, or a malformed element next to an image, returns the fixed D016 block. | required | evaluated | PASS |
| S4 | notices, placeholder, logs | The D016 block and notice are fixed text with no tool data. `<mimes>` goes through the D019 allowlist. `console.error` goes to local stderr only. After `put`, `ui.notify` and `console.error` are guarded (D024). | required | evaluated | PASS |
| S5 | `package.json`, lockfile | no new dependencies | required | notApplicable | no dependency change in the diff |
| S6 | tool-supplied image fields, `withFailClosed` | An exception in the hook with an image element returns D016 and nothing is stored. A null element next to an image is handled null-safely. | required | evaluated | PASS |

Break attempts that did not succeed:
- **Hook throw with an image:** `withFailClosed` wraps the whole hook body, so a throw gives the D016 block. This includes throws from `isAllowed`, `initGate` and `put`.
- **Notify throws after `put`:** `notifySafely` swallows it, so the returned placeholder does not depend on `ui.notify`.
- **Invalid config:** `ensureConfig` failure is caught, `allowed` falls to false, and the image is still withheld.
- **Allowlisted call:** it returns `undefined` before validation, as D006 requires.

Out of scope, not findings:
- **Text-only content with a null element:** it still throws in the `filter` and Pi keeps the original content. D023 and DT-3 own this, and the code comment says so.
- **Single oversized image entry:** it is kept alone in the store. This is a named limit from task 2 (D012).

No optional findings. Nothing to add to `docs/known-debt.md`.

**verdict: PASS**
