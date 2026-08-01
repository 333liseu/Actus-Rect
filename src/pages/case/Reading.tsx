import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Search,
  ShieldCheck,
  ArrowRight,
  CheckCircle,
  Play,
  Plus,
} from "lucide-react";
import { useAppStore } from "../../store";
import { TRIAGE_PIECES, type Piece } from "./Triage";

const HL_BG: Record<string, string> = {
  emerald: "rgba(16,185,129,0.08)",
  amber: "rgba(245,158,11,0.09)",
  blue: "rgba(59,130,246,0.08)",
  rose: "rgba(244,63,94,0.08)",
  violet: "rgba(139,92,246,0.08)",
  slate: "rgba(100,116,139,0.08)",
};
const HL_BORDER: Record<string, string> = {
  emerald: "#059669",
  amber: "#d97706",
  blue: "#2563eb",
  rose: "#e11d48",
  violet: "#7c3aed",
  slate: "#475569",
};

const PI_BODY = [
  "Excelentíssimo Senhor Doutor Juiz de Direito da 18ª Vara Cível e Ambiental da Comarca de Goiânia — Estado de Goiás.",
  "M. OLIVEIRA, brasileiro, casado, engenheiro civil, portador do RG nº 5.482.117 SSP/GO, vem, por intermédio de seu procurador que esta subscreve, propor a presente AÇÃO DECLARATÓRIA C/C REPETIÇÃO DE INDÉBITO E INDENIZAÇÃO POR DANOS MORAIS em face de ALFA SEGUROS S.A.",
  "DOS FATOS. Em 12 de março de 2022, o Autor firmou com a Ré contrato de prestação de serviços técnicos de consultoria em seguros patrimoniais, mediante proposta digital aceita eletronicamente, no valor total de R$ 48.000,00, quitados em parcela única.",
  "Restou ajustado entre as partes, conforme correspondência eletrônica em 14/03/2022, que o prazo de entrega seria de 15 (quinze) dias corridos a contar do pagamento (fl. 31).",
  "Transcorrido o prazo sem comunicação, o Autor notificou extrajudicialmente a Ré em 18/08/2022 (fl. 47), sem obter resposta ou providência.",
  "A conduta omissiva causou abalo psíquico relevante, frustração das expectativas legitimamente formadas e comprometimento financeiro, caracterizando dano moral indenizável.",
  "DO DIREITO. Aplicam-se as disposições do Código Civil (arts. 389 e 475) e do Código de Defesa do Consumidor.",
  "DOS PEDIDOS. Requer-se: rescisão do contrato por culpa exclusiva da Ré; restituição integral de R$ 48.000,00 corrigidos; indenização por dano moral ≥ R$ 25.000,00; custas e honorários sucumbenciais.",
];

const CT_BODY = [
  "Excelentíssimo Senhor Juiz de Direito da 18ª Vara Cível e Ambiental.",
  "ALFA SEGUROS S.A., já qualificada nos autos em epígrafe, vem, por intermédio de seu advogado infra-assinado, apresentar CONTESTAÇÃO aos termos da ação proposta por M. OLIVEIRA.",
  "PRELIMINARMENTE. Impugna-se o valor da causa, que não reflete o proveito econômico pretendido, bem como a ausência de interesse processual quanto ao pedido de declaração de rescisão, uma vez inexistente mora configurada.",
  "DO MÉRITO. Não prospera a tese autoral quanto ao prazo de 15 dias. O contrato celebrado entre as partes, especificamente em seu Parágrafo Primeiro (fl. 14), é expresso ao estabelecer prazo de execução de até 90 (noventa) dias corridos.",
  "Referida previsão contratual afasta integralmente a caracterização de mora no período reclamado, sendo insustentável juridicamente a pretensão autoral.",
  "A mensagem eletrônica citada pelo autor (fl. 31) não possui força vinculante para alterar o prazo contratualmente ajustado, tratando-se de tratativa informal insuscetível de modificar o instrumento escrito.",
  "QUANTO AO DANO MORAL, a parte autora não se desincumbiu do ônus de comprovar o alegado abalo psíquico, limitando-se a afirmações genéricas. Mero inadimplemento contratual, ainda que existisse, não gera dano moral in re ipsa.",
  "DOS PEDIDOS. Requer-se o acolhimento das preliminares e, no mérito, a total improcedência dos pedidos, com condenação do autor em custas e honorários de sucumbência.",
];

const DEC_BODY = [
  "PROCESSO Nº 5024781-37.2024.8.09.0051",
  "Trata-se de ação declaratória c/c repetição de indébito e indenização por danos morais proposta por M. OLIVEIRA em face de ALFA SEGUROS S.A.",
  "Citada a parte ré, apresentou contestação tempestiva, arguindo preliminar de impugnação ao valor da causa e, no mérito, divergência sobre o prazo contratual de entrega.",
  "Em réplica, o autor impugnou os termos da contestação e ratificou os pedidos iniciais.",
  "É o breve relatório. DECIDO.",
  "As partes são legítimas e estão regularmente representadas. Rejeito a preliminar de impugnação ao valor da causa, mantendo-se o valor atribuído à inicial, eis que condizente com o proveito econômico pretendido.",
  "Presentes as condições da ação e os pressupostos processuais. Não havendo outras preliminares, dou o feito por SANEADO.",
  "Fixo como pontos controvertidos: (i) o prazo efetivamente ajustado entre as partes para entrega do objeto contratual; (ii) a caracterização ou não da mora da parte requerida; (iii) a ocorrência e extensão do alegado dano moral.",
  "DEFIRO a produção de prova documental suplementar e oral, designando audiência de instrução e julgamento. Intimem-se as partes para, no prazo de 15 dias, apresentarem rol de testemunhas.",
  "Cumpra-se.",
];

