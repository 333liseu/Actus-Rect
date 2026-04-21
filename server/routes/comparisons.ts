import { Router } from "express";
import { prisma } from "../prisma.js";
import { compareSentences } from "../ai/comparison.js";

export const comparisonsRouter = Router();

comparisonsRouter.post("/", async (req, res) => {
  const textA = String(req.body?.textA ?? "").trim();
  const textB = String(req.body?.textB ?? "").trim();
  const caseId = req.body?.caseId ? String(req.body.caseId) : null;
  if (!textA || !textB) {
    return res.status(400).json({ error: "textA and textB are required" });
  }
  const r = await compareSentences(textA, textB);
  const report = await prisma.comparisonReport.create({
    data: {
      caseId,
      textA,
      textB,
      resultJson: JSON.stringify({ ...r.data, usedFallback: r.usedFallback, error: r.error ?? null }),
    },
  });
  res.status(201).json(report);
});

comparisonsRouter.get("/", async (req, res) => {
  const caseId = req.query.caseId ? String(req.query.caseId) : undefined;
  const list = await prisma.comparisonReport.findMany({
    where: caseId ? { caseId } : undefined,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json(list);
});

comparisonsRouter.get("/:id", async (req, res) => {
  const report = await prisma.comparisonReport.findUnique({
    where: { id: req.params.id },
  });
  if (!report) return res.status(404).json({ error: "Comparison not found" });
  res.json(report);
});

comparisonsRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.comparisonReport.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch {
    res.status(404).json({ error: "Comparison not found" });
  }
});
