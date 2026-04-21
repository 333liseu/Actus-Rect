import { Router } from "express";
import { prisma } from "../prisma.js";
import { buildContext } from "../context.js";

export const exportsRouter = Router();

function renderHtml(title: string, sections: Array<{ heading: string; html: string }>): string {
  const body = sections
    .map(
      (s) => `
      <section>
        <h2>${s.heading}</h2>
        ${s.html}
      </section>`,
    )
    .join("\n");
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    :root { color-scheme: light; }
    body { font-family: "Georgia", "Times New Roman", serif; color: #0b1220; margin: 0; padding: 40px; max-width: 840px; margin: 0 auto; background: #fff; }
    h1 { font-size: 26px; letter-spacing: -0.01em; margin: 0 0 4px; }
    h2 { font-size: 16px; text-transform: uppercase; letter-spacing: 0.14em; color: #475569; margin-top: 32px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
    h3 { font-size: 14px; color: #0f172a; margin-top: 20px; }
    p { line-height: 1.7; font-size: 14.5px; }
    ul { line-height: 1.7; font-size: 14.5px; }
    .meta { color: #64748b; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 24px; }
    .pill { display: inline-block; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 999px; color: #334155; background: #f8fafc; }
    pre { white-space: pre-wrap; font-family: inherit; background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    th { background: #f1f5f9; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #475569; }
    footer { margin-top: 48px; color: #94a3b8; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; text-align: center; }
  </style>
</head>
<body>
  <header>
    <div class="meta">Actus Rect · Relatório Institucional</div>
    <h1>${title}</h1>
  </header>
  ${body}
  <footer>Gerado automaticamente pelo pipeline Actus Rect.</footer>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function listHtml(items: string[]): string {
  if (!items.length) return "<p><em>Sem itens registrados.</em></p>";
  return `<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
}

exportsRouter.get("/:id/report.html", async (req, res) => {
  const caseData = await prisma.case.findUnique({
    where: { id: req.params.id },
    include: { files: true, phaseOutputs: true },
  });
  if (!caseData) return res.status(404).send("Case not found");

  const ctx = buildContext(caseData);
  const byPhase = new Map<number, (typeof caseData.phaseOutputs)[number]>();
  for (const p of caseData.phaseOutputs) byPhase.set(p.phaseNumber, p);

  const phase1 = byPhase.get(1);
  const phase2 = byPhase.get(2);
  const phase3 = byPhase.get(3);
  const phase4 = byPhase.get(4);
  const phase5 = byPhase.get(5);

  const tech1 = safeParse(phase1?.technicalRecordJson);
  const tech2 = safeParse(phase2?.technicalRecordJson);
  const tech5 = safeParse(phase5?.technicalRecordJson);

  const sections: Array<{ heading: string; html: string }> = [];

  sections.push({
    heading: "Identificação",
    html: `
      <table>
        <tbody>
          <tr><th>Processo</th><td>${escapeHtml(ctx.processNumber)}</td></tr>
          <tr><th>Classe</th><td>${escapeHtml(ctx.caseClass)}</td></tr>
          <tr><th>Juízo</th><td>${escapeHtml(ctx.court)}</td></tr>
          <tr><th>Comarca</th><td>${escapeHtml(ctx.district)}</td></tr>
          <tr><th>Autor(a)</th><td>${escapeHtml(ctx.plaintiff)}</td></tr>
          <tr><th>Réu(é)</th><td>${escapeHtml(ctx.defendant)}</td></tr>
          <tr><th>Valor</th><td>${escapeHtml(ctx.caseValue || "-")}</td></tr>
        </tbody>
      </table>`,
  });

  if (tech1) {
    const mapa = Array.isArray(tech1.mapaControversia) ? tech1.mapaControversia : [];
    sections.push({
      heading: "Fase 1 — Auditoria Probatória",
      html: `
        <p>${escapeHtml(tech1.insight ?? "")}</p>
        <h3>Mapa de Controvérsia</h3>
        <table>
          <thead><tr><th>Fato</th><th>Tipo</th><th>Status</th><th>Fonte</th><th>Confiança</th></tr></thead>
          <tbody>
            ${mapa
              .map(
                (c: any) => `<tr>
                <td>${escapeHtml(String(c.fato ?? ""))}</td>
                <td>${escapeHtml(String(c.tipo ?? ""))}</td>
                <td>${escapeHtml(String(c.status ?? ""))}</td>
                <td>${escapeHtml(String(c.fonte ?? ""))}</td>
                <td>${escapeHtml(String(c.confianca ?? ""))}%</td>
              </tr>`,
              )
              .join("")}
          </tbody>
        </table>`,
    });
  }

  if (tech2) {
    sections.push({
      heading: "Fase 2 — Matriz da Decisão",
      html: `
        <h3>Mérito</h3>
        ${listHtml(Array.isArray(tech2.merito) ? tech2.merito : [])}
        <h3>Preliminares</h3>
        ${listHtml(
          Array.isArray(tech2.preliminares)
            ? tech2.preliminares.map((p: any) => `${p.tema} — ${p.status}: ${p.fundamento}`)
            : [],
        )}
        <h3>Dispositivo proposto</h3>
        <pre>${escapeHtml(String(tech2.dispositivo ?? ""))}</pre>`,
    });
  }

  if (phase3?.rawText) {
    sections.push({
      heading: "Fase 3 — Minuta da Sentença",
      html: `<pre>${escapeHtml(phase3.rawText)}</pre>`,
    });
  }

  if (phase4) {
    const tech4 = safeParse(phase4.technicalRecordJson);
    sections.push({
      heading: "Fase 4 — Blindagem Técnica",
      html: `
        <p>${escapeHtml(String(tech4?.observacao ?? ""))}</p>
        ${listHtml(Array.isArray(tech4?.achados) ? tech4.achados : [])}`,
    });
  }

  if (tech5) {
    sections.push({
      heading: "Fase 5 — Publicação",
      html: `
        <h3>Ementa</h3>
        <p>${escapeHtml(String(tech5.ementa ?? ""))}</p>
        <h3>Parecer Final</h3>
        <pre>${escapeHtml(String(tech5.parecerFinal ?? ""))}</pre>`,
    });
  }

  const html = renderHtml(`${ctx.caseClass} — ${ctx.plaintiff} × ${ctx.defendant}`, sections);

  await prisma.exportArtifact.create({
    data: {
      caseId: req.params.id,
      type: "html",
      title: `Relatório ${ctx.processNumber}`,
      content: html,
    },
  });

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (req.query.download === "1") {
    res.setHeader("Content-Disposition", `attachment; filename="actus-rect-${ctx.processNumber}.html"`);
  }
  res.send(html);
});

exportsRouter.get("/:id/sentence.txt", async (req, res) => {
  const phase3 = await prisma.phaseOutput.findUnique({
    where: { caseId_phaseNumber: { caseId: req.params.id, phaseNumber: 3 } },
  });
  if (!phase3?.rawText) return res.status(404).send("Minuta indisponível");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="actus-rect-minuta-${req.params.id}.txt"`);
  res.send(phase3.rawText);
});

exportsRouter.get("/:id/sentence.docx-mock", async (req, res) => {
  const phase3 = await prisma.phaseOutput.findUnique({
    where: { caseId_phaseNumber: { caseId: req.params.id, phaseNumber: 3 } },
  });
  if (!phase3?.rawText) return res.status(404).send("Minuta indisponível");
  // A Word-compatible HTML file that opens in Microsoft Word / LibreOffice.
  const body = phase3.rawText
    .split("\n")
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("\n");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:"Times New Roman",serif;font-size:12pt;line-height:1.6;margin:2cm;}h1{font-size:14pt;text-transform:uppercase;} p{text-align:justify;}</style></head><body>${body}</body></html>`;
  res.setHeader("Content-Type", "application/vnd.ms-word; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="actus-rect-minuta-${req.params.id}.doc"`);
  res.send(html);
});

exportsRouter.get("/:id/artifacts", async (req, res) => {
  const artifacts = await prisma.exportArtifact.findMany({
    where: { caseId: req.params.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json(artifacts);
});

function safeParse(raw: string | null | undefined): any | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
