/**
 * Actus Rect - Evidence pipeline orchestrator.
 *
 * Centralizes the 5 phases of the Actus Rect pipeline. Each function takes a
 * prompt context (case + prior phases) and returns the shape the UI expects,
 * together with a `usedFallback` flag so callers can surface contingency
 * banners to the operator.
 */

import { generateJSON, generateText, isAIEnabled } from "./provider.js";
import {
  PROMPT_PHASE_1,
  PROMPT_PHASE_2,
  PROMPT_PHASE_3,
  PROMPT_PHASE_4,
  PROMPT_PHASE_5,
  SYSTEM_CORE,
  type CasePromptContext,
} from "./prompts.js";
import {
  phase1Schema,
  phase2Schema,
  phase4Schema,
  phase5Schema,
  type Phase1Response,
  type Phase2Response,
  type Phase4Response,
  type Phase5Response,
} from "./schemas.js";
import {
  fallbackPhase1,
  fallbackPhase2,
  fallbackPhase3,
  fallbackPhase4,
  fallbackPhase5,
} from "./fallbacks.js";

export interface PhaseResult<T> {
  data: T;
  usedFallback: boolean;
  error?: string;
}

export async function runPhase1(ctx: CasePromptContext): Promise<PhaseResult<Phase1Response>> {
  return generateJSON<Phase1Response>(PROMPT_PHASE_1(ctx), {
    system: SYSTEM_CORE,
    schema: phase1Schema,
    fallback: () => fallbackPhase1(ctx),
    temperature: 0.2,
  });
}

export async function runPhase2(ctx: CasePromptContext): Promise<PhaseResult<Phase2Response>> {
  return generateJSON<Phase2Response>(PROMPT_PHASE_2(ctx), {
    system: SYSTEM_CORE,
    schema: phase2Schema,
    fallback: () => fallbackPhase2(ctx),
    temperature: 0.25,
  });
}

export interface Phase3Payload {
  rawText: string;
  summary: { phase: 3; status: "completed"; riskLevel: "low" | "medium"; canAdvance: boolean; recommendation: string };
}

export async function runPhase3(ctx: CasePromptContext): Promise<PhaseResult<Phase3Payload>> {
  const fallback = (): Phase3Payload => ({
    rawText: fallbackPhase3(ctx),
    summary: {
      phase: 3,
      status: "completed",
      riskLevel: "medium",
      canAdvance: true,
      recommendation: "Minuta em contingência. Reexecute com IA habilitada para redação completa.",
    },
  });
  if (!isAIEnabled()) {
    return { data: fallback(), usedFallback: true, error: "GEMINI_API_KEY not configured" };
  }
  try {
    const rawText = await generateText(PROMPT_PHASE_3(ctx), {
      system: SYSTEM_CORE,
      temperature: 0.3,
      maxOutputTokens: 3000,
    });
    return {
      data: {
        rawText: rawText.trim(),
        summary: {
          phase: 3,
          status: "completed",
          riskLevel: "low",
          canAdvance: true,
          recommendation: "Minuta base redigida. Siga para blindagem técnica.",
        },
      },
      usedFallback: false,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.warn("[pipeline] phase 3 failed, serving fallback:", msg);
    return { data: fallback(), usedFallback: true, error: msg };
  }
}

export async function runPhase4(ctx: CasePromptContext): Promise<PhaseResult<Phase4Response>> {
  return generateJSON<Phase4Response>(PROMPT_PHASE_4(ctx), {
    system: SYSTEM_CORE,
    schema: phase4Schema,
    fallback: () => fallbackPhase4(ctx),
    temperature: 0.2,
  });
}

export async function runPhase5(ctx: CasePromptContext): Promise<PhaseResult<Phase5Response>> {
  return generateJSON<Phase5Response>(PROMPT_PHASE_5(ctx), {
    system: SYSTEM_CORE,
    schema: phase5Schema,
    fallback: () => fallbackPhase5(ctx),
    temperature: 0.2,
  });
}