const LAU_BODY = [
  "LAUDO PERICIAL — Autos nº 5024781-37.2024.8.09.0051",
  "OBJETO DA PERÍCIA. Análise técnica do instrumento contratual celebrado entre as partes, especificamente quanto às cláusulas de prazo e escopo, bem como verificação da autenticidade das correspondências eletrônicas juntadas à fl. 31.",
  "METODOLOGIA. O presente laudo utilizou análise documental comparativa, exame grafotécnico do contrato físico, e verificação de metadados dos arquivos eletrônicos fornecidos pelas partes mediante cadeia de custódia digital.",
  "QUESITO 1 (autor): O prazo de 15 dias foi pactuado entre as partes? RESPOSTA: Não há evidência documental que estabeleça formalmente prazo de 15 dias. A troca de mensagens eletrônicas (fl. 31) contém menção à expectativa informal do autor, sem manifestação expressa de aceitação pela ré.",
  "QUESITO 2 (réu): O contrato físico estabelece prazo de 90 dias? RESPOSTA: Sim. O instrumento contratual de fl. 14, em seu Parágrafo Primeiro, é expresso ao estabelecer prazo máximo de execução de 90 (noventa) dias corridos a contar do pagamento.",
  "CONCLUSÃO. O prazo contratualmente ajustado é de 90 dias. A mensagem eletrônica de fl. 31 não possui força suficiente para desconstituir a cláusula escrita.",
  "Goiânia, 30 de setembro de 2024. Perito Judicial designado.",
];

const RP_BODY = [
  "Excelentíssimo Senhor Juiz de Direito da 18ª Vara Cível e Ambiental.",
  "M. OLIVEIRA, já qualificado, vem apresentar RÉPLICA à contestação oferecida por ALFA SEGUROS S.A.",
  "DAS PRELIMINARES. As preliminares suscitadas não merecem acolhida, porquanto o valor da causa corresponde exatamente ao proveito econômico pretendido, não havendo qualquer óbice ao seu processamento.",
  "DO MÉRITO. A tese defensiva fundamenta-se em interpretação literal e descontextualizada do Parágrafo Primeiro do contrato, ignorando a conduta posterior das partes, que confirmou o prazo de 15 dias mediante troca de mensagens eletrônicas (fl. 31).",
  "Nos termos do art. 113 do Código Civil, os negócios jurídicos devem ser interpretados conforme a boa-fé e os usos do lugar de sua celebração, privilegiando-se a intenção efetiva das partes em detrimento da forma.",
  "DO DANO MORAL. A extensão do abalo psíquico do autor é demonstrada pelo comportamento omissivo reiterado da ré, pela necessidade de socorrer-se do Poder Judiciário e pela quebra de expectativa legítima em negócio envolvendo quantia relevante.",
  "DOS PEDIDOS. Reitera-se integralmente os pedidos formulados na petição inicial.",
];

interface PieceContent {
  body: string[];
  highlights: { paragraph: number; color: string; label: string }[];
}

const PIECE_CONTENT: Record<string, PieceContent> = {
  pi: {
    body: PI_BODY,
    highlights: [
      { paragraph: 2, color: "emerald", label: "FATO" },
      { paragraph: 3, color: "amber", label: "DIVERGÊNCIA" },
      { paragraph: 4, color: "blue", label: "PROVA" },
      { paragraph: 5, color: "rose", label: "DANO" },
      { paragraph: 6, color: "violet", label: "FUNDAMENTO" },
      { paragraph: 7, color: "blue", label: "PEDIDO" },
    ],
  },
  ct: {
    body: CT_BODY,
    highlights: [
      { paragraph: 2, color: "amber", label: "PRELIMINAR" },
      { paragraph: 3, color: "violet", label: "TESE" },
      { paragraph: 4, color: "blue", label: "PROVA" },
      { paragraph: 6, color: "rose", label: "IMPUGNAÇÃO" },
    ],
  },
  dec: {
    body: DEC_BODY,
    highlights: [
      { paragraph: 5, color: "violet", label: "FUNDAMENTO" },
      { paragraph: 7, color: "blue", label: "CONTROVERSO" },
      { paragraph: 8, color: "amber", label: "DETERMINAÇÃO" },
    ],
  },
  lau: {
    body: LAU_BODY,
    highlights: [
      { paragraph: 1, color: "violet", label: "OBJETO" },
      { paragraph: 3, color: "blue", label: "RESPOSTA" },
      { paragraph: 5, color: "emerald", label: "CONCLUSÃO" },
    ],
  },
  rp: {
    body: RP_BODY,
    highlights: [
      { paragraph: 3, color: "amber", label: "CONTRARRAZÃO" },
      { paragraph: 4, color: "violet", label: "FUNDAMENTO" },
      { paragraph: 5, color: "rose", label: "DANO" },
    ],
  },
};

interface NavItem {
  key: string;
  label: string;
  icon: string;
  color?: string;
}

