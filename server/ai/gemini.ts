/**
 * Actus Rect - Gemini client (server-side only).
 *
 * Exposes a minimal, typed facade over @google/genai so the rest of the
 * application never touches the underlying SDK directly. The API key is
 * read from the GEMINI_API_KEY environment variable and never leaves the
 * server process.
 */

import { GoogleGenAI, Type } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let cached: GoogleGenAI | null = null;

export function isAIEnabled(): boolean {
  return !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function client(): GoogleGenAI {
  if (!isAIEnabled()) {
    throw new AIUnavailableError("GEMINI_API_KEY is not configured");
  }
  if (!cached) {
    cached = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });
  }
  return cached;
}

export class AIUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AIUnavailableError";
  }
}

export interface GenerateTextOptions {
  system?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GenerateJsonOptions<T> extends GenerateTextOptions {
  schema: unknown;
  fallback: () => T;
}

/**
 * Plain-text generation. Throws AIUnavailableError when the key is missing or
 * when the underlying call fails — callers should catch and render a fallback.
 */
export async function generateText(prompt: string, opts: GenerateTextOptions = {}): Promise<string> {
  const ai = client();
  try {
    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction: opts.system,
        temperature: opts.temperature ?? 0.35,
        maxOutputTokens: opts.maxOutputTokens,
      },
    });
    return extractText(res);
  } catch (err) {
    throw wrap(err);
  }
}

/**
 * JSON-constrained generation. Always resolves — on any failure (network,
 * quota, parse) the provided `fallback()` is invoked and its return value is
 * served so the UI never deadlocks.
 */
export async function generateJSON<T>(prompt: string, opts: GenerateJsonOptions<T>): Promise<{ data: T; usedFallback: boolean; error?: string }> {
  if (!isAIEnabled()) {
    return { data: opts.fallback(), usedFallback: true, error: "GEMINI_API_KEY not configured" };
  }
  try {
    const ai = client();
    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction: opts.system,
        temperature: opts.temperature ?? 0.25,
        maxOutputTokens: opts.maxOutputTokens,
        responseMimeType: "application/json",
        responseSchema: opts.schema as any,
      },
    });
    const text = extractText(res);
    const parsed = JSON.parse(text) as T;
    return { data: parsed, usedFallback: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.warn("[gemini] JSON generation failed, serving fallback:", msg);
    return { data: opts.fallback(), usedFallback: true, error: msg };
  }
}

function extractText(res: GenerateContentResponse): string {
  const direct = (res as any).text;
  if (typeof direct === "string" && direct.length) return direct;
  const parts = res.candidates?.[0]?.content?.parts ?? [];
  return parts.map((p: any) => p.text ?? "").join("");
}

function wrap(err: unknown): Error {
  if (err instanceof Error) return err;
  return new Error(String(err));
}

export { Type };
