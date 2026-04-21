import type { PrismaClient } from "@prisma/client";

/**
 * Actus Rect - Demo fixture.
 *
 * Builds a realistic case with five phases so the UI can be validated even
 * without a configured Gemini key. The text below is institutional and sober
 * — there is no mention of the forbidden internal nickname.
 */

const DEMO_PROCESS = "0802341-92.2024.8.19.0001";

export async function resetDemo(prisma: PrismaClient) {
  await prisma.case.deleteMany({ where: { processNumber: { startsWith: DEMO_PROCESS } } });
}

export async function seedDemoCase(prisma: PrismaClient) {
  const existing = await prisma.case.findFirst({ where: { processNumber: DEMO_PROCESS } });
  if (existing) return existing;

  const demoCase = await prisma.case.create({
    data: {
      processNumber: DEMO_PROCESS,
      court: "3ª Vara Cível",
      district: "Rio de Janeiro",
      caseClass: "Ação de Cobrança",
      plaintiff: "Maria Inez Amorim da Silva",
      defendant: "Construtora Meridiano Ltda.",
      caseValue: "R$ 47.500,00",
      mode: "copilot",
      currentPhase: 4,
      status: "in_progress",
      summary:
        "Ação de cobrança por inadimplemento parcial de contrato de prestação de serviços de reforma residencial. Discussão envolve multa contratual, retenção de parcelas e alegação de dano moral por negativação indevida.",
      riskLevel: "medium",
      maturityLevel: "high",
      permissions: "until_risk",
    },
  });

  await prisma.caseFile.createMany({
    data: [
      { caseId: demoCase.id, type: "autos", name: "EV_01_PETICAO_INICIAL.pdf", path: "uploads/demo/EV_01_PETICAO_INICIAL.pdf", mimeType: "application/pdf", size: 245320 },
      { caseId: demoCase.id, type: "autos", name: "EV_02_CONTESTACAO.pdf", path: "uploads/demo/EV_02_CONTESTACAO.pdf", mimeType: "application/pdf", size: 183901 },
      { caseId: demoCase.id, type: "anexo", name: "EV_12_CONTRATO_SERVICOS.pdf", path: "uploads/demo/EV_12_CONTRATO_SERVICOS.pdf", mimeType: "application/pdf", size: 412100 },
      { caseId: demoCase.id, type: "anexo", name: "EV_18_NOTIFICACAO_EXTRAJUDICIAL.pdf", path: "uploads/demo/EV_18_NOTIFICACAO_EXTRAJUDICIAL.pdf", mimeType: "application/pdf", size: 88420 },
      { caseId: demoCase.id, type: "anexo", name: "EV_45_EXTRATO_PAGAMENTOS.xlsx", path: "uploads/demo/EV_45_EXTRATO_PAGAMENTOS.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", size: 23650 },
      { caseId: demoCase.id, type: "sentenca_publicada", name: "SENTENCA_PUBLICADA.pdf", path: "uploads/demo/SENTENCA_PUBLICADA.pdf", mimeType: "application/pdf", size: 168420 },
    ],
  });

  await prisma.phaseOutput.createMany({
    data: [
      {
        caseId: demoCase.id,
        phaseNumber: 1,
        approved: true,
        executivePanelJson: JSON.stringify({
          phase: 1,
          status: "completed",
          classification: "Ação de Cobrança — maturidade alta, controvérsia restrita à multa e ao dano moral",
          riskLevel: "medium",
          maturityLevel: "high",
          canAdvance: true,
          centralReason:
            "Relação contratual incontroversa; inadimplemento parcial confirmado por extrato; pedido autoral de multa em 10% colide com teto contratual de 2% (cláusula 4.2).",
          pendingIssues: [
            "Cláusula 4.2 limita multa a 2%; autor postula 10%.",
            "Dano moral alegado sem prova de negativação indevida no acervo.",
          ],
          recommendation: "Avançar para matriz decisória com procedência parcial, afastando multa extra e dano moral.",
          nextAction: "Iniciar Fase 2 — Matriz da Decisão",
          usedFallback: false,
        }),
        technicalRecordJson: JSON.stringify({
          identificacao: "Ação de Cobrança — Maria Inez × Construtora Meridiano",
          higieneProcessual: "Inexistem vícios formais; partes legítimas; causa madura para julgamento.",
          fatosProvados: [
            "Celebração de contrato de prestação de serviços de reforma (EV_12, p.2).",
            "Pagamento de 5 das 7 parcelas previstas (EV_45, linhas 3-7).",
            "Notificação extrajudicial encaminhada em 14/03/2024 (EV_18, p.1).",
          ],
          fatosNaoProvados: [
            "Inscrição do autor em cadastros de inadimplência.",
            "Existência de dano moral indenizável.",
          ],
          mapaControversia: [
            { fato: "Existência da relação contratual", tipo: "prova", status: "PROVADO", fonte: "EV_12_CONTRATO_SERVICOS.pdf (p.2)", confianca: 98 },
            { fato: "Inadimplemento da 3ª parcela", tipo: "prova", status: "PARCIAL", fonte: "EV_45_EXTRATO_PAGAMENTOS.xlsx (linha 6)", confianca: 72 },
            { fato: "Notificação extrajudicial válida", tipo: "prova", status: "PROVADO", fonte: "EV_18_NOTIFICACAO_EXTRAJUDICIAL.pdf (p.1)", confianca: 94 },
            { fato: "Aplicabilidade de multa de 10% sobre o saldo", tipo: "inferencia", status: "CONTROVERSO", fonte: "EV_12_CONTRATO_SERVICOS.pdf (cl. 4.2)", confianca: 35 },
            { fato: "Dano moral por inscrição indevida em cadastros", tipo: "lacuna", status: "NAO_LOCALIZADO", fonte: "-", confianca: 8 },
          ],
          insight:
            "A cláusula 4.2 do contrato limita a multa moratória a 2%, o que invalida o pedido autoral de 10%. Não há nos autos prova de negativação, afastando o dano moral pretendido.",
        }),
      },
      {
        caseId: demoCase.id,
        phaseNumber: 2,
        approved: true,
        executivePanelJson: JSON.stringify({
          phase: 2,
          status: "completed",
          riskLevel: "low",
          canAdvance: true,
          recommendation: "Minuta em procedência parcial, com redutor de multa e rejeição do dano moral.",
          usedFallback: false,
        }),
        technicalRecordJson: JSON.stringify({
          preliminares: [
            { tema: "Legitimidade ativa", status: "Acolhida", fundamento: "Autora figurando como contratante em EV_12." },
            { tema: "Prescrição", status: "Rejeitada", fundamento: "Ação ajuizada dentro do prazo quinquenal (art. 206, §5º, I, CC)." },
          ],
          merito: [
            "Reconhecer a relação contratual entre as partes.",
            "Declarar o inadimplemento parcial da 3ª parcela.",
            "Limitar a multa moratória a 2% por expressa previsão da cláusula 4.2.",
            "Afastar o pedido de dano moral por ausência de lastro probatório.",
          ],
          pontosControversos: [
            "Extensão do débito remanescente após abatimento dos pagamentos comprovados.",
            "Incidência de correção monetária e juros contados da notificação.",
          ],
          dispositivo:
            "JULGO PARCIALMENTE PROCEDENTE o pedido inicial para condenar a ré ao pagamento do saldo remanescente da parcela inadimplida, acrescido de multa de 2% e correção monetária a partir da notificação, afastando-se o pedido de dano moral.",
        }),
      },
      {
        caseId: demoCase.id,
        phaseNumber: 3,
        approved: true,
        executivePanelJson: JSON.stringify({
          phase: 3,
          status: "completed",
          riskLevel: "low",
          canAdvance: true,
          recommendation: "Minuta base redigida com aderência ao acervo probatório.",
          usedFallback: false,
        }),
        technicalRecordJson: JSON.stringify({}),
        rawText: `RELATÓRIO

Trata-se de Ação de Cobrança ajuizada por Maria Inez Amorim da Silva em face de Construtora Meridiano Ltda., distribuída à 3ª Vara Cível da comarca do Rio de Janeiro, na qual a autora postula o reconhecimento do inadimplemento parcial do contrato de prestação de serviços de reforma firmado entre as partes, bem como a condenação da ré ao pagamento do saldo remanescente, multa de 10% sobre o valor inadimplido e indenização por danos morais decorrentes de suposta inscrição indevida.

A ré, regularmente citada, apresentou contestação arguindo, preliminarmente, ilegitimidade passiva e, no mérito, a inexistência de mora injustificada, bem como a limitação da multa ao percentual de 2%, conforme cláusula 4.2 do instrumento contratual.

FUNDAMENTAÇÃO

Afasto a preliminar de ilegitimidade passiva, porquanto a ré figura como prestadora dos serviços descritos no contrato anexado aos autos (EV_12, p.2), subsistindo, portanto, legitimidade para responder pelos termos ali pactuados.

No mérito, a existência da relação contratual é incontroversa. O contrato acostado comprova a anuência das partes quanto à prestação de serviços de reforma residencial e às condições de pagamento em sete parcelas. O extrato juntado (EV_45) demonstra o adimplemento de cinco das sete parcelas previstas, subsistindo saldo da terceira parcela como objeto de efetivo inadimplemento.

Quanto à multa moratória, o pedido autoral não merece acolhida no percentual pretendido. A cláusula 4.2 do contrato, em redação clara e sem ambiguidade, limita a penalidade pecuniária a 2% sobre o valor inadimplido. Vincula-se, portanto, o magistrado ao teto convencional, não havendo fundamento para majoração.

Relativamente ao dano moral, o acervo não contém qualquer elemento que comprove a inscrição do nome da autora em cadastros restritivos de crédito, tampouco demonstração de abalo extrapatrimonial superior ao mero dissabor. O inadimplemento contratual, por si só, não autoriza a presunção de dano moral indenizável, consoante pacífica orientação jurisprudencial.

Houve notificação extrajudicial válida (EV_18), marco a partir do qual se constituiu em mora a parte ré, devendo incidir correção monetária e juros legais sobre o saldo remanescente a partir daquela data.

DISPOSITIVO

ISSO POSTO, JULGO PARCIALMENTE PROCEDENTES os pedidos formulados na inicial, com resolução do mérito, nos termos do art. 487, I, do Código de Processo Civil, para condenar a parte ré ao pagamento do saldo remanescente da parcela inadimplida, acrescido de multa moratória de 2% sobre o referido valor e correção monetária a partir da notificação extrajudicial, com juros legais de 1% ao mês.

Rejeito o pedido de condenação ao pagamento de danos morais, por ausência de lastro probatório.

Condeno as partes, em regime de sucumbência recíproca e proporcional (art. 86, CPC), ao pagamento das custas e honorários advocatícios, estes fixados em 10% sobre o proveito econômico de cada parte.

Publique-se. Registre-se. Intimem-se.

Rio de Janeiro, data gerada pelo sistema.

Juiz(a) de Direito`,
      },
      {
        caseId: demoCase.id,
        phaseNumber: 4,
        approved: false,
        executivePanelJson: JSON.stringify({
          phase: 4,
          status: "completed",
          riskLevel: "low",
          canAdvance: true,
          recommendation: "Blindagem concluída. Minuta pronta para exportação.",
          usedFallback: false,
        }),
        technicalRecordJson: JSON.stringify({
          checklist: {
            omissoes: "Ok",
            contradicoes: "Ok",
            obscuridades: "Ok",
            riscoRecursal: "Baixo",
          },
          achados: [
            "Todos os pedidos foram expressamente enfrentados.",
            "Dispositivo consistente com a fundamentação.",
            "Não há contradição com o mapa de controvérsia.",
          ],
          recomendacoes: [
            "Conferir valores atualizados antes da publicação.",
            "Registrar cópia do extrato EV_45 como anexo do dispositivo.",
          ],
          observacao: "Blindagem concluída sem vícios. Risco recursal avaliado como baixo.",
        }),
      },
    ],
  });

  await prisma.chatMessage.createMany({
    data: [
      {
        caseId: demoCase.id,
        role: "user",
        phaseNumber: 1,
        content: "Resuma em três linhas a controvérsia deste processo.",
      },
      {
        caseId: demoCase.id,
        role: "assistant",
        phaseNumber: 1,
        content:
          "A autora postula o reconhecimento do inadimplemento de parcela contratual, multa de 10% e dano moral. O contrato limita a multa a 2% e o acervo não comprova negativação indevida. A controvérsia residual refere-se ao saldo devedor remanescente e à incidência dos encargos.",
      },
      {
        caseId: demoCase.id,
        role: "user",
        phaseNumber: 2,
        content: "Existe risco de reforma em apelação?",
      },
      {
        caseId: demoCase.id,
        role: "assistant",
        phaseNumber: 2,
        content:
          "O risco recursal está classificado como baixo. A fundamentação está ancorada em documentos específicos (EV_12, EV_18 e EV_45) e o dispositivo respeita a cláusula 4.2. A maior exposição é quanto à proporção da sucumbência, que pode ser reavaliada em segundo grau.",
      },
    ],
  });

  await prisma.comparisonReport.create({
    data: {
      caseId: demoCase.id,
      textA: `SENTENÇA ACTUS RECT\n\n${"Ação julgada parcialmente procedente; multa limitada a 2%; dano moral afastado por ausência de prova."}`,
      textB: `SENTENÇA PUBLICADA\n\n${"Ação julgada parcialmente procedente; multa reduzida a 2%; dano moral acolhido em R$ 3.000,00 ante presumida negativação."}`,
      resultJson: JSON.stringify({
        resumoExecutivo:
          "As decisões convergem no mérito principal (procedência parcial e redutor de multa), mas divergem no dano moral: a sentença publicada acolheu dano presumido, enquanto a minuta do Actus Rect exigiu prova documental.",
        veredito: "DIVERGENTE_PARCIAL",
        scoreConvergencia: 72,
        convergencias: [
          { tema: "Procedência parcial", observacao: "Ambas reconhecem o inadimplemento parcial e afastam o pedido integral." },
          { tema: "Redutor de multa", observacao: "Ambas limitam a multa à cláusula 4.2 (2%)." },
          { tema: "Validade da notificação", observacao: "Ambas reconhecem a notificação extrajudicial como marco da mora." },
        ],
        divergencias: [
          {
            tema: "Dano moral",
            minutaActus: "Rejeita o dano moral por ausência de prova da inscrição em cadastros.",
            sentencaPublicada: "Acolhe o dano moral em R$ 3.000,00 com base em presunção.",
            gravidade: "alta",
          },
          {
            tema: "Sucumbência",
            minutaActus: "Distribui sucumbência recíproca proporcional.",
            sentencaPublicada: "Atribui integralmente à parte ré.",
            gravidade: "media",
          },
        ],
        recomendacao:
          "Aprofundar o lastro documental sobre eventual negativação. O posicionamento do Actus Rect é tecnicamente mais defensável em sede recursal por exigir prova concreta.",
        usedFallback: false,
      }),
    },
  });

  return demoCase;
}
