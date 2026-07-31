/**
 * Actus Rect - Contextual chat.
 *
 * Transforms a case context + conversation history into a single Gemini call
 * and returns the assistant message. Falls back to a deterministic reply that
 * still reflects the user's question when the AI is unavailable.
 */

import { generateText, isAIEnabled } from "./provider.js";
import { PROMPT_CHAT, SYSTEM_CORE, type CasePromptContext } from "./prompts.js";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatReply {
  content: string;
  usedFallback: boolean;
  error?: string;
}

export async function replyToChat(
  ctx: CasePromptContext,
  history: ChatTurn[],
  userMessage: string,
  focusedPhase: number | null,
): Promise<ChatReply> {
  const fallbackReply = (): string => {
    const phaseText = focusedPhase ? ` relacionada à Fase ${focusedPhase}` : "";
    return `Recebi sua solicitação${phaseText}: "${userMessage}".\n\nO motor de IA do Actus Rect está em modo de contingência no momento. Enquanto a chave não é restaurada, recomendo:\n1. Confirmar a existência do lastro documental nos autos declarados.\n2. Reavaliar as conclusões da Fase 1 antes de decidir.\n3. Reenviar esta pergunta após reativar o motor para obter a análise plena.`;
  };

  if (!isAIEnabled()) {
    return { content: fallbackReply(), usedFallback: true, error: "GEMINI_API_KEY not configured" };
  }

  const transcript = history
    .slice(-8)
    .map((m) => `${m.role === "user" ? "OPERADOR" : "ACTUS RECT"}: ${m.content}`)
    .join("\n");

  const prompt = `${PROMPT_CHAT(ctx, focusedPhase)}

HISTÓRICO RECENTE:
${transcript || "(sem histórico)"}

NOVA MENSAGEM DO OPERADOR:
${userMessage}

RESPONDA:`;

  try {
    const text = await generateText(prompt, {
      system: SYSTEM_CORE,
      temperature: 0.35,
      maxOutputTokens: 900,
    });
    return { content: text.trim() || fallbackReply(), usedFallback: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.warn("[chat] Gemini reply failed, serving fallback:", msg);
    return { content: fallbackReply(), usedFallback: true, error: msg };
  }
}
