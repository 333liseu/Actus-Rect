import { Router } from "express";
import { prisma } from "../prisma.js";
import { buildContext } from "../context.js";
import { replyToChat } from "../ai/chat.js";

export const chatRouter = Router();

chatRouter.get("/:id/chat", async (req, res) => {
  const messages = await prisma.chatMessage.findMany({
    where: { caseId: req.params.id },
    orderBy: { createdAt: "asc" },
  });
  res.json(messages);
});

chatRouter.post("/:id/chat", async (req, res) => {
  const caseId = req.params.id;
  const content = String(req.body?.content ?? "").trim();
  const phaseNumber = req.body?.phaseNumber != null ? Number(req.body.phaseNumber) : null;
  if (!content) return res.status(400).json({ error: "empty message" });

  const caseData = await prisma.case.findUnique({
    where: { id: caseId },
    include: { files: true, phaseOutputs: true, chatMessages: { orderBy: { createdAt: "asc" }, take: 20 } },
  });
  if (!caseData) return res.status(404).json({ error: "Case not found" });

  const history = caseData.chatMessages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  const userMsg = await prisma.chatMessage.create({
    data: { caseId, role: "user", phaseNumber, content },
  });

  const ctx = buildContext(caseData);
  const reply = await replyToChat(ctx, history, content, phaseNumber);

  const assistantMsg = await prisma.chatMessage.create({
    data: {
      caseId,
      role: "assistant",
      phaseNumber,
      content: reply.content,
    },
  });

  res.json({
    messages: [userMsg, assistantMsg],
    usedFallback: reply.usedFallback,
    error: reply.error ?? null,
  });
});

chatRouter.delete("/:id/chat", async (req, res) => {
  await prisma.chatMessage.deleteMany({ where: { caseId: req.params.id } });
  res.json({ success: true });
});
