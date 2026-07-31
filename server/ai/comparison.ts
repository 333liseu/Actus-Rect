/**
 * Actus Rect - Sentence comparison.
 *
 * Asks Gemini to compare two sentences over the same controversy and returns a
 * structured report. Always resolves thanks to a deterministic fallback.
 */

import { generateJSON } from "./provider.js";
import { PROMPT_COMPARISON, SYSTEM_CORE } from "./prompts.js";
import { comparisonSchema, type ComparisonResponse } from "./schemas.js";
import { fallbackComparison } from "./fallbacks.js";

export async function compareSentences(textA: string, textB: string) {
  return generateJSON<ComparisonResponse>(PROMPT_COMPARISON(textA, textB), {
    system: SYSTEM_CORE,
    schema: comparisonSchema,
    fallback: fallbackComparison,
    temperature: 0.2,
    maxOutputTokens: 2000,
  });
}
