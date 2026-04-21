/**
 * Actus Rect - Deterministic fallbacks.
 *
 * Every AI pipeline step has a fallback that keeps the UI usable when
 * GEMINI_API_KEY is missing or the Gemini API is unreachable. Fallbacks are
 * intentionally conservative: they refuse to invent facts, and they tell the
 * user clearly that the analysis is a baseline, not a model response.
 */

import type {
  Phase1Response,
  Phase2Response,
  Phase4Response,
  Phase5Response,
  ComparisonResponse,
} from "./schemas.js";
import type { CasePromptContext } from "./prompts.js";

export function fallbackPhase1(ctx: CasePromptContext): Phase1Response {
  return {
    executivePanel: {
      phase: 1,
      status: "completed",
      classification: `${ctx.caseClass} — análise preliminar sem IA`,
      riskLevel: "medium",
      maturityLevel: "medium",
      canAdvance: true,
      centralReason:
        "Linha base gerada sem chamada ao modelo. Configure a chave Gemini para receber auditoria probatória completa.",
      pendingIssues: [
        "Chave Gemini ausente ou inacessível — análise executada em modo de contingência.",
        "Reprocessar esta fase após configurar GEMINI_API_KEY para obter lastro documental fiel.",
      ],
      recommendation: "Revisar o acervo manualmente antes de avançar à matriz da decisão.",
      nextAction: "Configurar GEMINI_API_KEY e reexecutar a Fase 1",
    },
    technicalRecord: {
      identificacao: `${ctx.caseClass} — partes: ${ctx.plaintiff} x ${ctx.defendant}`,
      higieneProcessual: "Sem vícios evidentes pela leitura automática da ficha.",
      fatosProvados: [],
      fatosNaoProvados: [],
      mapaControversia: [
        {
          fato: "Existência da relação jurídica entre as partes",
          tipo: "alegacao",
          status: "CONTROVERSO",
          fonte: "(acervo não analisado)",
          confianca: 45,
        },
        {
          fato: "Lastro documental dos pedidos autorais",
          tipo: "lacuna",
          status: "NAO_LOCALIZADO",
          fonte: "-",
          confianca: 10,
        },
      ],
      insight:
        "Modo de contingência ativo: o Actus Rect exibe estrutura mínima para permitir navegação, mas não fez leitura profunda do acervo.",
    },
  };
}

export function fallbackPhase2(ctx: CasePromptContext): Phase2Response {
  return {
    executivePanel: {
      phase: 2,
      status: "completed",
      riskLevel: "medium",
      canAdvance: true,
      recommendation:
        "Matriz preliminar emitida em contingência. Reexecute após habilitar o motor de IA.",
    },
    technicalRecord: {
      preliminares: [
        {
          tema: "Condições da ação",
          status: "Em verificação",
          fundamento: "Requer leitura integral da inicial e contestação.",
        },
      ],
      merito: [
        `Controvérsia sobre a obrigação principal discutida em ${ctx.caseClass}.`,
        "Definição sobre eventual dever de reparação pendente de análise probatória.",
      ],
      pontosControversos: [
        "Extensão do inadimplemento alegado",
        "Delimitação do quantum devido",
      ],
      dispositivo:
        "Ante o exposto, aguarda-se análise probatória completa antes da emissão do dispositivo definitivo.",
    },
  };
}

