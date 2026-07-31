import { Router } from "express";
import { prisma } from "../prisma.js";
import { seedDemoCase, resetDemo } from "../../prisma/seed-core.js";

export const demoRouter = Router();

demoRouter.post("/seed", async (_req, res) => {
  const c = await seedDemoCase(prisma);
  res.status(201).json({ success: true, caseId: c.id });
});

demoRouter.post("/reset", async (_req, res) => {
  await resetDemo(prisma);
  const c = await seedDemoCase(prisma);
  res.json({ success: true, caseId: c.id });
});
