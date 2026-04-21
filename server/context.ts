/**
 * Helpers that hydrate a CasePromptContext from the database.
 */

import type { Case, CaseFile, PhaseOutput } from "@prisma/client";
import type { CasePromptContext } from "./ai/prompts.js";

export interface CaseWithRelations extends Case {
  files?: CaseFile[];
  phaseOutputs?: PhaseOutput[];
}

export function buildContext(c: CaseWithRelations, priorPhases?: number[]): CasePromptContext {
  const allowed = priorPhases ?? [1, 2, 3, 4, 5];
  const priors = (c.phaseOutputs ?? [])
    .filter((p) => allowed.includes(p.phaseNumber))
    .sort((a, b) => a.phaseNumber - b.phaseNumber)
    .map((p) => ({
      phase: p.phaseNumber,
      executivePanelJson: p.executivePanelJson,
      technicalRecordJson: p.technicalRecordJson,
      rawText: p.rawText,
    }));

  return {
    processNumber: c.processNumber,
    court: c.court,
    district: c.district,
    caseClass: c.caseClass,
    plaintiff: c.plaintiff,
    defendant: c.defendant,
    caseValue: c.caseValue,
    summary: c.summary,
    files: (c.files ?? []).map((f) => ({ name: f.name, type: f.type })),
    priorPhases: priors,
  };
}
