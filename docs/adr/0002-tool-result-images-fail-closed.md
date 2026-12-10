# 0002. Withhold images in tool results and fail the tool_result hook closed

Date: 2026-12-10

## Context
Pi sends tool results to the cloud provider. Before this change the privacy gate scanned only
text: an image block (screenshot, rendered page) went to the cloud unscanned and without notice.
Pi's extension runner also fails open: if a `tool_result` handler throws, or returns nothing,
the original content is sent. A local detector cannot read images, and the local model may be
text-only.

## Decision
- Every image block in a tool result is withheld while the gate is active, independent of the
  detector (D001, D006, D007). The content goes to an in-memory side-store; the context gets a
  fixed placeholder with only allowlisted MIME names (D013, D019). `privacy_analyze` reads the
  images only through a local model whose `input` includes `"image"`, otherwise it refuses (D003,
  D005, D008, D029).
- The whole `tool_result` hook fails closed: an exception, malformed content, an unloadable
  config or a null gate blocks or withholds the result with a fixed text (D016, D017, D024,
  D025, D027; claim D-7). No rollback: nothing in the hook may throw after the store write.
- Side-store keys for image entries are domain-separated and length-prefixed; text-only keys
  are unchanged (D031).
- Rejected: scanning images by OCR or a vision detector (no local detector, D011); per-call
  rollback of the store (concurrency edges, D024 supersedes D020).

## Consequences
- Easier: no image reaches the cloud without the user knowing; a gate bug blocks instead of leaking.
- Harder: before /privacy-setup every text tool result is withheld while privacy/auto is on
  (D027); screenshot tools need `/privacy-allow session:` to pass images.
- Watch: images in user messages are still not withheld (D002 scope); the `context` hook still
  passes text with a null gate; manual runs with a real image-capable model never ran (D030);
  store memory is unbounded for text and a single oversized image. See docs/known-debt.md.
