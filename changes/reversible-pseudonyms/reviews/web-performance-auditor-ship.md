reviewed: 59c6e76..82921ad | reviewedBy: web-performance-auditor (fresh context) | decisionLog: D033,D034,D035,D036,D037,D038 | recheckCondition: recheck when the change adds a browser-rendered page, REST endpoint, or static asset that a user loads in a web browser; the current Pi TUI markdown transformer is terminal-only and has no measurable Core Web Vitals.

## Assessment

The change adds a `Pseudonymizer` value object, wires it into the Pi extension hooks (`tool_result`, `context`, `session_start`), and registers one `registerMarkdownTransformer` for display-only token restoration in assistant answers. Every changed file is server-side TypeScript or Markdown (`src/pseudonym.ts`, `src/toolResult.ts`, `extensions/index.ts`, tests, `README.md`, `SPEC.md`, `scripts/lint-claims.ts`). No browser-rendered HTML, CSS, JavaScript payload, or static asset is changed or added.

The markdown transformer operates on a string in the Pi terminal TUI. It does not manipulate the DOM, does not cause layout or paint, and has no measurable Core Web Vitals (LCP, INP, CLS). A web-performance-auditor finds no applicable surface.

## Rubric

| # | Subject | Req | State | Result |
|---|---|---|---|---|
| W1 | applicability: is this a UI change | required | evaluated | pass,W1 — notApplicable: the change touches no browser-rendered page, route, or static asset; the markdown transformer is a terminal-based text replacement, not a web UI |
| W2 | measurand named precisely: LCP/INP/CLS for the changed route | required if applicable | notApplicable | — |
| W3 | number = indication: tool, device/network, measurement window, delta against baseline with same tool at same point | required if applicable | notApplicable | — |
| W4 | no unbounded dependencies in the critical path; lazy-load where the spec requires | required if applicable | notApplicable | — |
| W5 | no forced reflow in loops / layout thrash in touched UI | optional | notApplicable | — |
| W6 | no a11y regressions (alt/labels/contrast) in touched UI | required if applicable | notApplicable | — |

## Verdict

verdict: PASS