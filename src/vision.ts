/**
 * D-6 (tool-result-images): does the local model accept images, and what do we tell the user.
 * Vision support is read from the pi-ai registry `Model.input` (D008): no probe, no config key.
 */

import { isLocalModelValid, type PrivacyConfig } from "./config.ts";

/** The part of a pi-ai registry model this module reads. */
export interface ModelInputInfo {
  input?: readonly string[];
}

/** Registry lookup, e.g. `(p, m) => ctx.modelRegistry.find(p, m)`. */
export type FindModel = (provider: string, model: string) => ModelInputInfo | undefined;

export interface ImageNotice {
  level: "warning";
  text: string;
}

/** D008: true only when the registry model's `input` is an array that contains "image". */
export function supportsImages(model: ModelInputInfo | null | undefined): boolean {
  const input = model?.input;
  return Array.isArray(input) && input.includes("image");
}

/**
 * The notice for /privacy on and /privacy-status (D-6). Nothing when the config failed to load
 * (cfg undefined) or localModel is invalid (the D-2 warning already covers it), or when the
 * local model accepts images.
 */
export function imageNotice(cfg: PrivacyConfig | undefined, find: FindModel): ImageNotice | undefined {
  if (!cfg || !isLocalModelValid(cfg)) return undefined;
  const { provider, model } = cfg.localModel;
  const found = find(provider, model);
  if (!found) {
    return {
      level: "warning",
      text: `pi-privacy: local model ${provider}/${model} is not in the model registry — privacy_analyze cannot read images`,
    };
  }
  if (supportsImages(found)) return undefined;
  return {
    level: "warning",
    text: `pi-privacy: local model ${provider}/${model} does not accept images — images in tool results stay withheld, but privacy_analyze cannot read them`,
  };
}