const NAV_BY_KIND: Record<string, NavItem[]> = {
  inicial: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "facts", label: "Fatos narrados", icon: "file-text", color: "emerald" },
    { key: "legal", label: "Fundamentos jurídicos", icon: "scale", color: "violet" },
    { key: "requests", label: "Pedidos", icon: "arrow-right", color: "blue" },
    { key: "evidence", label: "Provas mencionadas", icon: "shield-check", color: "blue" },
    { key: "prelim", label: "Preliminares", icon: "alert-triangle", color: "amber" },
    { key: "sensitive", label: "Pontos sensíveis", icon: "alert-triangle", color: "rose" },
    { key: "notes", label: "Anotações do gabinete", icon: "file-spreadsheet" },
  ],
  contestacao: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "prelim", label: "Preliminares", icon: "alert-triangle", color: "amber" },
    { key: "facts", label: "Impugnações de fato", icon: "file-text", color: "rose" },
    { key: "theses", label: "Teses de mérito", icon: "scale", color: "violet" },
    { key: "prescr", label: "Prescrição / decadência", icon: "clock", color: "amber" },
    { key: "evidence", label: "Provas defensivas", icon: "shield-check", color: "blue" },
    { key: "requests", label: "Pedidos defensivos", icon: "arrow-right", color: "blue" },
    { key: "sensitive", label: "Pontos sensíveis", icon: "alert-triangle", color: "rose" },
    { key: "notes", label: "Anotações do gabinete", icon: "file-spreadsheet" },
  ],
  decisao: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "report", label: "Relatório", icon: "file-text", color: "slate" },
    { key: "legal", label: "Fundamentação", icon: "scale", color: "violet" },
    { key: "orders", label: "Determinações", icon: "check-circle", color: "emerald" },
    { key: "deadlines", label: "Prazos e efeitos", icon: "clock", color: "amber" },
    { key: "pending", label: "Pendências", icon: "alert-triangle", color: "rose" },
    { key: "notes", label: "Anotações", icon: "file-spreadsheet" },
  ],
  laudo: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "object", label: "Objeto da perícia", icon: "file-text", color: "violet" },
    { key: "method", label: "Metodologia", icon: "cpu", color: "blue" },
    { key: "conclusions", label: "Conclusões", icon: "check-circle", color: "emerald" },
    { key: "quesitos", label: "Respostas aos quesitos", icon: "file-spreadsheet", color: "blue" },
    { key: "weakness", label: "Fragilidades", icon: "alert-triangle", color: "rose" },
    { key: "notes", label: "Anotações", icon: "file-spreadsheet" },
  ],
  replica: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "prelim", label: "Resposta às preliminares", icon: "alert-triangle", color: "amber" },
    { key: "counter", label: "Contrarrazões de mérito", icon: "scale", color: "violet" },
    { key: "evidence", label: "Provas reforçadas", icon: "shield-check", color: "blue" },
    { key: "notes", label: "Anotações", icon: "file-spreadsheet" },
  ],
  documentos: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "index", label: "Índice de documentos", icon: "folder-open", color: "slate" },
    { key: "key", label: "Documentos-chave", icon: "shield-check", color: "emerald" },
    { key: "notes", label: "Anotações", icon: "file-spreadsheet" },
  ],
  alegacoes: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "theses", label: "Teses reiteradas", icon: "scale", color: "violet" },
    { key: "evidence", label: "Provas destacadas", icon: "shield-check", color: "blue" },
    { key: "closing", label: "Pedido final", icon: "arrow-right", color: "emerald" },
    { key: "notes", label: "Anotações", icon: "file-spreadsheet" },
  ],
  certidao: [
    { key: "overview", label: "Visão geral", icon: "layout-dashboard" },
    { key: "content", label: "Conteúdo", icon: "file-text", color: "slate" },
    { key: "effects", label: "Efeitos", icon: "clock", color: "amber" },
    { key: "notes", label: "Anotações", icon: "file-spreadsheet" },
  ],
};

const CHAPTERS_BY_KIND: Record<string, { num: string; label: string; page: number }[]> = {
  inicial: [
    { num: "I", label: "Do contrato e pagamento", page: 3 },
    { num: "II", label: "Do inadimplemento", page: 5 },
    { num: "III", label: "Da notificação extrajudicial", page: 7 },
    { num: "IV", label: "Do dano moral", page: 9 },
  ],
  contestacao: [
    { num: "I", label: "Preliminares", page: 97 },
    { num: "II", label: "Do prazo contratual", page: 102 },
    { num: "III", label: "Ausência de mora", page: 115 },
    { num: "IV", label: "Do dano moral — inaplicabilidade", page: 125 },
  ],
  decisao: [
    { num: "I", label: "Relatório", page: 226 },
    { num: "II", label: "Saneamento", page: 228 },
    { num: "III", label: "Pontos controvertidos", page: 230 },
    { num: "IV", label: "Determinações", page: 232 },
  ],
  laudo: [
    { num: "I", label: "Objeto e metodologia", page: 243 },
    { num: "II", label: "Análise contratual", page: 255 },
    { num: "III", label: "Análise eletrônica", page: 275 },
    { num: "IV", label: "Quesitos e conclusão", page: 290 },
  ],
  replica: [
    { num: "I", label: "Das preliminares", page: 212 },
    { num: "II", label: "Contrarrazões", page: 217 },
    { num: "III", label: "Reiteração dos pedidos", page: 223 },
  ],
  documentos: [
    { num: "I", label: "Instrumento contratual", page: 29 },
    { num: "II", label: "Comprovantes bancários", page: 42 },
    { num: "III", label: "Correspondência eletrônica", page: 68 },
    { num: "IV", label: "Notificação extrajudicial", page: 85 },
  ],
  alegacoes: [
    { num: "I", label: "Síntese do processo", page: 299 },
    { num: "II", label: "Análise probatória", page: 303 },
    { num: "III", label: "Pedido final", page: 309 },
  ],
  certidao: [
    { num: "I", label: "Termo de audiência", page: 234 },
    { num: "II", label: "Manifestações das partes", page: 237 },
  ],
};

interface AnalyticRow {
  text: string;
  anchor: string;
  strong?: boolean;
  weak?: boolean;
}

interface AnalyticBlockData {
  title: string;
  color: string;
  count: number;
  defaultOpen?: boolean;
  rows: AnalyticRow[];
}

