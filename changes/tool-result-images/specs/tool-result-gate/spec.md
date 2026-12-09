# Delta: tool-result-gate (tool-result-images, revision 5)

Capability `tool-result-gate` is NEW: `specs/tool-result-gate/spec.md` does not exist yet.
Baseline for unchanged gate behaviour is legacy `SPEC.md` (A-1..A-3, D-1..D-5).
Notation: `<N>` image count, `<mimes>` the `mimeType` of every image block in block order,
one entry per block (duplicates kept), joined by `, ` (comma, space), `<C>` length of the text
blocks joined by `\n` (as for text-only results today), `<K>` store key, `<p>/<m>` local model provider/model.

## ADDED Requirements

### Requirement: Image blocks in tool results are withheld (A-4)
When the gate is active and the tool call is not allowlisted (A-3 is checked first, D006),
the system SHALL withhold every tool result that contains at least one `image` block,
without scanning the image or the text, and whether or not the detector is installed or
reachable (D007). The handler SHALL load `privacy-router.json` before the allowlist check,
whatever the detector state; when the config cannot be loaded, no allowlist entry matches.
The whole result (text and images) SHALL be stored in the side-store;
the result returned to context SHALL be exactly one text block:

`[pi-privacy: tool result withheld — <N> image(s) (<mimes>), <C> text chars, reason: image. Content stored locally with key <K>. Use the privacy_analyze tool to ask questions about it.]`

and the system SHALL emit exactly one `ui.notify` at level `info`:

`pi-privacy: tool result withheld (image: <N>, <mimes>)`

#### Scenario: image-only result
- **WHEN** the gate is active and a tool result is `[{type:"image", data:D, mimeType:"image/png"}]`
- **THEN** the returned content is the single placeholder text block with `1 image(s) (image/png), 0 text chars`, the string `D` does not occur in the returned content, and one `info` notice is emitted

#### Scenario: text with PII plus an image
- **WHEN** the result is a text block with an `account_number` span and an image block
- **THEN** the returned content is the single image placeholder (reason `image`), the scan function is not called, and exactly one notice is emitted

#### Scenario: clean text plus an image
- **WHEN** the result is a clean text block and an image block
- **THEN** the returned content is the single image placeholder, and neither the text nor the image data occurs in it

#### Scenario: detector absent or down
- **WHEN** the gate is active, the result holds an image, and the gate is null (detector not installed) or the scan function throws
- **THEN** the result is withheld exactly as in "image-only result"

#### Scenario: allowlisted
- **WHEN** the tool call input matches `file:<path>` or the session matches `session:<id>` in the allowlist
- **THEN** the handler returns no replacement and the image reaches context unchanged

#### Scenario: allowlisted while the detector is not installed
- **WHEN** detector mode is `managed`, the detector is not installed (gate null), the config loads, and the session matches `session:<id>`
- **THEN** the handler returns no replacement and the image reaches context unchanged

#### Scenario: two images
- **WHEN** the result holds two image blocks, both `image/png`
- **THEN** the placeholder contains `2 image(s) (image/png, image/png)` and the notice is `pi-privacy: tool result withheld (image: 2, image/png, image/png)`

#### Scenario: text-only result unchanged
- **WHEN** the result has no image block
- **THEN** withhold, redact, pass and detector_down outputs and notices are identical to the pre-change behaviour

### Requirement: Distinct image results stay distinct in the side-store
The side-store key SHALL be derived from the text and from every image's `mimeType` and
`data`; a text-only entry SHALL keep the key `sha256(content)` (first 16 hex chars).
Image size SHALL be counted as the length of the base64 `data` string in characters.
The total over the stored entries SHALL stay ≤ 67,108,864 characters (64 Mi) per session,
except as stated for a single oversized entry below. On a put, the system SHALL evict the
oldest image-holding entries, never the entry being put, until the total fits. Text-only
entries SHALL never be evicted. A put whose key already exists SHALL replace that entry and
count its images once. "Oldest" SHALL mean the first entry in store insertion order; a
replace SHALL delete the entry and insert it again (new `ts`), so a replaced entry is the
newest. `ts` is informational and is not used for eviction.

#### Scenario: two image-only results
- **WHEN** two image-only results with different `data` are withheld
- **THEN** they get different keys and `get` returns each entry with its own image

#### Scenario: bound exceeded
- **WHEN** a put brings the total image data above the bound
- **THEN** the oldest image-holding entry is evicted, `get` on its key returns undefined, and the new entry is retrievable

#### Scenario: single entry larger than the bound
- **WHEN** one entry holds more image data than the bound
- **THEN** every other image-holding entry is evicted, the new entry is stored and retrievable, and text-only entries remain

#### Scenario: same result withheld twice
- **WHEN** the same image result is put twice
- **THEN** both puts return the same key, the counted total equals one copy of its images, and the entry is the newest (evicted last)

