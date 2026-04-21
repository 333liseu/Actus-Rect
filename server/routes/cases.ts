import { Router } from "express";
import { prisma } from "../prisma.js";

export const casesRouter = Router();

casesRouter.get("/", async (_req, res) => {
  const cases = await prisma.case.findMany({
    orderBy: { updatedAt: "desc" },
    include: { phaseOutputs: true, files: true },
  });
  res.json(cases);
});

casesRouter.post("/", async (req, res) => {
  const body = req.body ?? {};
  if (!body.processNumber || !body.plaintiff || !body.defendant) {
    return res.status(400).json({ error: "processNumber, plaintiff e defendant são obrigatórios." });
  }
  const newCase = await prisma.case.create({
    data: {
      processNumber: String(body.processNumber),
      court: String(body.court ?? ""),
      district: String(body.district ?? ""),
      caseClass: String(body.caseClass ?? "Ação Declaratória"),
      plaintiff: String(body.plaintiff),
      defendant: String(body.defendant),
      caseValue: body.caseValue ?? null,
      mode: body.mode === "copilot" ? "copilot" : "automatic",
      summary: body.summary ?? null,
      riskLevel: body.riskLevel ?? "low",
      maturityLevel: body.maturityLevel ?? "low",
    },
  });
  res.status(201).json(newCase);
});

casesRouter.get("/:id", async (req, res) => {
  const caseData = await prisma.case.findUnique({
    where: { id: req.params.id },
    include: {
      files: true,
      phaseOutputs: { orderBy: { phaseNumber: "asc" } },
      chatMessages: { orderBy: { createdAt: "asc" } },
      comparisons: { orderBy: { createdAt: "desc" } },
      exports: { orderBy: { createdAt: "desc" } },
      pipelineRuns: { orderBy: { startedAt: "desc" }, take: 5 },
    },
  });
  if (!caseData) return res.status(404).json({ error: "Case not found" });
  res.json(caseData);
});

casesRouter.patch("/:id", async (req, res) => {
  const body = req.body ?? {};
  const updated = await prisma.case.update({
    where: { id: req.params.id },
    data: {
      court: body.court ?? undefined,
      district: body.district ?? undefined,
      caseClass: body.caseClass ?? undefined,
      plaintiff: body.plaintiff ?? undefined,
      defendant: body.defendant ?? undefined,
      caseValue: body.caseValue ?? undefined,
      mode: body.mode ?? undefined,
      summary: body.summary ?? undefined,
      status: body.status ?? undefined,
      currentPhase: typeof body.currentPhase === "number" ? body.currentPhase : undefined,
      riskLevel: body.riskLevel ?? undefined,
      maturityLevel: body.maturityLevel ?? undefined,
      permissions: body.permissions ?? undefined,
    },
  });
  res.json(updated);
});

casesRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.case.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch {
    res.status(404).json({ error: "Case not found" });
  }
});

casesRouter.post("/:id/duplicate", async (req, res) => {
  const original = await prisma.case.findUnique({
    where: { id: req.params.id },
    include: { files: true, phaseOutputs: true },
  });
  if (!original) return res.status(404).json({ error: "Case not found" });

  const copy = await prisma.case.create({
    data: {
      processNumber: `${original.processNumber}-COPIA`,
      court: original.court,
      district: original.district,
      caseClass: original.caseClass,
      plaintiff: original.plaintiff,
      defendant: original.defendant,
      caseValue: original.caseValue,
      mode: original.mode,
      summary: original.summary,
      currentPhase: 1,
      status: "in_progress",
      riskLevel: original.riskLevel,
      maturityLevel: original.maturityLevel,
      permissions: original.permissions,
    },
  });

  for (const file of original.files) {
    await prisma.caseFile.create({
      data: {
        caseId: copy.id,
        type: file.type,
        name: file.name,
        path: file.path,
        mimeType: file.mimeType,
        size: file.size,
      },
    });
  }

  res.status(201).json(copy);
});

casesRouter.post("/:id/files", async (req, res) => {
  const body = req.body ?? {};
  if (!body.name || !body.type) {
    return res.status(400).json({ error: "name and type required" });
  }
  const file = await prisma.caseFile.create({
    data: {
      caseId: req.params.id,
      type: String(body.type),
      name: String(body.name),
      path: String(body.path ?? `/uploads/${body.name}`),
      mimeType: body.mimeType ?? null,
      size: typeof body.size === "number" ? body.size : null,
    },
  });
  res.status(201).json(file);
});

casesRouter.delete("/:id/files/:fileId", async (req, res) => {
  try {
    await prisma.caseFile.delete({ where: { id: req.params.fileId } });
    res.json({ success: true });
  } catch {
    res.status(404).json({ error: "File not found" });
  }
});
