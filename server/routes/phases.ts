import { Router } from "express";
import { prisma } from "../prisma.js";
import { buildContext } from "../context.js";
import { runPhase1, runPhase2, runPhase3, runPhase4, runPhase5 } from "../ai/pipeline.js";

export const phasesRouter = Router();

async function loadCaseOr404(id: string) {
  const c = await prisma.case.findUnique({
    where: { id },
    include: { files: true, phaseOutputs: true },
  });
  return c;
}

async function persistPhaseOutput(
  caseId: string,
  phaseNumber: number,
  executivePanel: unknown,
  technicalRecord: unknown,
  rawText: string | null,
  usedFallback: boolean,
  error: string | undefined,
) {
  const executivePanelJson = JSON.stringify({ ...(executivePanel as object), usedFallback, error: error ?? null });
  const technicalRecordJson = JSON.stringify(technicalRecord ?? {});
  return prisma.phaseOutput.upsert({
    where: { caseId_phaseNumber: { caseId, phaseNumber } },
    update: {
      executivePanelJson,
      technicalRecordJson,
      rawText: rawText ?? null,
      approved: false,
    },
    create: {
      caseId,
      phaseNumber,
      executivePanelJson,
      technicalRecordJson,
      rawText: rawText ?? null,
      approved: false,
    },
  });
}

async function advanceCurrentPhase(caseId: string, phaseNumber: number) {
  const c = await prisma.case.findUnique({ where: { id: caseId } });
  if (!c) return;
  if (phaseNumber > c.currentPhase) {
    await prisma.case.update({ where: { id: caseId }, data: { currentPhase: phaseNumber } });
  }
}

async function runPhaseByNumber(caseId: string, phaseNumber: number) {
  const c = await loadCaseOr404(caseId);
  if (!c) return { error: "Case not found" as const, status: 404 };
  const ctx = buildContext(c);

  switch (phaseNumber) {
    case 1: {
      const r = await runPhase1(ctx);
      const phaseOutput = await persistPhaseOutput(
        caseId,
        1,
        r.data.executivePanel,
        r.data.technicalRecord,
        null,
        r.usedFallback,
        r.error,
      );
      await prisma.case.update({
        where: { id: caseId },
        data: {
          riskLevel: r.data.executivePanel.riskLevel,
          maturityLevel: r.data.executivePanel.maturityLevel,
        },
      });
      await advanceCurrentPhase(caseId, 1);
      return { phaseOutput, usedFallback: r.usedFallback };
    }
    case 2: {
      const r = await runPhase2(ctx);
      const phaseOutput = await persistPhaseOutput(
        caseId,
        2,
        r.data.executivePanel,
        r.data.technicalRecord,
        null,
        r.usedFallback,
        r.error,
      );
      await advanceCurrentPhase(caseId, 2);
      return { phaseOutput, usedFallback: r.usedFallback };
    }
    case 3: {
      const r = await runPhase3(ctx);
      const phaseOutput = await persistPhaseOutput(
        caseId,
        3,
        r.data.summary,
        {},
        r.data.rawText,
        r.usedFallback,
        r.error,
      );
      await advanceCurrentPhase(caseId, 3);
      return { phaseOutput, usedFallback: r.usedFallback };
    }
    case 4: {
      const r = await runPhase4(ctx);
      const phaseOutput = await persistPhaseOutput(
        caseId,
        4,
        r.data.executivePanel,
        r.data.technicalRecord,
        null,
        r.usedFallback,
        r.error,
      );
      await advanceCurrentPhase(caseId, 4);
      return { phaseOutput, usedFallback: r.usedFallback };
    }
    case 5: {
      const r = await runPhase5(ctx);
      const phaseOutput = await persistPhaseOutput(
        caseId,
        5,
        r.data.executivePanel,
        r.data.technicalRecord,
        null,
        r.usedFallback,
        r.error,
      );
      await advanceCurrentPhase(caseId, 5);
      await prisma.case.update({
        where: { id: caseId },
        data: { status: "completed" },
      });
      return { phaseOutput, usedFallback: r.usedFallback };
    }
    default:
      return { error: "Invalid phase" as const, status: 400 };
  }
}

phasesRouter.post("/:id/phases/:phaseNumber", async (req, res) => {
  const phaseNumber = Number(req.params.phaseNumber);
  if (![1, 2, 3, 4, 5].includes(phaseNumber)) {
    return res.status(400).json({ error: "Invalid phase" });
  }
  const result = await runPhaseByNumber(req.params.id, phaseNumber);
  if ("error" in result) return res.status(result.status).json({ error: result.error });
  res.json(result.phaseOutput);
});

phasesRouter.patch("/:id/phases/:phaseNumber/approve", async (req, res) => {
  const phaseNumber = Number(req.params.phaseNumber);
  const caseId = req.params.id;

  const output = await prisma.phaseOutput.findUnique({
    where: { caseId_phaseNumber: { caseId, phaseNumber } },
  });
  if (!output) return res.status(404).json({ error: "Phase output not found" });

  await prisma.phaseOutput.update({
    where: { caseId_phaseNumber: { caseId, phaseNumber } },
    data: { approved: true },
  });

  if (phaseNumber < 5) {
    await prisma.case.update({
      where: { id: caseId },
      data: { currentPhase: phaseNumber + 1 },
    });
  } else {
    await prisma.case.update({
      where: { id: caseId },
      data: { status: "completed" },
    });
  }

  res.json({ success: true });
});

phasesRouter.post("/:id/phases/:phaseNumber/regenerate", async (req, res) => {
  const phaseNumber = Number(req.params.phaseNumber);
  if (![1, 2, 3, 4, 5].includes(phaseNumber)) {
    return res.status(400).json({ error: "Invalid phase" });
  }
  await prisma.phaseOutput.deleteMany({
    where: { caseId: req.params.id, phaseNumber },
  });
  const result = await runPhaseByNumber(req.params.id, phaseNumber);
  if ("error" in result) return res.status(result.status).json({ error: result.error });
  res.json(result.phaseOutput);
});

phasesRouter.post("/:id/pipeline", async (req, res) => {
  const caseId = req.params.id;
  const targetPhase = Math.min(5, Math.max(1, Number(req.body?.target ?? 5)));

  const run = await prisma.pipelineRun.create({
    data: { caseId, status: "started", logsJson: JSON.stringify([`started target=${targetPhase}`]) },
  });

  const logs: string[] = [`pipeline started, target=${targetPhase}`];
  const outputs: Array<{ phase: number; usedFallback: boolean }> = [];
  try {
    for (let p = 1; p <= targetPhase; p++) {
      const r = await runPhaseByNumber(caseId, p);
      if ("error" in r) {
        logs.push(`phase ${p} ERROR ${r.error}`);
        throw new Error(r.error);
      }
      outputs.push({ phase: p, usedFallback: r.usedFallback });
      logs.push(`phase ${p} done (fallback=${r.usedFallback})`);
    }
    await prisma.pipelineRun.update({
      where: { id: run.id },
      data: {
        status: "success",
        finishedAt: new Date(),
        logsJson: JSON.stringify(logs),
      },
    });
    res.json({ success: true, outputs, runId: run.id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logs.push(`pipeline failed: ${msg}`);
    await prisma.pipelineRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        finishedAt: new Date(),
        logsJson: JSON.stringify(logs),
      },
    });
    res.status(500).json({ error: msg, outputs, runId: run.id });
  }
});