function analyticBlocksForKind(kind: string): AnalyticBlockData[] {
  if (kind === "inicial") return [
    { title: "Fatos alegados", color: "emerald", count: 6, defaultOpen: true, rows: [
      { strong: true, text: "Contratação em 12/03/2022 via proposta digital com aceite eletrônico", anchor: "fl. 3" },
      { strong: true, text: "Pagamento integral de R$ 48.000,00 em parcela única", anchor: "fl. 3" },
      { text: "Prazo ajustado de 15 dias corridos", anchor: "fl. 4" },
      { text: "Inadimplemento da Requerida após decurso do prazo", anchor: "fl. 5" },
      { text: "Notificação extrajudicial em 18/08/2022", anchor: "fl. 5" },
      { weak: true, text: "Abalo psíquico relevante e frustração de expectativas", anchor: "fl. 6" },
    ]},
    { title: "Fatos com lastro documental", color: "emerald", count: 4, rows: [
      { strong: true, text: "Contrato firmado digitalmente", anchor: "fl. 14 — Contrato" },
      { strong: true, text: "Comprovante de transferência bancária", anchor: "fl. 22 — TED" },
      { strong: true, text: "Histórico de mensagens eletrônicas", anchor: "fl. 31 — WhatsApp" },
      { strong: true, text: "Aviso de recebimento da notificação", anchor: "fl. 47 — AR" },
    ]},
    { title: "Fatos sem prova suficiente", color: "amber", count: 2, rows: [
      { weak: true, text: "Prazo de 15 dias — contrato anexo prevê 90 dias (Parágrafo Primeiro, fl. 14)", anchor: "divergência" },
      { weak: true, text: "Dano moral alegado — sem documentação médica ou testemunhal", anchor: "fl. 6" },
    ]},
    { title: "Pedidos identificados", color: "blue", count: 4, rows: [
      { text: "Declaração de rescisão contratual por culpa da Ré", anchor: "fl. 20" },
      { text: "Restituição integral de R$ 48.000,00 + correção + juros", anchor: "fl. 21" },
      { text: "Indenização por dano moral ≥ R$ 25.000,00", anchor: "fl. 22" },
      { text: "Custas e honorários sucumbenciais", anchor: "fl. 23" },
    ]},
    { title: "Fundamentos jurídicos usados", color: "violet", count: 3, rows: [
      { text: "Art. 389 do Código Civil — perdas e danos no inadimplemento", anchor: "fl. 12" },
      { text: "Art. 475 do Código Civil — resolução por inexecução", anchor: "fl. 13" },
      { text: "CDC — caracterização da relação de consumo", anchor: "fl. 15" },
    ]},
    { title: "Fragilidades técnicas", color: "rose", count: 3, rows: [
      { weak: true, text: "Divergência relevante sobre o prazo (15 vs 90 dias) não enfrentada", anchor: "crítico" },
      { weak: true, text: "Pedido de dano moral sem fundamentação fática específica", anchor: "formal" },
      { weak: true, text: "Print de WhatsApp sem autenticação formal", anchor: "probatório" },
    ]},
    { title: "Perguntas em aberto", color: "slate", count: 3, rows: [
      { text: "Houve prorrogação tácita do prazo?", anchor: "esclarecer" },
      { text: "O autor sofreu prejuízos patrimoniais além da restituição?", anchor: "esclarecer" },
      { text: "A mensagem de fl. 31 foi formalmente aceita?", anchor: "esclarecer" },
    ]},
  ];

  if (kind === "contestacao") return [
    { title: "Teses defensivas centrais", color: "violet", count: 3, defaultOpen: true, rows: [
      { strong: true, text: "Prazo contratual é de 90 dias, afastando a mora", anchor: "fl. 102" },
      { strong: true, text: "Mensagem eletrônica não tem força vinculante", anchor: "fl. 118" },
      { strong: true, text: "Dano moral exige prova concreta — não há in re ipsa", anchor: "fl. 128" },
    ]},
    { title: "Preliminares levantadas", color: "amber", count: 2, rows: [
      { text: "Impugnação ao valor da causa", anchor: "fl. 97" },
      { text: "Ausência de interesse processual parcial", anchor: "fl. 99" },
    ]},
    { title: "Impugnações principais", color: "rose", count: 4, rows: [
      { weak: true, text: "Prazo de 15 dias — não pactuado formalmente", anchor: "fl. 103" },
      { weak: true, text: "Inadimplemento — não configurado", anchor: "fl. 115" },
      { weak: true, text: "Dano moral — fundamentação genérica", anchor: "fl. 125" },
      { weak: true, text: "Valor pleiteado excessivo e desproporcional", anchor: "fl. 130" },
    ]},
    { title: "Perguntas em aberto", color: "slate", count: 2, rows: [
      { text: "Houve comunicação da ré antes do vencimento dos 90 dias?", anchor: "esclarecer" },
      { text: "Existe previsão contratual de prorrogação automática?", anchor: "esclarecer" },
    ]},
  ];

  if (kind === "decisao") return [
    { title: "Comandos judiciais", color: "emerald", count: 4, defaultOpen: true, rows: [
      { strong: true, text: "Rejeição da preliminar de impugnação ao valor da causa", anchor: "fl. 228" },
      { strong: true, text: "Feito saneado — presentes pressupostos processuais", anchor: "fl. 229" },
      { strong: true, text: "Designação de audiência de instrução e julgamento", anchor: "fl. 232" },
      { strong: true, text: "Deferimento de prova oral e documental suplementar", anchor: "fl. 232" },
    ]},
    { title: "Pontos controvertidos fixados", color: "violet", count: 3, rows: [
      { text: "Prazo efetivamente ajustado entre as partes", anchor: "fl. 230" },
      { text: "Caracterização ou não da mora", anchor: "fl. 230" },
      { text: "Ocorrência e extensão do dano moral", anchor: "fl. 231" },
    ]},
    { title: "Perguntas em aberto", color: "slate", count: 2, rows: [
      { text: "Cabem quesitos suplementares para a perícia designada?", anchor: "esclarecer" },
      { text: "Há interesse em conciliação antes da instrução?", anchor: "esclarecer" },
    ]},
  ];

  if (kind === "laudo") return [
    { title: "Conclusões", color: "emerald", count: 2, defaultOpen: true, rows: [
      { strong: true, text: "Prazo contratual ajustado é de 90 dias", anchor: "fl. 295" },
      { strong: true, text: "Mensagem de fl. 31 não desconstitui cláusula escrita", anchor: "fl. 296" },
    ]},
    { title: "Respostas aos quesitos", color: "blue", count: 6, rows: [
      { text: "Q1 (autor) — Prazo de 15 dias: não há evidência formal", anchor: "fl. 290" },
      { text: "Q2 (autor) — Contrato é ambíguo? Não", anchor: "fl. 291" },
      { text: "Q3 (réu)   — Prazo de 90 dias no contrato: confirmado", anchor: "fl. 292" },
      { text: "Q4 (réu)   — Cadeia de custódia das mensagens: íntegra", anchor: "fl. 293" },
      { text: "Q5 (juízo) — Houve prorrogação tácita? Não identificada", anchor: "fl. 294" },
      { text: "Q6 (juízo) — Há vícios contratuais? Nenhum detectado", anchor: "fl. 294" },
    ]},
    { title: "Perguntas em aberto", color: "slate", count: 1, rows: [
      { text: "Cabe nova diligência para ouvir testemunhas da negociação?", anchor: "esclarecer" },
    ]},
  ];

  if (kind === "replica") return [
    { title: "Contrarrazões principais", color: "violet", count: 3, defaultOpen: true, rows: [
      { strong: true, text: "Interpretação literal do contrato descontextualiza a conduta posterior", anchor: "fl. 217" },
      { strong: true, text: "Art. 113 CC privilegia a boa-fé sobre a forma", anchor: "fl. 219" },
      { strong: true, text: "Conduta omissiva da ré justifica o dano moral", anchor: "fl. 222" },
    ]},
    { title: "Perguntas em aberto", color: "slate", count: 1, rows: [
      { text: "Existem testemunhas capazes de confirmar o prazo de 15 dias?", anchor: "esclarecer" },
    ]},
  ];

  return [
    { title: "Resumo da peça", color: "slate", count: 1, defaultOpen: true, rows: [
      { text: "Documento secundário — ler em conjunto com a peça principal.", anchor: "contexto" },
    ]},
    { title: "Itens relevantes", color: "emerald", count: 2, rows: [
      { strong: true, text: "Item 1 — verificar correlação probatória", anchor: "bloco" },
      { strong: true, text: "Item 2 — citado em contradita", anchor: "bloco" },
    ]},
    { title: "Perguntas em aberto", color: "slate", count: 1, rows: [
      { text: "Essa peça deve ser classificada como juntada ou certidão?", anchor: "triagem" },
    ]},
  ];
}

