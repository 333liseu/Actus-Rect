import express from "express";
import cors from "cors";
import path from "path";
import { createServer as createViteServer } from "vite";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Fake AI Engine - ActusRectEngine
const actusRectEngine = {
  runPhase1: (caseData: any) => ({
    executivePanel: {
      phase: 1,
      status: "completed",
      classification: "Ação de Cobrança - Maturidade Alta",
      riskLevel: "medium",
      canAdvance: true,
      centralReason: "Evidência documental consistente com petição inicial.",
      pendingIssues: ["Cláusula 4.2 limita multa a 2%, peticionado 10%."],
      recommendation: "Avançar gerando matriz e aplicando redutor de multa.",
      nextAction: "Iniciar matriz da decisão"
    },
    technicalRecord: {
      identificacao: "Cobrança Contratual",
      higieneProcessual: "Sem vícios aparentes",
      fatosProvados: ["Relação contratual (EV_12)", "Inadimplência Parcial (EV_45)", "Notificação (EV_18)"],
      fatosNaoProvados: ["Dano moral indenizável"],
      mapaControversia: [
        { fato: "Existência da relação contratual", status: "PROVADO", fonte: "EV_12_CONTRATO.PDF (P.2)", confianca: 100 },
        { fato: "Inadimplemento da 3ª parcela", status: "PARCIAL", fonte: "EV_45_EXTRATO.XLS", confianca: 65, color: "amber" },
        { fato: "Notificação extrajudicial válida", status: "PROVADO", fonte: "EV_18_AR.JPG (P.1)", confianca: 95 },
        { fato: "Dano moral por inscrição indevida", status: "NÃO LOCALIZADO", fonte: "-", confianca: 10, color: "slate" }
      ],
      insight: "O sistema identificou que a cláusula 4.2 do contrato limita a multa moratória a 2%, invalidando o pedido autoral de 10%."
    }
  }),
  runPhase2: (caseData: any) => ({
    executivePanel: {
      phase: 2,
      status: "completed",
      riskLevel: "low",
      canAdvance: true,
      recommendation: "Redação com procedência parcial."
    },
    technicalRecord: {
      preliminares: ["Nenhuma pendente"],
      merito: ["Procedência parcial", "Afastada indenização moral", "Afastada multa 10% (limitada a 2%)"],
      dispositivo: "Ante o exposto, JULGO PARCIALMENTE PROCEDENTE o pedido autoral para..."
    }
  }),
  runPhase3: (caseData: any, phase2Data: any) => ({
    executivePanel: {
      phase: 3,
      status: "completed",
      riskLevel: "low",
      canAdvance: true,
      recommendation: "Sentença base redigida com sucesso."
    },
    technicalRecord: {}, // Usually empty for phase 3, output is rawText instead
    rawText: `RELATÓRIO
Trata-se de Ação de Cobrança proposta visando o recebimento de valores em atraso mais reparação por danos morais e multas de 10%.

FUNDAMENTAÇÃO
A relação contratual resta incontroversa (EV_12). No entanto, o extrato bancário (EV_45) indica pagamento de parte da dívida pretendida. 
Ainda, não faz jus o autor à multa de 10%, vez que o contrato a limita a 2% (cl. 4.2). 
O dano moral não se presume ante o mero inadimplemento contratual, não havendo prova de negativação.

DISPOSITIVO
Isso posto, JULGO PARCIALMENTE PROCEDENTES os pedidos iniciais para condenar a ré ao pagamento do saldo devedor remanescente, com multa limitada a 2%, negando-se o dano moral.`
  }),
  runPhase4: (caseData: any, rawText: any) => ({
    executivePanel: {
      phase: 4,
      status: "completed",
      riskLevel: "low",
      canAdvance: true,
      recommendation: "Nenhuma omissão detectada. Pronto para exportação."
    },
    technicalRecord: {
      checklist: { omissoes: "Ok", contradicoes: "Ok", obscuridades: "Ok" },
      observacao: "Blindagem Concluída. Não há vícios."
    }
  }),
  runPhase5: (caseData: any, rawText: any) => ({
    executivePanel: {
      phase: 5,
      status: "completed",
      riskLevel: "low",
      canAdvance: false,
      recommendation: "Exportações liberadas."
    },
    technicalRecord: {}
  })
}

// API Routes

app.get("/api/cases", async (req, res) => {
  const cases = await prisma.case.findMany({
    orderBy: { updatedAt: 'desc' }
  });
  res.json(cases);
});

app.post("/api/cases", async (req, res) => {
  const newCase = await prisma.case.create({
    data: req.body
  });
  res.json(newCase);
});

