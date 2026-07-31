import { Router } from "express";
import { isAIEnabled } from "../ai/provider.js";
import { prisma } from "../prisma.js";

export const systemRouter = Router();

systemRouter.get("/status", async (_req, res) => {
  const [cases, phaseOutputs, chatMessages, comparisons] = await Promise.all([
    prisma.case.count(),
    prisma.phaseOutput.count(),
    prisma.chatMessage.count(),
    prisma.comparisonReport.count(),
  ]);
  res.json({
    aiEnabled: isAIEnabled(),
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    stats: { cases, phaseOutputs, chatMessages, comparisons },
    uptimeSeconds: Math.round(process.uptime()),
    now: new Date().toISOString(),
  });
});
