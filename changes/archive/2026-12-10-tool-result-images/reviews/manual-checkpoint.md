# Manual checkpoint — tool-result-images (tasks 5-7)

Date: 2026-12-09. Decision: D030 (user, "закрываем").

| run | scenario | state | reason |
|-----|----------|-------|--------|
| 1 | Local model with `"image"` in `input`: one question about a withheld PNG with a known word via privacy_analyze | notRun | user closed the checkpoint without manual runs (D030); real image-capable round trip is known debt |
| 2 | `pi -e ./`, privacy/auto, text-only local model: image tool result → one `info` notice + placeholder; `/privacy on` gate-ON then image warning once; `/privacy-status` image warning once before the gate line | notRun | same; covered only by unit and hook-harness tests (test/vision.test.ts, test/toolResult.test.ts) |

Automated evidence at closing: `npm test` 180/180, `npm run lint:claims` OK (gates@2eef381).