### Requirement: Image analysis requires a local model with image input (D-6)
`supportsImages(model)` SHALL be true only when the registry model's `input` contains
`"image"` (D008). `analyzeWithheld` SHALL take an optional last argument
`resolveImageSupport: () => Promise<"yes" | "no" | "not_found">`; the extension implements it
with the existing lookup and one registry refresh. The extension SHALL build the local
user message with a pure function `buildAnalyzeMessage(userPrompt, images)` that returns
`[{type:"text", text:userPrompt}, ...images]` when `images` holds at least one image, and
`userPrompt` (the current string form) when `images` is undefined or empty. Order: the key check runs first (unknown
key → the existing "no withheld content" error, the resolver is not called); the resolver is
called only for entries with images; text-only entries never call it and keep their
current output. For a withheld entry with images,
`privacy_analyze` SHALL pass the images to the local model when the resolver returns `"yes"`,
SHALL re-scan the answer (D-3), and SHALL apply the layer-1 diff against the entry's text
`content` (for an image-only entry `content` is empty, so the diff masks nothing, D009).
When the resolver returns `"no"` it SHALL return, with `isError: true` and without calling
the local completion:

`pi-privacy: local model <p>/<m> does not accept images; this withheld result holds <N> image(s) and cannot be analyzed locally. Nothing was sent anywhere.`

#### Scenario: image-capable local model
- **WHEN** the entry has one image and the local model's `input` is `["text","image"]`
- **THEN** the local completion receives that image, and the returned answer is the re-scanned (masked) text

#### Scenario: message with images
- **WHEN** `buildAnalyzeMessage("Q", [imgA, imgB])` is called
- **THEN** it returns `[{type:"text", text:"Q"}, imgA, imgB]`; `buildAnalyzeMessage("Q", [])` and `buildAnalyzeMessage("Q")` return `"Q"`

#### Scenario: real image-capable model (manual, checkpoint after tasks 5-7)
- **WHEN** the local model's `input` contains `"image"`, a tool returns a PNG that shows a known word, and `privacy_analyze` asks which word it shows
- **THEN** the answer names that word; the run is recorded in `reviews/manual-checkpoint.md`

#### Scenario: mixed entry
- **WHEN** the entry has text containing the run `4026318119008877` and one image, the model accepts images, and the answer echoes `4026318119008877`
- **THEN** the returned answer contains `[REDACTED_verbatim]` in place of that run

#### Scenario: text-only local model
- **WHEN** the entry has one image and the local model's `input` is `["text"]`
- **THEN** the result is the error string above with `isError: true`, and the completion function is called 0 times

#### Scenario: local model not found
- **WHEN** the entry has one image and `resolveImageSupport` returns `"not_found"`
- **THEN** the result, with `isError: true`, is `pi-privacy: local analysis failed: local model <p>/<m> not found in the model registry. The private content was NOT sent anywhere.`, and the completion function is called 0 times

#### Scenario: unknown key
- **WHEN** `fileRef` is not in the store
- **THEN** the result is the existing "no withheld content with key" error and the resolver is called 0 times

### Requirement: The user is told when images cannot be analyzed (D-6)
A pure function `imageNotice(cfg, find)` SHALL decide the notice. `cfg` is the loaded
`privacy-router.json` or undefined; `find` is the registry lookup. It SHALL return:
- nothing, when `cfg` is undefined (config failed to load) or `localModel` is invalid (D-2:
  the existing D-2 warning already says analysis is blocked);
- level `warning`, text `pi-privacy: local model <p>/<m> is not in the model registry — privacy_analyze cannot read images`, when `find` returns no model;
- level `warning`, text `pi-privacy: local model <p>/<m> does not accept images — images in tool results stay withheld, but privacy_analyze cannot read them`, when the model's `input` lacks `"image"`;
- nothing, when the model's `input` contains `"image"`.

Wiring: `/privacy on` SHALL load the config (load failure → no image notice) and emit the
notice right after the gate-ON notice. `/privacy-status` SHALL emit the notice right after
the D-2 check and before the gate ON/OFF line. On the `/privacy-status` early returns
(config error, managed detector not installed) no image notice is emitted: the existing
error or "not installed" notice stands, and `privacy_analyze` is blocked on those paths.

The README SHALL contain a section "Images in tool results" that states: images are
withheld unscanned, analysis needs a local model with image input, and the warning text.

#### Scenario: text-only local model
- **WHEN** `imageNotice` gets a valid config and `find` returns a model with `input` `["text"]`
- **THEN** it returns the "does not accept images" warning with `<p>/<m>` filled

#### Scenario: model not in the registry
- **WHEN** `find` returns undefined for a valid `localModel`
- **THEN** it returns the "is not in the model registry" warning

#### Scenario: no notice cases
- **WHEN** `cfg` is undefined, or `localModel` is invalid, or the model's `input` contains `"image"`
- **THEN** it returns nothing

#### Scenario: wiring order (manual, checkpoint after tasks 5-7)
- **WHEN** `/privacy on` runs with a text-only local model
- **THEN** the gate-ON notice appears, then the image warning, once; `/privacy-status` shows the image warning once, before the gate ON/OFF line

## MODIFIED Requirements

(none in `specs/` — the capability is new. Legacy `SPEC.md` claim register gains A-4 and
D-6, and D-3 gains the D009 image limit; done in task 1.)

## REMOVED Requirements

(none)
