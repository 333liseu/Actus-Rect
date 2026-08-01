import { useCallback, useEffect, useMemo, useState } from "react";
import { api, type PhaseOutputRecord } from "../api/client";
import { useAppStore } from "../store";

export interface ParsedPhaseData<TExec = any, TTech = any> {
  exec: TExec | null;
  tech: TTech | null;
  rawText: string | null;
  approved: boolean;
  usedFallback: boolean;
  error: string | null;
  updatedAt: string | null;
}

function parse(raw: PhaseOutputRecord | null | undefined): ParsedPhaseData | null {
  if (!raw) return null;
  const exec = safeParse(raw.executivePanelJson);
  const tech = safeParse(raw.technicalRecordJson);
  return {
    exec,
    tech,
    rawText: raw.rawText,
    approved: raw.approved,
    usedFallback: !!(exec && exec.usedFallback),
    error: exec?.error ?? null,
    updatedAt: raw.updatedAt,
  };
}

function safeParse(raw: string | null | undefined): any | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function usePhaseData(caseId: string | undefined, phase: number) {
  const { activeCase, loadCase, pushToast } = useAppStore();
  const [data, setData] = useState<ParsedPhaseData | null>(null);
  const [running, setRunning] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [approving, setApproving] = useState(false);

  const syncFromCase = useCallback(
    (active = activeCase) => {
      if (!active) return;
      const output = active.phaseOutputs?.find((p) => p.phaseNumber === phase);
      setData(parse(output ?? null));
    },
    [activeCase, phase],
  );

  useEffect(() => {
    syncFromCase();
  }, [syncFromCase]);

  useEffect(() => {
    if (caseId && activeCase?.id !== caseId) {
      loadCase(caseId);
    }
  }, [caseId, activeCase?.id, loadCase]);

  const run = useCallback(async () => {
    if (!caseId) return null;
    setRunning(true);
    try {
      const output = await api.runPhase(caseId, phase);
      const parsed = parse(output);
      setData(parsed);
      const fresh = await loadCase(caseId);
      if (parsed?.usedFallback) {
        pushToast({
          tone: "warning",
          title: "Conteúdo de demonstração",
          message:
            "Esta etapa foi preenchida com um exemplo, porque não há provedor de IA " +
            "configurado. Não use como análise deste processo.",
        });
      } else {
        pushToast({ tone: "success", title: "Etapa concluída" });
      }
      return fresh ?? activeCase;
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível concluir esta etapa",
        message: e?.message
          ? `${e.message} O processo continua como estava; nada foi alterado.`
          : "O processo continua como estava. Tente novamente em instantes.",
      });
      return null;
    } finally {
      setRunning(false);
    }
  }, [caseId, phase, loadCase, pushToast, activeCase]);

  const regenerate = useCallback(async () => {
    if (!caseId) return null;
    setRegenerating(true);
    try {
      const output = await api.regeneratePhase(caseId, phase);
      const parsed = parse(output);
      setData(parsed);
      await loadCase(caseId);
      pushToast({ tone: "info", title: `Fase ${phase} regenerada` });
    } catch (e: any) {
      pushToast({ tone: "error", title: `Falha ao regenerar`, message: e?.message });
    } finally {
      setRegenerating(false);
    }
  }, [caseId, phase, loadCase, pushToast]);

  const approve = useCallback(async () => {
    if (!caseId) return;
    setApproving(true);
    try {
      await api.approvePhase(caseId, phase);
      await loadCase(caseId);
      pushToast({ tone: "success", title: `Fase ${phase} aprovada` });
    } catch (e: any) {
      pushToast({ tone: "error", title: "Falha ao aprovar", message: e?.message });
    } finally {
      setApproving(false);
    }
  }, [caseId, phase, loadCase, pushToast]);

  return useMemo(
    () => ({
      data,
      running,
      regenerating,
      approving,
      run,
      regenerate,
      approve,
    }),
    [data, running, regenerating, approving, run, regenerate, approve],
  );
}
