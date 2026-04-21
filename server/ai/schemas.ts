/**
 * Actus Rect - JSON schemas for structured Gemini responses.
 *
 * Each phase has: (a) a response schema passed to Gemini via responseSchema,
 * (b) a TypeScript interface consumers can rely on, and (c) a deterministic
 * fallback used whenever the model is unavailable or fails to respond.
 */

import { Type } from "@google/genai";

export interface Phase1Response {
  executivePanel: {
    phase: 1;
    status: "completed";
    classification: string;
    riskLevel: "low" | "medium" | "high";
    maturityLevel: "low" | "medium" | "high";
    canAdvance: boolean;
    centralReason: string;
    pendingIssues: string[];
    recommendation: string;
    nextAction: string;
  };
  technicalRecord: {
    identificacao: string;
    higieneProcessual: string;
    fatosProvados: string[];
    fatosNaoProvados: string[];
    mapaControversia: Array<{
      fato: string;
      tipo: "alegacao" | "prova" | "inferencia" | "lacuna";
      status: "PROVADO" | "PARCIAL" | "CONTROVERSO" | "NAO_LOCALIZADO";
      fonte: string;
      confianca: number;
    }>;
    insight: string;
  };
}

export const phase1Schema = {
  type: Type.OBJECT,
  properties: {
    executivePanel: {
      type: Type.OBJECT,
      properties: {
        phase: { type: Type.INTEGER },
        status: { type: Type.STRING },
        classification: { type: Type.STRING },
        riskLevel: { type: Type.STRING, enum: ["low", "medium", "high"] },
        maturityLevel: { type: Type.STRING, enum: ["low", "medium", "high"] },
        canAdvance: { type: Type.BOOLEAN },
        centralReason: { type: Type.STRING },
        pendingIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
        recommendation: { type: Type.STRING },
        nextAction: { type: Type.STRING },
      },
      required: [
        "phase",
        "status",
        "classification",
        "riskLevel",
        "maturityLevel",
        "canAdvance",
        "centralReason",
        "pendingIssues",
        "recommendation",
        "nextAction",
      ],
    },
    technicalRecord: {
      type: Type.OBJECT,
      properties: {
        identificacao: { type: Type.STRING },
        higieneProcessual: { type: Type.STRING },
        fatosProvados: { type: Type.ARRAY, items: { type: Type.STRING } },
        fatosNaoProvados: { type: Type.ARRAY, items: { type: Type.STRING } },
        mapaControversia: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              fato: { type: Type.STRING },
              tipo: { type: Type.STRING, enum: ["alegacao", "prova", "inferencia", "lacuna"] },
              status: { type: Type.STRING, enum: ["PROVADO", "PARCIAL", "CONTROVERSO", "NAO_LOCALIZADO"] },
              fonte: { type: Type.STRING },
              confianca: { type: Type.INTEGER },
            },
            required: ["fato", "tipo", "status", "fonte", "confianca"],
          },
        },
        insight: { type: Type.STRING },
      },
      required: [
        "identificacao",
        "higieneProcessual",
        "fatosProvados",
        "fatosNaoProvados",
        "mapaControversia",
        "insight",
      ],
    },
  },
  required: ["executivePanel", "technicalRecord"],
};

export interface Phase2Response {
  executivePanel: {
    phase: 2;
    status: "completed";
    riskLevel: "low" | "medium" | "high";
    canAdvance: boolean;
    recommendation: string;
  };
  technicalRecord: {
    preliminares: Array<{ tema: string; status: string; fundamento: string }>;
    merito: string[];
    pontosControversos: string[];
    dispositivo: string;
  };
}

export const phase2Schema = {
  type: Type.OBJECT,
  properties: {
    executivePanel: {
      type: Type.OBJECT,
      properties: {
        phase: { type: Type.INTEGER },
        status: { type: Type.STRING },
        riskLevel: { type: Type.STRING, enum: ["low", "medium", "high"] },
        canAdvance: { type: Type.BOOLEAN },
        recommendation: { type: Type.STRING },
      },
      required: ["phase", "status", "riskLevel", "canAdvance", "recommendation"],
    },
    technicalRecord: {
      type: Type.OBJECT,
      properties: {
        preliminares: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              tema: { type: Type.STRING },
              status: { type: Type.STRING },
              fundamento: { type: Type.STRING },
            },
            required: ["tema", "status", "fundamento"],
          },
        },
        merito: { type: Type.ARRAY, items: { type: Type.STRING } },
        pontosControversos: { type: Type.ARRAY, items: { type: Type.STRING } },
        dispositivo: { type: Type.STRING },
      },
      required: ["preliminares", "merito", "pontosControversos", "dispositivo"],
    },
  },
  required: ["executivePanel", "technicalRecord"],
};