app.get("/api/cases/:id", async (req, res) => {
  const caseData = await prisma.case.findUnique({
    where: { id: req.params.id },
    include: {
      files: true,
      phaseOutputs: true,
      chatMessages: { orderBy: { createdAt: 'asc' } },
      comparisons: true
    }
  });
  if (!caseData) return res.status(404).json({ error: "Case not found" });
  res.json(caseData);
});

app.post("/api/cases/:id/phases/:phaseNumber", async (req, res) => {
  const caseId = req.params.id;
  const phaseNumber = parseInt(req.params.phaseNumber);

  let outputData;
  switch (phaseNumber) {
    case 1: outputData = actusRectEngine.runPhase1({}); break;
    case 2: outputData = actusRectEngine.runPhase2({}); break;
    case 3: outputData = actusRectEngine.runPhase3({}, {}); break;
    case 4: outputData = actusRectEngine.runPhase4({}, Object); break;
    case 5: outputData = actusRectEngine.runPhase5({}, Object); break;
    default: return res.status(400).json({ error: "Invalid phase" });
  }

  // Upsert PhaseOutput
  const phaseOutput = await prisma.phaseOutput.upsert({
    where: { caseId_phaseNumber: { caseId, phaseNumber } },
    update: {
      executivePanelJson: JSON.stringify(outputData.executivePanel),
      technicalRecordJson: JSON.stringify(outputData.technicalRecord || {}),
      rawText: outputData.rawText,
      approved: false
    },
    create: {
      caseId,
      phaseNumber,
      executivePanelJson: JSON.stringify(outputData.executivePanel),
      technicalRecordJson: JSON.stringify(outputData.technicalRecord || {}),
      rawText: outputData.rawText,
      approved: false
    }
  });

  // Update case current phase if it progresses
  await prisma.case.update({
    where: { id: caseId },
    data: { currentPhase: phaseNumber }
  });

  res.json(phaseOutput);
});

app.patch("/api/cases/:id/phases/:phaseNumber/approve", async (req, res) => {
  const caseId = req.params.id;
  const phaseNumber = parseInt(req.params.phaseNumber);

  await prisma.phaseOutput.update({
    where: { caseId_phaseNumber: { caseId, phaseNumber } },
    data: { approved: true }
  });

  if (phaseNumber < 5) {
     await prisma.case.update({
       where: { id: caseId },
       data: { currentPhase: phaseNumber + 1 }
     });
  }

  res.json({ success: true });
});

app.delete("/api/cases/:id", async (req, res) => {
  await prisma.case.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

app.post("/api/cases/:id/chat", async (req, res) => {
  const { content, role = "user" } = req.body;
  const newMsg = await prisma.chatMessage.create({
    data: {
      caseId: req.params.id,
      role: role,
      content: content
    }
  });

  // Echo reply mock
  const aiMsg = await prisma.chatMessage.create({
    data: {
      caseId: req.params.id,
      role: 'assistant',
      content: `O sistema identificou a solicitação de: "${content}". A análise do Acervo no contexto do Actus Rect sugere avanço prudente.`
    }
  });

  res.json([newMsg, aiMsg]);
});

app.post("/api/seed", async (req, res) => {
  const demoCase = await prisma.case.create({
    data: {
      processNumber: '0802341-92.2023.8.19.0001',
      court: '18ª Vara Cível e Ambiental',
      district: 'Rio de Janeiro',
      caseClass: 'Ação de Cobrança',
      plaintiff: 'Maria Inez Amorim da Silva',
      defendant: 'Banco Safra S/A',
      caseValue: 'R$ 15.000,00',
      mode: 'copilot',
      currentPhase: 3,
      summary: 'Trata-se de ação de cobrança por serviços não prestados na íntegra. Há conflito sobre cláusula penal.',
      riskLevel: 'medium'
    }
  });

  // Seed outputs for phase 1 and 2
  await prisma.phaseOutput.create({
    data: {
      caseId: demoCase.id,
      phaseNumber: 1,
      executivePanelJson: JSON.stringify(actusRectEngine.runPhase1({}).executivePanel),
      technicalRecordJson: JSON.stringify(actusRectEngine.runPhase1({}).technicalRecord),
      approved: true
    }
  });

  await prisma.phaseOutput.create({
    data: {
      caseId: demoCase.id,
      phaseNumber: 2,
      executivePanelJson: JSON.stringify(actusRectEngine.runPhase2({}).executivePanel),
      technicalRecordJson: JSON.stringify(actusRectEngine.runPhase2({}).technicalRecord),
      approved: true
    }
  });
  
  await prisma.phaseOutput.create({
    data: {
      caseId: demoCase.id,
      phaseNumber: 3,
      executivePanelJson: JSON.stringify(actusRectEngine.runPhase3({}, {}).executivePanel),
      rawText: actusRectEngine.runPhase3({}, {}).rawText,
      approved: false
    }
  });

  res.json({ success: true, caseId: demoCase.id });
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
