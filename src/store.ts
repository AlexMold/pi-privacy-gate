/**
 * Session-scoped side store for withheld tool results (SPEC A-1, A-4).
 * Content never enters the conversation context; privacy_analyze (M3) reads it here.
 */

import { createHash } from "node:crypto";
import type { ImageContent } from "@earendil-works/pi-ai";

export interface WithheldEntry {
  key: string;
  toolCallId: string;
  toolName: string;
  /** text view: text blocks joined by "\n" (used by analyze and diffMask) */
  content: string;
  /** image blocks of the withheld result (A-4); absent for text-only entries */
  images?: ImageContent[];
  categories: string[];
  ts: number;
}

/** default bound: total base64 `data` characters of stored images per session (D012) */
export const DEFAULT_IMAGE_BOUND = 67_108_864;

const entries = new Map<string, WithheldEntry>();
let imageBound = DEFAULT_IMAGE_BOUND;

function imageChars(e: WithheldEntry): number {
  return e.images ? e.images.reduce((n, i) => n + i.data.length, 0) : 0;
}

function keyOf(entry: Pick<WithheldEntry, "content" | "images">): string {
  const h = createHash("sha256").update(entry.content);
  // text-only entries keep sha256(content): existing keys are unchanged
  for (const img of entry.images ?? []) h.update(img.mimeType).update(img.data);
  return h.digest("hex").slice(0, 16);
}

export function put(entry: Omit<WithheldEntry, "key" | "ts">): string {
  const key = keyOf(entry);
  entries.delete(key); // replace = delete + set: the entry becomes the newest, counted once
  entries.set(key, { ...entry, key, ts: Date.now() });
  // evict the oldest image-holding entries (Map insertion order), never the one just put
  let total = 0;
  for (const e of entries.values()) total += imageChars(e);
  for (const e of [...entries.values()]) {
    if (total <= imageBound) break;
    if (e.key === key || imageChars(e) === 0) continue;
    total -= imageChars(e);
    entries.delete(e.key);
  }
  return key;
}

export function get(key: string): WithheldEntry | undefined {
  return entries.get(key);
}

export function list(): WithheldEntry[] {
  return [...entries.values()];
}

/** set the per-session image bound in base64 characters (tests use small values) */
export function setImageBound(chars: number): void {
  imageBound = chars;
}

/** test isolation: empty the store and restore the default bound */
export function clearStore(): void {
  entries.clear();
  imageBound = DEFAULT_IMAGE_BOUND;
}