export interface Phase4Response {
  executivePanel: {
    phase: 4;
    status: "completed";
    riskLevel: "low" | "medium" | "high";
    canAdvance: boolean;
    recommendation: string;
  };
  technicalRecord: {
    checklist: {
      omissoes: "Ok" | "Atencao" | "Falha";
      contradicoes: "Ok" | "Atencao" | "Falha";
      obscuridades: "Ok" | "Atencao" | "Falha";
      riscoRecursal: "Baixo" | "Medio" | "Alto";
    };
    achados: string[];
    recomendacoes: string[];
    observacao: string;
  };
}

export const phase4Schema = {
  type: Type.OBJECT,
  properties: {
    executivePanel: {
      type: Type.OBJECT,
      properties: {
        phase: { type: Type.INTEGER },
        status: { type: Type.STRING },
        riskLevel: { type: Type.STRING, enum: ["low", "medium", "high"] },
        canAdvance: { type: Type.BOOLEAN },
        recommendation: { type: Type.STRING },
      },
      required: ["phase", "status", "riskLevel", "canAdvance", "recommendation"],
    },
    technicalRecord: {
      type: Type.OBJECT,
      properties: {
        checklist: {
          type: Type.OBJECT,
          properties: {
            omissoes: { type: Type.STRING },
            contradicoes: { type: Type.STRING },
            obscuridades: { type: Type.STRING },
            riscoRecursal: { type: Type.STRING },
          },
          required: ["omissoes", "contradicoes", "obscuridades", "riscoRecursal"],
        },
        achados: { type: Type.ARRAY, items: { type: Type.STRING } },
        recomendacoes: { type: Type.ARRAY, items: { type: Type.STRING } },
        observacao: { type: Type.STRING },
      },
      required: ["checklist", "achados", "recomendacoes", "observacao"],
    },
  },
  required: ["executivePanel", "technicalRecord"],
};

export interface Phase5Response {
  executivePanel: {
    phase: 5;
    status: "completed";
    riskLevel: "low";
    canAdvance: false;
    recommendation: string;
  };
  technicalRecord: {
    titulo: string;
    ementa: string;
    palavrasChave: string[];
    parecerFinal: string;
    checklistPublicacao: Array<{ item: string; atendido: boolean }>;
  };
}

export const phase5Schema = {
  type: Type.OBJECT,
  properties: {
    executivePanel: {
      type: Type.OBJECT,
      properties: {
        phase: { type: Type.INTEGER },
        status: { type: Type.STRING },
        riskLevel: { type: Type.STRING },
        canAdvance: { type: Type.BOOLEAN },
        recommendation: { type: Type.STRING },
      },
      required: ["phase", "status", "riskLevel", "canAdvance", "recommendation"],
    },
    technicalRecord: {
      type: Type.OBJECT,
      properties: {
        titulo: { type: Type.STRING },
        ementa: { type: Type.STRING },
        palavrasChave: { type: Type.ARRAY, items: { type: Type.STRING } },
        parecerFinal: { type: Type.STRING },
        checklistPublicacao: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              item: { type: Type.STRING },
              atendido: { type: Type.BOOLEAN },
            },
            required: ["item", "atendido"],
          },
        },
      },
      required: ["titulo", "ementa", "palavrasChave", "parecerFinal", "checklistPublicacao"],
    },
  },
  required: ["executivePanel", "technicalRecord"],
};

export interface ComparisonResponse {
  resumoExecutivo: string;
  veredito: "CONVERGENTE" | "DIVERGENTE_PARCIAL" | "DIVERGENTE";
  scoreConvergencia: number;
  convergencias: Array<{ tema: string; observacao: string }>;
  divergencias: Array<{ tema: string; minutaActus: string; sentencaPublicada: string; gravidade: "baixa" | "media" | "alta" }>;
  recomendacao: string;
}

export const comparisonSchema = {
  type: Type.OBJECT,
  properties: {
    resumoExecutivo: { type: Type.STRING },
    veredito: { type: Type.STRING, enum: ["CONVERGENTE", "DIVERGENTE_PARCIAL", "DIVERGENTE"] },
    scoreConvergencia: { type: Type.INTEGER },
    convergencias: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tema: { type: Type.STRING },
          observacao: { type: Type.STRING },
        },
        required: ["tema", "observacao"],
      },
    },
    divergencias: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tema: { type: Type.STRING },
          minutaActus: { type: Type.STRING },
          sentencaPublicada: { type: Type.STRING },
          gravidade: { type: Type.STRING, enum: ["baixa", "media", "alta"] },
        },
        required: ["tema", "minutaActus", "sentencaPublicada", "gravidade"],
      },
    },
    recomendacao: { type: Type.STRING },
  },
  required: [
    "resumoExecutivo",
    "veredito",
    "scoreConvergencia",
    "convergencias",
    "divergencias",
    "recomendacao",
  ],
};
