/**
 * tool_result gate (SPEC A-1/A-2/A-3/A-4, D-1, D-7): decides what a tool result puts into context.
 * Pure over its deps so it runs without Pi; extensions/index.ts builds the deps and delegates.
 */

import type { ImageContent, TextContent } from "@earendil-works/pi-ai";
import { imageMimesText, imagePlaceholderText, placeholderText, type GateDecision, type PrivacyGate } from "./gate.ts";
import type { PredictedSpan } from "./viterbi.ts";
import type { WithheldEntry } from "./store.ts";

export interface ToolResultEventLike {
  toolCallId: string;
  toolName: string;
  content: (TextContent | ImageContent)[];
}

export interface ToolResultDeps {
  /** A-3: the tool call or session is allowlisted (config loaded before this is computed) */
  allowed: boolean;
  /** D017 (claim D-7): true = privacy-router.json could not be loaded; required (D026) so no caller fails open by omission */
  configFailed: boolean;
  /** null = detector not installed or gate failed to start; text takes the detector_down path (D027) */
  gate: PrivacyGate | null;
  notify: (message: string, level: "info" | "warning" | "error") => void;
  put: (entry: Omit<WithheldEntry, "key" | "ts">) => string;
  /** R2 (D033): session-bound pseudonym mask for the redact branch; absent = default [REDACTED_category] (A-2) */
  mask?: (text: string, spans: PredictedSpan[]) => string;
}

/** replacement content for context, or undefined = the result enters context unchanged */
export type ToolResultReplacement = { content: TextContent[] } | undefined;

type Notify = ToolResultDeps["notify"];

/** D016 row: fixed text, nothing from the tool in it (D022: speaks about this call). */
export const D016_BLOCK = "[pi-privacy: tool result withheld — image result could not be processed, reason: image. This call stored nothing for privacy_analyze.]";
export const D016_NOTICE = "pi-privacy: tool result withheld (image: could not be processed, nothing stored by this call)";
/** D017 rows (claim D-7): fixed text, nothing from the tool in it (D022). */
export const D017_FAILED_BLOCK = "[pi-privacy: tool result withheld — the privacy gate failed while checking it. This call stored and sent nothing from it.]";
export const D017_FAILED_NOTICE = "pi-privacy: tool result withheld (gate error, nothing stored by this call)";
export const D017_CONFIG_BLOCK = "[pi-privacy: tool result withheld — privacy-router.json could not be loaded. Fix it (see /privacy-status) and rerun the tool. This call stored and sent nothing from it.]";
export const D017_CONFIG_NOTICE = "pi-privacy: tool result withheld (config could not be loaded, nothing stored by this call)";

/** D024: a notice never throws out of the hook; the returned block must not depend on ui.notify. */
function notifySafely(notify: Notify, message: string, level: "info" | "warning" | "error"): void {
  try { notify(message, level); } catch { /* D024: swallowed on purpose, the block is already decided */ }
}

/** D024: local stderr only; never throws (the message is built inside the try). */
function logSafely(build: () => string): void {
  try { console.error(build()); } catch { /* D024: swallowed on purpose */ }
}

/** Error text for a notice, computed before `put` so nothing after `put` can throw (D024). */
function errorText(e: unknown): string {
  try { return `${(e as Error).message}`; } catch { return "unknown error"; }
}

/** One fixed text block and one guarded `warning` notice (D016/D017 rows); never throws. */
function blocked(block: string, notice: string, notify: Notify): { content: TextContent[] } {
  notifySafely(notify, notice, "warning");
  return { content: [{ type: "text", text: block }] };
}

/** null-safe "is this element an image block" (delta step 3 and the catch path): never throws. */
function isImageElement(e: unknown): boolean {
  try { return typeof e === "object" && e !== null && (e as { type?: unknown }).type === "image"; } catch { return false; }
}

/** true when ≥1 element of `content` has `type` "image"; false for a non-array; never throws. */
export function hasImageElement(content: unknown): boolean {
  try { return Array.isArray(content) && content.some(isImageElement); } catch { return false; }
}

/**
 * Shape-only validation (D021, D023): text = string `text`; image = non-empty string `data` and
 * string `mimeType` (base64 not decoded, bytes not checked — named limit). Anything else is malformed.
 */
type ElementShape = "text" | "image" | "invalid_image" | "malformed";
function elementShape(e: unknown): ElementShape {
  if (typeof e !== "object" || e === null) return "malformed";
  const b = e as Record<string, unknown>;
  if (b.type === "text") return typeof b.text === "string" ? "text" : "malformed";
  if (b.type === "image") {
    return typeof b.data === "string" && b.data.length > 0 && typeof b.mimeType === "string" ? "image" : "invalid_image";
  }
  return "malformed";
}

/**
 * Fail-closed catch (D016, D017; claim D-7) around the extension's whole hook body: returns
 * `body()`'s result; when it throws, returns the D016 block if ≥1 element is an image, else the
 * D017 "gate failed" block, each with one guarded `warning` notice. Never throws itself.
 * Pi keeps the ORIGINAL content when a handler throws, so this block is the fail-closed path.
 */