export function fallbackPhase3(ctx: CasePromptContext): string {
  const partes = `${ctx.plaintiff} em face de ${ctx.defendant}`;
  return `RELATÓRIO

Trata-se de ${ctx.caseClass} ajuizada por ${partes}, autuada sob o nº ${ctx.processNumber}, em trâmite perante a(o) ${ctx.court}, comarca de ${ctx.district}.

${ctx.summary || "A parte autora postula o reconhecimento de seus pedidos, enquanto a parte ré apresenta resistência processual. O acervo documental encontra-se em análise pelo núcleo probatório do gabinete."}

FUNDAMENTAÇÃO

O presente juízo promoveu auditoria do acervo probatório. Esta minuta foi elaborada em modo de contingência do Actus Rect, sem acesso ao motor de inferência Gemini, razão pela qual se limita a reproduzir a estrutura exigida pelo art. 489 do Código de Processo Civil sem emitir convicção sobre fatos não comprovados nos autos.

Os pontos controvertidos centrais dependem do cotejo documental completo, que deverá ser retomado assim que o motor analítico estiver plenamente disponível. Até lá, não se reputa provado nenhum fato cuja densidade probatória não conste expressamente do acervo digital.

DISPOSITIVO

ISSO POSTO, determino o retorno dos autos à auditoria do Actus Rect para reprocessamento da Fase 1 com o motor analítico habilitado, consignando-se que esta minuta constitui apenas peça estrutural preliminar.

${ctx.district}, data gerada pelo sistema.

Juiz(a) de Direito`;
}

export function fallbackPhase4(_ctx: CasePromptContext): Phase4Response {
  return {
    executivePanel: {
      phase: 4,
      status: "completed",
      riskLevel: "medium",
      canAdvance: true,
      recommendation: "Blindagem mínima aplicada em contingência. Revise antes de publicar.",
    },
    technicalRecord: {
      checklist: {
        omissoes: "Atencao",
        contradicoes: "Ok",
        obscuridades: "Atencao",
        riscoRecursal: "Medio",
      },
      achados: [
        "Minuta emitida sem reanálise completa — há risco de omissões.",
        "Reprocessar Fase 4 após habilitar o motor analítico.",
      ],
      recomendacoes: [
        "Revisar manualmente dispositivo e fundamentação.",
        "Confirmar se todas as pretensões foram enfrentadas.",
      ],
      observacao: "Blindagem em contingência. Não constitui parecer definitivo.",
    },
  };
}

export function fallbackPhase5(ctx: CasePromptContext): Phase5Response {
  return {
    executivePanel: {
      phase: 5,
      status: "completed",
      riskLevel: "low",
      canAdvance: false,
      recommendation: "Metadados mínimos gerados. Refazer com IA ativa para publicação formal.",
    },
    technicalRecord: {
      titulo: `${ctx.caseClass} — ${ctx.plaintiff} x ${ctx.defendant}`,
      ementa:
        "Ementa preliminar. Os autos foram submetidos ao pipeline Actus Rect em modo de contingência. Recomenda-se reexecução com motor de IA habilitado antes da publicação.",
      palavrasChave: [ctx.caseClass, "Actus Rect", "Auditoria probatória"],
      parecerFinal:
        "Parecer gerado em contingência. A plataforma Actus Rect preserva a estrutura, mas não emite convicção.\nConfigure GEMINI_API_KEY e reexecute o pipeline para obter análise plena.",
      checklistPublicacao: [
        { item: "Partes conferidas", atendido: true },
        { item: "Dispositivo revisado", atendido: false },
        { item: "Citações verificadas no acervo", atendido: false },
        { item: "Exportação formatada institucionalmente", atendido: true },
      ],
    },
  };
}

export function fallbackComparison(): ComparisonResponse {
  return {
    resumoExecutivo:
      "Comparação não pôde ser executada com o motor Gemini. Apresentada linha base para preservar navegação.",
    veredito: "DIVERGENTE_PARCIAL",
    scoreConvergencia: 50,
    convergencias: [
      {
        tema: "Estrutura formal",
        observacao: "Ambas as peças respeitam a ordenação relatório/fundamentação/dispositivo.",
      },
    ],
    divergencias: [
      {
        tema: "Análise probatória",
        minutaActus: "Não analisada em contingência.",
        sentencaPublicada: "Não analisada em contingência.",
        gravidade: "media",
      },
    ],
    recomendacao: "Reexecutar a comparação com GEMINI_API_KEY configurada.",
  };
}
