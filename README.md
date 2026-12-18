# pi-privacy-gate

[![npm](https://img.shields.io/npm/v/pi-privacy-gate)](https://www.npmjs.com/package/pi-privacy-gate)

**15 planted. 0 leaked.**

Your coding agent reads a bank statement, a medical note, a `.env`. This gate blackens
every private span on your machine first — the cloud model only ever sees the bars.

![pi-privacy-gate demo](https://raw.githubusercontent.com/AlexMold/pi-privacy-gate/main/docs/media/demo.gif)

<sub>[13-second MP4](https://raw.githubusercontent.com/AlexMold/pi-privacy-gate/main/docs/media/demo.mp4) · the numbers come from a real run: [`npm run egress:proof`](scripts/egress-proof.ts) plants 15 secrets, captures the outbound request byte for byte, and finds none of them.</sub>

```bash
pi install npm:pi-privacy-gate
/privacy-setup      # downloads the local detector, ~1.2 GB, once
/privacy on         # gate this session
```

Works on macOS and Linux. Windows is not supported yet.

## What happens when the gate is on

You keep working with your usual model. Nothing about your setup changes except one thing:
files are read on your machine before they travel.

| You ask | What the agent gets |
| --- | --- |
| "summarise this invoice" | the invoice, with the account number replaced by a black bar |
| "what's my balance" | a placeholder, then the question runs on your **local** model and only a redacted answer comes back |
| "read my medical note" | the note never leaves; the cloud sees "withheld" and can ask questions about it |

If the detector is not running, the request is **blocked** — never sent unredacted.

```
/privacy on       gate this session (keeps your current model)
/privacy off      back to plain
/privacy status   what is active
```

## Stable pseudonyms, local originals

Redacted spans reach the model as **stable pseudonym tokens** — `<PERSON_1>`, `<EMAIL_1>`,
`<PHONE_1>`, … — instead of anonymous bars. The same name or email keeps the same token for
the whole session, so the cloud model can tell two people apart and follow one entity across
the conversation; a new entity gets the next number for its label.

The assistant's answer shows the **originals again, locally only**: the display restores each
known token in the rendered answer text. Session history and every cloud request keep the
tokens — originals never re-enter the outgoing context.

The token ↔ original mapping lives **in memory, per session**; nothing is written to disk.
Restart Pi or resume a session and the map starts empty: old tokens stay literal in old
answers, and numbering starts at 1 again. `privacy_analyze` answers keep the existing
`[REDACTED_*]` format.

## Images in tool results

The detector reads text, not pixels. So while the gate is on, every tool result that holds
an image — a screenshot, a rendered page — is **withheld unscanned**, whole: the images and
any text next to them stay on your machine, the cloud model sees a placeholder with a key,
and you get one notice.

To answer questions about a withheld image, `privacy_analyze` needs a local model with image
input. Pi reads that from the model's `input` list; for a vision model you declared
yourself, set `"input": ["text", "image"]` on its entry in `~/.pi/agent/models.json`. With a
text-only local model, `/privacy on` and `/privacy-status` warn:

```
pi-privacy: local model <provider>/<model> does not accept images — images in tool results stay withheld, but privacy_analyze cannot read them
```

and `privacy_analyze` refuses image results without sending anything anywhere. Its answer is
re-scanned as usual, but numbers read from an image are caught only by the detector: the
verbatim-diff backstop needs text to compare against.

If a tool returns images you are happy to share (a browser or desktop tool, say), let them
through with `/privacy-allow session:<id>`, or `/privacy-allow file:<path>` for one file.

Images you paste into your own messages are **not** covered: they reach the cloud model as is.

The tool-result gate also fails closed when it cannot do its job:

- While the gate is on, an unloadable `privacy-router.json` blocks every tool result until you fix the file (`/privacy-status` shows the error).
  The gate reads the file when it first needs it and keeps the first copy that loads, so a
  later edit — even one that breaks the file — has no effect on the gate until you restart
  Pi (a successful `/privacy-allow` also reloads it).
- If the detector is not installed — that is, before /privacy-setup — or fails to start, text tool results are withheld while the gate is on (`pi-privacy/auto`), like images.

## Configure

Everything lives in `~/.pi-privacy/privacy-router.json`. Two settings are worth your
attention; the rest has sane defaults.

**Which local model answers private questions.** Use whatever Pi already knows —
Ollama, LM Studio, llama.cpp, vLLM. Point it at a provider and model, and make sure the
server is declared in Pi first (`~/.pi/agent/models.json` with its `baseUrl`, or
`/login llama.cpp`):

```json
"localModel": { "provider": "ollama", "model": "qwen3:8b" }
```

**Which files are too private to send at all.** A file matching these categories is
withheld whole, not just redacted:

```json
"withholdCategories": ["account_number", "secret", "private_address"]
```

Everything else it finds — names, emails, phones, dates, URLs — is replaced with a stable
pseudonym token ([Stable pseudonyms, local originals](#stable-pseudonyms-local-originals))
and the rest of the file still reaches the model.

<details>
<summary>All settings, and using your own detector</summary>

```json
{
  "detector":           { "mode": "managed", "port": 18080 },
  "localModel":         { "provider": "ollama", "model": "qwen2.5:3b" },
  "cloudModel":         { "provider": "anthropic", "model": "claude-sonnet-4-5" },
  "withholdCategories": ["account_number", "secret", "private_address"],
  "redactCategories":   ["private_person", "private_email", "private_phone", "private_url", "private_date", "other_pii"],
  "retryTimeoutSec": 5,
  "spanConfidenceThreshold": 0.5,
  "secretRules": "default",
  "allowlist": []
}
```

- `cloudModel` — only used when a session has no history yet. Otherwise `/privacy on` keeps
  the model you were already using.
- `retryTimeoutSec` — how long to wait for the detector before failing closed.
- `spanConfidenceThreshold` — how sure the detector must be before it acts.
- `allowlist` — filled by `/privacy-allow file:/path` or `/privacy-allow session:<id>`.
- `secretRules` — deterministic secret detection (v0.3). Rules from
  [gitleaks](https://github.com/gitleaks/gitleaks) (MIT, pinned v8.30.1) run next to the
  ML detector and catch provider keys by format: AWS, GCP, Azure, GitHub/GitLab, OpenAI,
  Anthropic, Slack, Stripe, private keys, JWTs, DB URLs with embedded passwords, and a
  generic key rule with upstream false-positive suppression. The ML detector misses
  synthetic secret formats ([PII-TRACE recall 18.6%](https://github.com/AlexMold/pi-privacy-gate/blob/main/SPEC.md));
  the rules layer covers exactly that gap. Values:
  - `"default"` — 52 curated high-signal rules. Right for most sessions.
  - `"loyal"` — same detection, but rule-detected secrets are redacted in place
    (`<SECRET_1>`) instead of withholding the whole file. Lowest friction; the
    rest of the file stays visible to the model.
  - `"all"` — every rule that compiles (215). Louder; expect more withheld files.
  - `"off"` — ML detector only.

**Your own detector.** By default the gate runs PII-Tracer through a `llama-server` it
installs and supervises itself. If you already run something else, point it at it and the
gate stops managing any process:

```jsonc
// a service: POST {"text": "..."} -> {"spans": [{"start", "end", "label", "score"}]}
"detector": { "mode": "http", "url": "http://127.0.0.1:8002/v1/scoring" }

// a script: text on stdin, same JSON on stdout
"detector": { "mode": "command", "command": "python3 ~/my_detector.py" }
```

Span offsets are clamped and labels validated before anything is trusted. The managed
detector's port is `detector.port` → `PI_PRIVACY_PORT` → `18080`.

`PI_PRIVACY_DIR` relocates all state (`~/.pi-privacy` by default: weights, binary, config).

</details>

## What it does not protect

- **Context Pi injects.** Memory, AGENTS.md and skills are sent as-is. Whatever you put in
  your agent's memory goes to the cloud.
- **Your disk.** The gate guards the way out, not the files on your machine.
- **What an image shows.** Images are never scanned: in tool results they are withheld
  whole ([Images in tool results](#images-in-tool-results)); images in your own messages
  are sent as is.
- **Paraphrase and computed values.** The detector finds PII spans, not meaning. If a
  question about a withheld file produces a *derived* answer ("the total minus tax" =
  a number the document never contains), no span classifier can catch it. `privacy_analyze`
  adds a verbatim-diff backstop for numbers quoted from the file, and the local model is
  told to quote, not compute — but a determined paraphrase is out of scope for v1.

Scanning costs time: about 0.35 ms per token in 1024-token windows. A large file adds a
second or two. [Measurements](https://github.com/AlexMold/pi-privacy-gate/blob/main/docs/detector-spike-report.md).

## Under the hood

The detector is [perplexity-ai/PII-Tracer](https://huggingface.co/perplexity-ai/PII-Tracer)
(MIT, 596M) — nine PII categories, local inference. The tokenizer, the two heads and the
BIOES Viterbi decoder are a pure-TypeScript port, verified byte-exact against the reference
client, so no Python is needed. Inspired by Perplexity's Hybrid Compute.

```bash
npm test           # 73 tests; detector tests skip without a running llama-server
npm run egress:proof   # replant 15 secrets and prove none escapes
```

MIT. Detector weights: MIT, same upstream.
