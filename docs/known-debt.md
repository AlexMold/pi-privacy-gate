# Known debt

| check | task | finding | verdict |
|-------|------|---------|---------|
| D002 scope | tool-result-images | Images in user messages (context hook) are not withheld | open |
| spec-critic O1 | tool-result-images | Living spec tool-result-gate at archive would hold only image requirements; A-1..A-3 stay in legacy SPEC.md | DEGRADE |
| spec-critic O3 (pass2 F8) | tool-result-images | Store key over text+mime+data has no separator or domain tag; an image entry can collide with a text-only entry whose content is the concatenation | DEGRADE |
| spec-critic O4 (pass2 F9) | tool-result-images | An evicted key gets "no withheld content ... Ask the user for the correct key"; the user cannot supply an evicted key (not-found half is moot: r3 keeps the existing registry not-found error) | DEGRADE |
| spec-critic O5 (pass3 F6) | tool-result-images | `/privacy-allow file:` matches only `input.path`; screenshot tools usually have no path, so only `session:<id>` (whole-session bypass) works; README/Notes call /privacy-allow the escape hatch without this limit | DEGRADE |
| spec-critic O6 (pass3 F7) | tool-result-images | `imageNotice` uses `find` without a registry refresh, analyze refreshes once: /privacy-status can say "not in the model registry" while analyze then finds the model | DEGRADE |
| C2 (task 1 F1) | tool-result-images | SPEC.md states A-4, D-6 and the D-3 image limit as current behavior from task 1; code lands in tasks 2-6. Do not release between task 1 and task 6 | DEGRADE |
| C2 (task 1 F2) | tool-result-images | D-6 register row does not repeat the exact warning/error strings (delta owns them); check register against shipped strings at Phase 7 | DEGRADE |
| T4 (task 2 F1) | tool-result-images | No test pins DEFAULT_IMAGE_BOUND = 67,108,864 (D012); a typo in the constant passes all store tests | DEGRADE |