export async function withFailClosed<R>(content: unknown, body: () => Promise<R>, notify: Notify): Promise<R | { content: TextContent[] }> {
  try {
    return await body();
  } catch (e) {
    if (hasImageElement(content)) {
      logSafely(() => `pi-privacy: image tool result blocked (D016): ${errorText(e)}`);
      return blocked(D016_BLOCK, D016_NOTICE, notify);
    }
    logSafely(() => `pi-privacy: tool result blocked, gate failed (D017): ${errorText(e)}`);
    return blocked(D017_FAILED_BLOCK, D017_FAILED_NOTICE, notify);
  }
}

/**
 * Evaluation order of the delta (first match wins; step 1, gate inactive, is the extension's):
 * 2 non-array content → D017 gate failed; 3 config failure without an image → D017 config row
 * (with an image → the image path, no allowlist match); 4 allowlist (A-3); 5 validation;
 * 6 image path (A-4) or text path (A-1/A-2/D-1).
 */
export async function handleToolResult(event: ToolResultEventLike, deps: ToolResultDeps): Promise<ToolResultReplacement> {
  const raw: unknown = event.content;
  if (!Array.isArray(raw)) return blocked(D017_FAILED_BLOCK, D017_FAILED_NOTICE, deps.notify);
  if (deps.configFailed && !hasImageElement(raw)) return blocked(D017_CONFIG_BLOCK, D017_CONFIG_NOTICE, deps.notify);
  if (deps.allowed && !deps.configFailed) return undefined; // a load failure matches no allowlist entry

  // Validation before any `put` (D016, D021, D023), no reliance on a throw: an invalid image block,
  // or a malformed element next to an image, gets the D016 row; a malformed element with no image
  // block gets the D017 "gate failed" row (shape allowlist: future Pi content types block).
  const shapes = (raw as unknown[]).map(elementShape);
  const anyImage = shapes.some((s) => s === "image" || s === "invalid_image");
  if (anyImage && shapes.some((s) => s === "invalid_image" || s === "malformed")) {
    return blocked(D016_BLOCK, D016_NOTICE, deps.notify);
  }
  if (!anyImage && shapes.includes("malformed")) return blocked(D017_FAILED_BLOCK, D017_FAILED_NOTICE, deps.notify);

  const textBlocks = event.content.filter((b): b is TextContent => b.type === "text");
  const full = textBlocks.map((b) => b.text).join("\n");

  // A-4: any image block withholds the whole result, after the allowlist (D006) and before
  // the detector (D007, D011): no scan of the image or the text, the gate may be null or down.
  const images = event.content.filter((b): b is ImageContent => b.type === "image");
  if (images.length > 0) {
    const mimeTypes = images.map((i) => i.mimeType);
    const notice = `pi-privacy: tool result withheld (image: ${images.length}, ${imageMimesText(mimeTypes)})`;
    const key = deps.put({ toolCallId: event.toolCallId, toolName: event.toolName, content: full, images, categories: ["image"] });
    // D024: nothing below may throw — guarded notice, pure placeholder over validated strings
    notifySafely(deps.notify, notice, "info");
    return { content: [{ type: "text", text: imagePlaceholderText(key, mimeTypes, full.length) }] };
  }

  if (textBlocks.length === 0) return undefined;

  /** D-1 detector_down path: fail-closed — store locally and withhold instead of leaking. */
  const detectorDown = (reason: string): { content: TextContent[] } => {
    const key = deps.put({ toolCallId: event.toolCallId, toolName: event.toolName, content: full, categories: ["detector_down"] });
    // D024: nothing below may throw — guarded notice, pure placeholder
    notifySafely(deps.notify, `pi-privacy: detector unavailable (${reason}) — tool result withheld (key ${key})`, "warning");
    return { content: [{ type: "text", text: placeholderText(key, full.length, ["detector_down"]) }] };
  };

  // D027 (claim D-1): a null gate (detector not installed, or the gate failed to start) counts as
  // unavailable; both causes arrive here as `gate: null`, so the handler does not tell them apart.
  const g = deps.gate;
  if (!g) return detectorDown("gate unavailable");

  let decision: GateDecision;
  try {
    decision = await g.decide(full); // retries internally (D-1)
  } catch (e) {
    return detectorDown(errorText(e)); // detector down after retries; reason computed before `put` (D024)
  }

  if (decision.action === "pass") return undefined;

  if (decision.action === "withhold") {
    const notice = `pi-privacy: tool result withheld (${decision.categories.join(", ")})`; // before `put` (D024)
    const key = deps.put({
      toolCallId: event.toolCallId,
      toolName: event.toolName,
      content: full,
      categories: decision.categories,
    });
    notifySafely(deps.notify, notice, "info");
    return { content: [{ type: "text", text: placeholderText(key, full.length, decision.categories) }] };
  }

  notifySafely(deps.notify, `pi-privacy: ${decision.spans.length} PII span(s) redacted`, "info");
  // R2: re-mask from the confident spans with the session pseudonymizer when injected;
  // never read another session's cached masked string (default keeps decision.masked)
  return { content: [{ type: "text", text: deps.mask ? deps.mask(full, decision.spans) : decision.masked! }] };
}