function getSummaryForKind(kind: string): string {
  const map: Record<string, string> = {
    inicial: "A parte autora sustenta ter celebrado contrato de consultoria em 12/03/2022, por R$ 48.000,00, com prazo de entrega alegado de 15 dias (fl. 31). Relata inadimplemento, notificação extrajudicial (fl. 47) e pleiteia rescisão, restituição integral, indenização por dano moral de R$ 25.000,00 e honorários.",
    contestacao: "A parte ré sustenta que o prazo contratual é de 90 dias (Parágrafo Primeiro, fl. 14), afastando a mora. Nega força vinculante às mensagens eletrônicas (fl. 31) e impugna o dano moral por ausência de prova concreta. Requer improcedência total com condenação em honorários.",
    decisao: "O juízo rejeitou a preliminar de impugnação ao valor da causa, saneou o feito e fixou três pontos controvertidos: prazo efetivamente ajustado, caracterização de mora e extensão do dano moral. Designou audiência de instrução e deferiu prova oral e documental.",
    laudo: "A perícia concluiu que o prazo contratual ajustado é de 90 dias, conforme o Parágrafo Primeiro do contrato, e que a mensagem eletrônica de fl. 31 não desconstitui a cláusula escrita. Reconhece integridade do instrumento e dos metadados das mensagens.",
    replica: "A parte autora rechaça as preliminares, sustenta que a interpretação literal do contrato ignora a conduta posterior das partes e invoca o art. 113 do CC para privilegiar a boa-fé. Reafirma os pedidos da inicial e requer prova testemunhal.",
    documentos: "Bloco documental composto por instrumento contratual, comprovantes bancários, correspondência eletrônica e notificação extrajudicial. Peça-suporte — ler em conjunto com a inicial.",
    alegacoes: "A parte reitera as teses principais apresentadas ao longo da instrução, destacando os elementos probatórios consolidados e solicitando decisão final favorável.",
    certidao: "Certidão com informação relevante para o andamento processual. Verificar efeitos imediatos e prazos associados.",
  };
  return map[kind] ?? "Peça documental do processo.";
}

interface PieceCounts {
  important: number;
  proven: number;
  alleged: number;
  evidence: number;
  missing: number;
  open: number;
}

function getCounts(kind: string): PieceCounts {
  const map: Record<string, PieceCounts> = {
    inicial:    { important: 6, proven: 4, alleged: 2, evidence: 4, missing: 1, open: 3 },
    contestacao:{ important: 5, proven: 2, alleged: 3, evidence: 2, missing: 1, open: 2 },
    decisao:    { important: 4, proven: 4, alleged: 0, evidence: 0, missing: 0, open: 2 },
    laudo:      { important: 6, proven: 3, alleged: 0, evidence: 3, missing: 2, open: 1 },
    replica:    { important: 3, proven: 1, alleged: 1, evidence: 2, missing: 0, open: 1 },
    documentos: { important: 4, proven: 4, alleged: 0, evidence: 4, missing: 0, open: 0 },
    alegacoes:  { important: 3, proven: 2, alleged: 1, evidence: 2, missing: 0, open: 1 },
    certidao:   { important: 2, proven: 2, alleged: 0, evidence: 0, missing: 0, open: 1 },
  };
  return map[kind] ?? { important: 0, proven: 0, alleged: 0, evidence: 0, missing: 0, open: 0 };
}

const NOTE_TAGS = [
  { key: "atencao", label: "Atenção", color: "amber" },
  { key: "duvida", label: "Dúvida", color: "blue" },
  { key: "ponto-prova", label: "Ponto de prova", color: "emerald" },
  { key: "ponto-saneamento", label: "Saneamento", color: "violet" },
  { key: "ponto-sentenca", label: "Sentença", color: "rose" },
];

function NavIcon({ icon, size = 13, className }: { icon: string; size?: number; className?: string }) {
  if (icon === "layout-dashboard") return <FileSpreadsheet size={size} className={className} />;
  if (icon === "file-text") return <FileText size={size} className={className} />;
  if (icon === "shield-check") return <ShieldCheck size={size} className={className} />;
  if (icon === "arrow-right") return <ArrowRight size={size} className={className} />;
  if (icon === "folder-open") return <FolderOpen size={size} className={className} />;
  if (icon === "file-spreadsheet") return <FileSpreadsheet size={size} className={className} />;
  if (icon === "check-circle") return <CheckCircle size={size} className={className} />;
  if (icon === "play") return <Play size={size} className={className} />;
  return <FileText size={size} className={className} />;
}

function CategoryChip({ color, label }: { color: string; label: string }) {
  return (
    <div
      className="flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-bold"
      style={{
        backgroundColor: HL_BG[color],
        color: HL_BORDER[color],
        borderColor: HL_BORDER[color] + "40",
      }}
    >
      <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: HL_BORDER[color] }} />
      {label}
    </div>
  );
}

function AnalyticBlock({
  title,
  color,
  count,
  children,
  defaultOpen = false,
}: {
  title: string;
  color: string;
  count: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-100">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50/60 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: HL_BORDER[color] }} />
          <h4 className="text-sm font-bold text-slate-900">{title}</h4>
          <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
            {count}
          </span>
        </div>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && <div className="px-5 pb-4 space-y-1.5">{children}</div>}
    </div>
  );
}

