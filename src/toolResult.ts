/**
 * tool_result gate (SPEC A-1/A-2/A-3/A-4, D-1): decides what a tool result puts into context.
 * Pure over its deps so it runs without Pi; extensions/index.ts builds the deps and delegates.
 */

import type { ImageContent, TextContent } from "@earendil-works/pi-ai";
import { imageMimesText, imagePlaceholderText, placeholderText, type GateDecision, type PrivacyGate } from "./gate.ts";
import type { WithheldEntry } from "./store.ts";

export interface ToolResultEventLike {
  toolCallId: string;
  toolName: string;
  content: (TextContent | ImageContent)[];
}

export interface ToolResultDeps {
  /** A-3: the tool call or session is allowlisted (config loaded before this is computed) */
  allowed: boolean;
  /** null = detector not installed or gate unavailable */
  gate: PrivacyGate | null;
  notify: (message: string, level: "info" | "warning" | "error") => void;
  put: (entry: Omit<WithheldEntry, "key" | "ts">) => string;
}

/** replacement content for context, or undefined = the result enters context unchanged */
export type ToolResultReplacement = { content: TextContent[] } | undefined;

type Notify = ToolResultDeps["notify"];

/** D016 row: fixed text, nothing from the tool in it (D022: speaks about this call). */
export const D016_BLOCK = "[pi-privacy: tool result withheld — image result could not be processed, reason: image. This call stored nothing for privacy_analyze.]";
export const D016_NOTICE = "pi-privacy: tool result withheld (image: could not be processed, nothing stored by this call)";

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
 * D016 catch (DT-2) around the extension's whole hook body: returns `body()`'s result; when it
 * throws and ≥1 element is an image, returns the D016 block with one guarded `warning` notice.
 * Pi keeps the ORIGINAL content when a handler throws, so this block is the fail-closed path.
 */
export async function withFailClosed<R>(content: unknown, body: () => Promise<R>, notify: Notify): Promise<R | { content: TextContent[] }> {
  try {
    return await body();
  } catch (e) {
    // no image element: rethrown unchanged, pre-change behaviour; DT-3 adds the D017 rows here
    if (!hasImageElement(content)) throw e;
    logSafely(() => `pi-privacy: image tool result blocked (D016): ${errorText(e)}`);
    notifySafely(notify, D016_NOTICE, "warning");
    return { content: [{ type: "text", text: D016_BLOCK }] };
  }
}

export async function handleToolResult(event: ToolResultEventLike, deps: ToolResultDeps): Promise<ToolResultReplacement> {
  if (deps.allowed) return undefined;

  // Validation before any `put` (D016, D021), no reliance on a throw: an invalid image block, or
  // a malformed element next to an image, blocks the whole result with the fixed D016 row.
  const elements = event.content as unknown[];
  const shapes = elements.map(elementShape);
  const anyImage = shapes.some((s) => s === "image" || s === "invalid_image");
  if (anyImage && shapes.some((s) => s === "invalid_image" || s === "malformed")) {
    notifySafely(deps.notify, D016_NOTICE, "warning");
    return { content: [{ type: "text", text: D016_BLOCK }] };
  }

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

  const g = deps.gate;
  if (!g) return undefined;
  if (textBlocks.length === 0) return undefined;

  let decision: GateDecision;
  try {
    decision = await g.decide(full); // retries internally (D-1)
  } catch (e) {
    // detector down after retries: fail-closed — withhold instead of leaking
    const reason = errorText(e); // before `put` (D024)
    const key = deps.put({ toolCallId: event.toolCallId, toolName: event.toolName, content: full, categories: ["detector_down"] });
    notifySafely(deps.notify, `pi-privacy: detector unavailable (${reason}) — tool result withheld (key ${key})`, "warning");
    return { content: [{ type: "text", text: placeholderText(key, full.length, ["detector_down"]) }] };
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
  return { content: [{ type: "text", text: decision.masked! }] };
}
