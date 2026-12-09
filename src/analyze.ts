/**
 * privacy_analyze core (SPEC D-3): run a question against withheld content on the
 * LOCAL model, then re-scan the answer and redact PII before it can enter context.
 * DI-friendly for unit tests: complete/rescan injected.
 */

import type { ImageContent, TextContent } from "@earendil-works/pi-ai";
import { get } from "./store.ts";

export interface LocalModelRef {
  provider: string;
  model: string;
}

/** `images` is set only for a withheld entry with images, after the resolver said "yes" (D-6). */
export type LocalCompleteFn = (modelRef: LocalModelRef, systemPrompt: string, userPrompt: string, images?: ImageContent[]) => Promise<string>;
export type RescanFn = (text: string) => Promise<string>;
/** D-6: does the configured local model accept images ("not_found": not in the model registry). */
export type ImageSupport = "yes" | "no" | "not_found";
export type ResolveImageSupportFn = () => Promise<ImageSupport>;

/**
 * D-6: the local user message. With at least one image: a text block, then the images;
 * otherwise the plain string (the pre-image form, so text-only analyze is unchanged).
 */
export function buildAnalyzeMessage(userPrompt: string, images?: ImageContent[]): string | (TextContent | ImageContent)[] {
  if (!images || images.length === 0) return userPrompt;
  return [{ type: "text", text: userPrompt }, ...images];
}

/** Interim local-model resolution; privacy-router.json wiring lands in M4. */
export function localModelFromEnv(): LocalModelRef {
  return {
    provider: process.env.PI_PRIVACY_LOCAL_PROVIDER ?? "ollama",
    model: process.env.PI_PRIVACY_LOCAL_MODEL ?? "qwen2.5:3b",
  };
}

export const ANALYZE_SYSTEM_PROMPT = [
  "You answer questions about a private document shown below.",
  "Answer factually and concisely from the document only.",
  "Never invent data that is not in the document.",
  "Quote values from the document exactly as written; do not compute derived values.",
].join("\n");

const NUM_RUN_RE = /[0-9][0-9.,$\s-]*[0-9]/g;
const MIN_NUM_RUN = 4;

/**
 * Layer-1 backstop for privacy_analyze answers (Scott's paraphrase gap): mask
 * literal numeric runs from the answer that also appear in the withheld source.
 * Covers what the span classifier misses (amounts, plain numbers). Does NOT
 * catch computed values absent from the source - that is a known limit, not a bug.
 */
export function diffMask(answer: string, doc: string): string {
  return answer.replace(NUM_RUN_RE, (run) =>
    run.length >= MIN_NUM_RUN && doc.includes(run) ? "[REDACTED_verbatim]" : run,
  );
}

export async function analyzeWithheld(
  fileRef: string,
  question: string,
  complete: LocalCompleteFn,
  rescan: RescanFn,
  modelRef: LocalModelRef = localModelFromEnv(),
  // no resolver = image support unknown → treated as "no" (fail-closed, D005); text-only entries never call it
  resolveImageSupport: ResolveImageSupportFn = async () => "no",
): Promise<{ content: string; isError?: boolean }> {
  const entry = get(fileRef);
  if (!entry) {
    return { content: `pi-privacy: no withheld content with key "${fileRef}". Ask the user for the correct key.`, isError: true };
  }
  const images = entry.images && entry.images.length > 0 ? entry.images : undefined;
  if (images) {
    // D-6: images go only to a local model whose registry input contains "image"; a resolver
    // exception propagates to the caller (the extension's fail-closed catch), nothing is sent
    const support = await resolveImageSupport();
    const label = `${modelRef.provider}/${modelRef.model}`;
    if (support === "not_found") {
      return { content: `pi-privacy: local analysis failed: local model ${label} not found in the model registry. The private content was NOT sent anywhere.`, isError: true };
    }
    if (support !== "yes") {
      return { content: `pi-privacy: local model ${label} does not accept images; this withheld result holds ${images.length} image(s) and cannot be analyzed locally. Nothing was sent anywhere.`, isError: true };
    }
  }
  const answer = await complete(
    modelRef,
    ANALYZE_SYSTEM_PROMPT,
    `Private document:\n\n${entry.content}\n\nQuestion: ${question}`,
    images,
  );
  try {
    const masked = await rescan(answer);
    return { content: diffMask(masked, entry.content) };
  } catch (e) {
    // D-3 fail-closed: an unverified answer must not enter context
    return { content: `pi-privacy: could not verify the answer for PII (${(e as Error).message}); answer withheld.`, isError: true };
  }
}
