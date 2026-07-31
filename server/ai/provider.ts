/**
 * Actus Rect - seletor de provedor de IA (server-side only).
 *
 * Fachada única sobre os adaptadores disponíveis. O restante do servidor
 * importa daqui e nunca do adaptador concreto.
 *
 *   AI_PROVIDER=claude-cli   → Claude Code local, consumo pela assinatura
 *   AI_PROVIDER=gemini       → API do Google, consumo por chave paga
 *
 * Sem AI_PROVIDER definido, escolhe automaticamente: usa Gemini se houver
 * GEMINI_API_KEY; senão tenta o Claude CLI; senão desliga a IA e o app segue
 * servindo os fallbacks determinísticos de `fallbacks.ts`.
 */

import * as gemini from "./gemini.js";
import * as claudeCli from "./claude-cli.js";

export type ProviderId = "gemini" | "claude-cli" | "none";

function escolher(): ProviderId {
  const forcado = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  if (forcado === "gemini") return "gemini";
  if (forcado === "claude-cli" || forcado === "claude") return "claude-cli";
  if (forcado && forcado !== "auto") {
    // eslint-disable-next-line no-console
    console.warn(`[ai] AI_PROVIDER="${forcado}" desconhecido — usando detecção automática`);
  }
  if (gemini.isAIEnabled()) return "gemini";
  if (claudeCli.isAIEnabled()) return "claude-cli";
  return "none";
}

let cached: ProviderId | null = null;

export function providerId(): ProviderId {
  if (cached === null) cached = escolher();
  return cached;
}

/** Rótulo legível para logs e para a rota /api/system/status. */
export function providerLabel(): string {
  switch (providerId()) {
    case "gemini":
      return `Gemini (${process.env.GEMINI_MODEL || "gemini-2.5-flash"}) · API`;
    case "claude-cli":
      return `Claude Code (${claudeCli.MODEL_NAME}) · assinatura local`;
    default:
      return "desativada — servindo conteúdo de demonstração";
  }
}

export function isAIEnabled(): boolean {
  return providerId() !== "none";
}

export async function generateText(
  prompt: string,
  opts: gemini.GenerateTextOptions = {},
): Promise<string> {
  const p = providerId();
  if (p === "gemini") return gemini.generateText(prompt, opts);
  if (p === "claude-cli") return claudeCli.generateText(prompt, opts);
  throw new claudeCli.AIUnavailableError("nenhum provedor de IA configurado");
}

export async function generateJSON<T>(
  prompt: string,
  opts: gemini.GenerateJsonOptions<T>,
): Promise<{ data: T; usedFallback: boolean; error?: string }> {
  const p = providerId();
  if (p === "gemini") return gemini.generateJSON<T>(prompt, opts);
  if (p === "claude-cli") return claudeCli.generateJSON<T>(prompt, opts);
  return { data: opts.fallback(), usedFallback: true, error: "nenhum provedor de IA configurado" };
}

export const AIUnavailableError = claudeCli.AIUnavailableError;
export type { GenerateTextOptions, GenerateJsonOptions } from "./gemini.js";