function FactRow({ text, anchor, strong = false, weak = false }: AnalyticRow) {
  const bar = strong ? "bg-emerald-500" : weak ? "bg-amber-500" : "bg-slate-300";
  return (
    <div className="flex items-start gap-2.5 py-1.5 border-t border-slate-100 first:border-t-0">
      <span className={`mt-1.5 w-1 h-1 rounded-full flex-shrink-0 ${bar}`} />
      <div className="flex-1 min-w-0">
        <p className="text-[12px] text-slate-700 leading-snug">{text}</p>
        <p className="text-[9px] font-mono text-slate-400 mt-0.5">↳ {anchor}</p>
      </div>
    </div>
  );
}

function MiniQuadro({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      className="px-2.5 py-2 rounded-lg border bg-white flex items-center justify-between"
      style={{ borderColor: HL_BORDER[color] + "30" }}
    >
      <span className="text-[10px] text-slate-600 font-semibold leading-tight">{label}</span>
      <span className="text-base font-black font-mono" style={{ color: HL_BORDER[color] }}>
        {value}
      </span>
    </div>
  );
}

interface NoteItem {
  id: number;
  tag: string;
  text: string;
  page: number;
  time: string;
}

function PdfPageWithHighlights({
  piece,
  content,
  pageNumber,
}: {
  piece: Piece;
  content: PieceContent | undefined;
  pageNumber: number;
}) {
  return (
    <div
      className="bg-white shadow-xl shadow-slate-300/40 border border-slate-200 mx-auto"
      style={{ width: 640, minHeight: 820 }}
    >
      <div className="px-16 py-14 font-serif text-slate-800 relative">
        <div className="text-center mb-8 pb-4 border-b border-slate-200">
          <p className="text-[10px] uppercase tracking-[0.25em] text-slate-400 font-sans font-bold">
            Poder Judiciário · Tribunal de Justiça de Goiás
          </p>
          <p className="text-[10px] uppercase tracking-[0.25em] text-slate-400 font-sans mt-1">18ª Vara Cível e Ambiental</p>
        </div>
        <h1 className="text-center font-bold text-[15px] uppercase tracking-wider mb-6">{piece.tipo}</h1>
        <p className="text-center text-[11px] italic text-slate-500 mb-8">
          {piece.parte} — {piece.date}
        </p>
        {content?.body ? (
          <div className="space-y-4 text-[13px] leading-[1.9] text-justify">
            {content.body.map((p, i) => {
              const hl = content.highlights?.find((h) => h.paragraph === i);
              return (
                <p
                  key={i}
                  className="relative"
                  style={
                    hl
                      ? {
                          backgroundColor: HL_BG[hl.color],
                          borderLeft: `2px solid ${HL_BORDER[hl.color]}`,
                          paddingLeft: 12,
                          paddingTop: 4,
                          paddingBottom: 4,
                          marginLeft: -12,
                        }
                      : {}
                  }
                >
                  {hl && (
                    <span
                      className="absolute -left-20 top-1 text-[8px] font-sans font-black uppercase tracking-widest px-1.5 py-0.5 rounded border"
                      style={{
                        color: HL_BORDER[hl.color],
                        borderColor: HL_BORDER[hl.color],
                        backgroundColor: "#fff",
                      }}
                    >
                      {hl.label}
                    </span>
                  )}
                  {p}
                </p>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="h-2 bg-slate-100 rounded" style={{ width: `${70 + (i * 17) % 30}%` }} />
            ))}
          </div>
        )}
        <div className="absolute bottom-4 left-0 right-0 flex justify-between px-16 text-[9px] font-sans text-slate-400 tracking-widest uppercase">
          <span>Autos nº 5024781-37.2024.8.09.0051</span>
          <span>
            fl. {pageNumber} / {piece.totalPages}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function ReadingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activePieceId } = useAppStore();
  const pieceId = activePieceId ?? "pi";
  const piece = TRIAGE_PIECES.find((p) => p.id === pieceId) ?? TRIAGE_PIECES[0];
  const content = PIECE_CONTENT[piece.id];
  const navItems = NAV_BY_KIND[piece.kind] ?? NAV_BY_KIND.inicial;
  const chapters = CHAPTERS_BY_KIND[piece.kind] ?? [];
  const blocks = analyticBlocksForKind(piece.kind);

  const [section, setSection] = useState(navItems[0].key);
  const [currentPage, setCurrentPage] = useState(piece.pageStart);
  const [audioMode, setAudioMode] = useState<"analise" | "texto">("analise");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const progress = 42;
  const [noteDraft, setNoteDraft] = useState("");
  const [noteTag, setNoteTag] = useState("atencao");
  const [notes, setNotes] = useState<NoteItem[]>([
    { id: 1, tag: "ponto-prova", text: "Confirmar se há cópia integral do WhatsApp autenticada ou apenas print isolado.", page: piece.pageStart + 2, time: "22/04 09:14" },
    { id: 2, tag: "duvida", text: "Divergência de prazo precisa ser enfrentada no saneamento.", page: piece.pageStart, time: "22/04 10:02" },
    { id: 3, tag: "ponto-sentenca", text: "Avaliar majoração de honorários se improcedente o dano moral.", page: piece.pageStart + 5, time: "22/04 11:31" },
  ]);
  const [sent, setSent] = useState(false);

  const addNote = () => {
    if (!noteDraft.trim()) return;
    setNotes((ns) => [{ id: Date.now(), tag: noteTag, text: noteDraft, page: currentPage, time: "agora" }, ...ns]);
    setNoteDraft("");
  };

  const relevantIds = TRIAGE_PIECES.filter((p) => p.relevant).map((p) => p.id);
  const curIdx = relevantIds.indexOf(piece.id);
  const nextRelevantId = relevantIds[(curIdx + 1) % Math.max(1, relevantIds.length)];
  const nextRelevant = TRIAGE_PIECES.find((p) => p.id === nextRelevantId);

  const counts = getCounts(piece.kind);
  const pieceIndex = TRIAGE_PIECES.indexOf(piece);

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="px-8 py-5 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/case/${id}/triage`)}
            className="p-2 -ml-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center border"
            style={{
              backgroundColor: HL_BG[piece.color],
              borderColor: HL_BORDER[piece.color] + "30",
            }}
          >
            <FileText size={20} style={{ color: HL_BORDER[piece.color] }} />
          </div>
          <div>
            <h2 className="text-xl font-serif font-black text-slate-800 tracking-tight">Leitura Guiada — {piece.tipo}</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
              Peça {String(pieceIndex + 1).padStart(2, "0")} · fls. {piece.pages} · {piece.parte} · {piece.confianca}% confiança · {piece.readStatus}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Progresso</span>
            <span className="text-xs font-mono font-black text-slate-900">{progress}%</span>
          </div>
          <button
            onClick={() => navigate(`/case/${id}/consolidation`)}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-black text-white rounded-lg transition-all shadow-md uppercase tracking-wider ${
              sent ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-900 hover:bg-slate-800"
            }`}
          >
            {sent ? (
              <>
                <CheckCircle size={14} /> Ir para consolidação
              </>
            ) : (
              <>
                Concluir leitura <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-[280px] bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
          <div className="px-5 py-4 border-b border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Navegação da Peça</p>
            <p className="text-xs text-slate-500 mt-1">
              {piece.tipo} — {piece.totalPages} páginas
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-0.5 custom-scrollbar">
            {navItems.map((s) => {
              const active = s.key === section;
              return (
                <button
                  key={s.key}
                  onClick={() => setSection(s.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                    active ? "bg-slate-900 text-white shadow-md" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 ${active ? "bg-white/10" : "bg-slate-100"}`}>
                    <NavIcon
                      icon={s.icon}
                      size={13}
                      className={active ? "text-white" : s.color ? `text-${s.color}-600` : "text-slate-500"}
                    />
                  </div>
                  <span className={`text-xs font-bold ${active ? "text-white" : "text-slate-800"}`}>{s.label}</span>
                </button>
              );
            })}
          </div>
          <div className="p-4 border-t border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Capítulos detectados</p>
            <div className="space-y-1">
              {chapters.map((c, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-black text-slate-400 w-5">{c.num}</span>
                  <span className="flex-1 text-slate-700 truncate">{c.label}</span>
                  <span className="font-mono text-[10px] text-slate-400">fl.{c.page}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <main className="flex-1 flex flex-col min-w-0 bg-slate-200/60">
          <div className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-slate-200 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                <button
                  className="px-2 py-1 rounded hover:bg-white text-slate-500 hover:text-slate-800"
                  onClick={() => setCurrentPage((p) => Math.max(piece.pageStart, p - 1))}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <span className="text-[11px] font-mono font-bold text-slate-700 px-2 min-w-[70px] text-center">
                  fl. {currentPage}/{piece.pageEnd}
                </span>
                <button
                  className="px-2 py-1 rounded hover:bg-white text-slate-500 hover:text-slate-800"
                  onClick={() => setCurrentPage((p) => Math.min(piece.pageEnd, p + 1))}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
              <div className="relative">
                <input
                  placeholder="Buscar na peça…"
                  className="w-48 bg-slate-50 border border-slate-200 rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none focus:border-slate-400 focus:bg-white"
                />
                <Search size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
              <button className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-slate-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 uppercase tracking-wider">
                <ShieldCheck size={11} className="text-amber-600" /> Marcar trecho
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-1">Destaques:</span>
              {(["emerald", "blue", "violet", "amber", "rose"] as const).map((c) => (
                <CategoryChip
                  key={c}
                  color={c}
                  label={
                    ({ emerald: "Fatos", blue: "Pedidos/Provas", violet: "Fundamentos", amber: "Divergências", rose: "Pontos sensíveis" } as Record<string, string>)[c]
                  }
                />
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-8 px-6 flex gap-5 justify-center custom-scrollbar">
            <div className="w-16 flex-shrink-0 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => {
                const pg = piece.pageStart + i;
                if (pg > piece.pageEnd) return null;
                const isActive = pg === currentPage;
                return (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(pg)}
                    className={`block w-full aspect-[3/4] rounded border-2 transition-all overflow-hidden ${
                      isActive ? "border-emerald-600 shadow-md" : "border-transparent hover:border-slate-300"
                    }`}
                  >
                    <div className="w-full h-full bg-white p-1 relative">
                      <div className="space-y-0.5">
                        {Array.from({ length: 8 }).map((_, j) => (
                          <div key={j} className="h-0.5 bg-slate-200 rounded" style={{ width: `${60 + (j * 11) % 35}%` }} />
                        ))}
                      </div>
                      <span className="absolute bottom-0.5 left-1 text-[7px] font-mono font-bold text-slate-400">{pg}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div>
              <PdfPageWithHighlights piece={piece} content={content} pageNumber={currentPage} />
            </div>
          </div>
        </main>

        <aside className="w-[440px] bg-white border-l border-slate-200 flex flex-col flex-shrink-0">
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="p-5 border-b border-slate-100">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2 py-0.5 bg-slate-900 text-white text-[9px] font-black tracking-widest uppercase rounded">Relatório</span>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Análise técnica da peça</p>
              </div>
              <h3 className="text-lg font-serif font-black text-slate-900 leading-tight mb-2">Resumo narrativo</h3>
              <p className="text-[13px] text-slate-700 leading-relaxed">{getSummaryForKind(piece.kind)}</p>
              <button
                onClick={() => setSent(true)}
                className={`w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
                  sent ? "bg-emerald-600 text-white" : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {sent ? (
                  <>
                    <CheckCircle size={13} /> Achado enviado
                  </>
                ) : (
                  <>
                    <ArrowRight size={13} /> Enviar achado para a consolidação
                  </>
                )}
              </button>
            </div>

            {blocks.map((b, i) => (
              <AnalyticBlock key={i} title={b.title} color={b.color} count={b.count} defaultOpen={b.defaultOpen}>
                {b.rows.map((r, j) => (
                  <FactRow key={j} text={r.text} anchor={r.anchor} strong={r.strong} weak={r.weak} />
                ))}
              </AnalyticBlock>
            ))}

            <div className="px-5 py-4 bg-slate-50/80 border-y border-slate-200">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Quadros complementares</p>
              <div className="grid grid-cols-2 gap-2">
                <MiniQuadro label="Fatos importantes" value={counts.important} color="slate" />
                <MiniQuadro label="Comprovados" value={counts.proven} color="emerald" />
                <MiniQuadro label="Só alegados" value={counts.alleged} color="amber" />
                <MiniQuadro label="Provas juntadas" value={counts.evidence} color="blue" />
                <MiniQuadro label="Provas faltantes" value={counts.missing} color="rose" />
                <MiniQuadro label="Perguntas em aberto" value={counts.open} color="violet" />
              </div>
            </div>

            <div className="p-5 border-b border-slate-100">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2 py-0.5 bg-slate-900 text-white text-[9px] font-black tracking-widest uppercase rounded">Áudio</span>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Leitura oral da peça</p>
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-4">
                <button
                  onClick={() => setAudioMode("texto")}
                  className={`px-3 py-2.5 rounded-lg text-[11px] font-bold transition-all ${
                    audioMode === "texto" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <span className="block">Ouvir texto</span>
                  <span className="block text-[9px] font-normal text-slate-400 mt-0.5">conteúdo integral</span>
                </button>
                <button
                  onClick={() => setAudioMode("analise")}
                  className={`px-3 py-2.5 rounded-lg text-[11px] font-bold transition-all ${
                    audioMode === "analise" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <span className="block">Ouvir análise</span>
                  <span className="block text-[9px] font-normal text-slate-400 mt-0.5">resumo para o gabinete</span>
                </button>
              </div>
              <div className="bg-slate-950 rounded-xl p-4 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-3xl rounded-full -mr-16 -mt-16" />
                <div className="flex items-center justify-between mb-3 relative">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                      {audioMode === "texto" ? "Conteúdo integral" : "Resumo analítico"}
                    </p>
                    <p className="text-xs font-bold text-white mt-0.5">
                      {piece.tipo} — {audioMode === "texto" ? "leitura linear" : "resumo oral"}
                    </p>
                  </div>
                  <span className="text-[9px] font-mono text-slate-400">
                    {audioMode === "texto" ? Math.round(piece.totalPages * 0.9) + " min" : "4 min"}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 h-10 mb-3 relative">
                  {Array.from({ length: 48 }).map((_, i) => {
                    const played = i / 48 < progress / 100;
                    const h = 20 + Math.abs(Math.sin(i * 0.7)) * 70 + (i % 5) * 4;
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-sm transition-colors ${played ? "bg-emerald-400" : "bg-slate-700"}`}
                        style={{ height: `${Math.min(100, h)}%` }}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-3 relative">
                  <span>{audioMode === "texto" ? "11:47" : "01:43"}</span>
                  <span>{audioMode === "texto" ? Math.round(piece.totalPages * 0.9) + ":00" : "04:05"}</span>
                </div>
                <div className="flex items-center justify-between relative">
                  <div className="flex items-center gap-2">
                    <button className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-300">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="11 17 6 12 11 7" />
                        <polyline points="18 17 13 12 18 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setPlaying((p) => !p)}
                      className="w-11 h-11 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/30"
                    >
                      {playing ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                          <rect x="6" y="5" width="4" height="14" rx="1" />
                          <rect x="14" y="5" width="4" height="14" rx="1" />
                        </svg>
                      ) : (
                        <Play size={12} className="text-white ml-0.5" />
                      )}
                    </button>
                    <button className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-300">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="13 17 18 12 13 7" />
                        <polyline points="6 17 11 12 6 7" />
                      </svg>
                    </button>
                  </div>
                  <div className="flex items-center gap-0.5 bg-slate-800 rounded-lg p-0.5">
                    {[1, 1.25, 1.5, 2].map((s) => (
                      <button
                        key={s}
                        onClick={() => setSpeed(s)}
                        className={`text-[10px] font-mono font-bold px-2 py-1 rounded transition-all ${
                          speed === s ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 bg-amber-500/10 text-amber-800 text-[9px] font-black tracking-widest uppercase rounded border border-amber-200">
                      Gabinete
                    </span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Caderno de anotações</p>
                  </div>
                  <h3 className="text-base font-serif font-black text-slate-900">Notas do Gabinete</h3>
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                  {notes.length} notas
                </span>
              </div>
              <div className="bg-amber-50/40 border border-amber-200/60 rounded-xl p-3 mb-4">
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={3}
                  placeholder="Nota sobre a peça ou sobre o trecho em foco…"
                  className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-xs leading-relaxed outline-none focus:border-amber-400 resize-none"
                />
                <div className="flex items-center justify-between mt-2 gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {NOTE_TAGS.map((t) => (
                      <button
                        key={t.key}
                        onClick={() => setNoteTag(t.key)}
                        className="text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded border transition-all"
                        style={
                          noteTag === t.key
                            ? { backgroundColor: HL_BG[t.color], color: HL_BORDER[t.color], borderColor: HL_BORDER[t.color] }
                            : { backgroundColor: "#fff", color: "#64748b", borderColor: "#e2e8f0" }
                        }
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={addNote}
                    className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-800"
                  >
                    <Plus size={11} /> Salvar
                  </button>
                </div>
                <p className="text-[9px] text-amber-800/60 mt-2 flex items-center gap-1">
                  Nota vinculada ao trecho visível (fl. {currentPage}).
                </p>
              </div>
              <div className="space-y-2">
                {notes.map((n) => {
                  const tag = NOTE_TAGS.find((t) => t.key === n.tag) ?? NOTE_TAGS[0];
                  return (
                    <div key={n.id} className="bg-white border border-slate-200 rounded-xl p-3 hover:border-slate-300 transition-all">
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border"
                          style={{ color: HL_BORDER[tag.color], borderColor: HL_BORDER[tag.color], backgroundColor: HL_BG[tag.color] }}
                        >
                          {tag.label}
                        </span>
                        <div className="flex items-center gap-2 text-[9px] text-slate-400">
                          <span className="font-mono">fl. {n.page}</span>
                          <span>•</span>
                          <span>{n.time}</span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{n.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-200 bg-slate-50/60 flex gap-2">
            <button
              onClick={() => navigate(`/case/${id}/triage`)}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-[11px] font-bold hover:border-slate-400"
            >
              <FolderOpen size={12} /> Triagem
            </button>
            <button
              onClick={() => {
                if (nextRelevant && nextRelevant.id !== piece.id) {
                  navigate(`/case/${id}/reading`);
                }
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-900 text-white rounded-lg text-[11px] font-bold hover:bg-slate-800"
            >
              Próxima peça relevante <ArrowRight size={12} />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
