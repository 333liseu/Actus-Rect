/**
 * DECISIUM — mapa de navegação (§8.1).
 *
 * A navegação vive num módulo separado, e não dentro da barra lateral, porque
 * três lugares precisam da mesma verdade: a barra, a trilha de navegação
 * (breadcrumb) e o título da aba. Duplicar rótulo em três arquivos é como
 * divergência de vocabulário começa.
 *
 * A lista é curta de propósito. O §8.1 fixa sete destinos; tudo que não couber
 * neles pertence a uma tela, não à barra.
 */

import {
  FilePlus2,
  FolderOpen,
  LayoutDashboard,
  Library,
  ScrollText,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface ItemNav {
  rotulo: string;
  para: string;
  icone: LucideIcon;
  /** Texto do tooltip quando a barra está recolhida (só o ícone aparece). */
  descricao: string;
  /** Um item pode continuar "atual" em rotas filhas — daí a função. */
  ehAtual: (caminho: string) => boolean;
}

export const ITENS_NAV: ItemNav[] = [
  {
    rotulo: "Visão geral",
    para: "/dashboard",
    icone: LayoutDashboard,
    descricao: "Painel do gabinete",
    ehAtual: (c) => c === "/dashboard" || c === "/",
  },
  {
    rotulo: "Novo processo",
    para: "/case/new",
    icone: FilePlus2,
    descricao: "Enviar autos para análise",
    ehAtual: (c) => c === "/case/new",
  },
  {
    // Um processo aberto (`/case/:id/...`) é uma tela dentro de Processos, e a
    // barra precisa refletir isso: quem está no meio de uma análise deve ver
    // onde está, não a barra apontando para outro lugar.
    rotulo: "Processos",
    para: "/processos",
    icone: FolderOpen,
    descricao: "Todos os processos do gabinete",
    ehAtual: (c) => c.startsWith("/processos") || (c.startsWith("/case/") && c !== "/case/new"),
  },
  {
    rotulo: "Minutas",
    para: "/minutas",
    icone: ScrollText,
    descricao: "Minutas em redação e concluídas",
    ehAtual: (c) => c.startsWith("/minutas"),
  },
  {
    rotulo: "Biblioteca de modelos",
    para: "/biblioteca",
    icone: Library,
    descricao: "Acervo de decisões e modelos",
    ehAtual: (c) => c.startsWith("/biblioteca"),
  },
  {
    rotulo: "Magistrados",
    para: "/magistrados",
    icone: Users,
    descricao: "Perfis e DNA redacional",
    ehAtual: (c) => c.startsWith("/magistrados"),
  },
  {
    rotulo: "Configurações",
    para: "/settings",
    icone: Settings,
    descricao: "Preferências, integrações e conta",
    ehAtual: (c) => c.startsWith("/settings"),
  },
];

/** Item da barra correspondente ao caminho atual, se houver. */
export function itemAtual(caminho: string): ItemNav | undefined {
  return ITENS_NAV.find((i) => i.ehAtual(caminho));
}

/* ─────────────────── etapas de um processo aberto ───────────────────
 *
 * O backend continua falando "fases 1 a 5" (auditoria §5) e as rotas atuais
 * não mudam. O que muda é o rótulo: aqui fica a ponte de vocabulário entre o
 * domínio antigo e a linguagem DECISIUM, num lugar só.
 */

export interface EtapaProcesso {
  /** Segmento após `/case/:id`. Vazio = rota índice. */
  segmento: string;
  rotulo: string;
  /** Agrupa a trilha em três momentos: entender, decidir, publicar. */
  grupo: "leitura" | "decisao" | "apoio";
}

export const ETAPAS_PROCESSO: EtapaProcesso[] = [
  { segmento: "overview", rotulo: "Visão geral", grupo: "leitura" },
  { segmento: "triage", rotulo: "Triagem", grupo: "leitura" },
  { segmento: "reading", rotulo: "Leitura", grupo: "leitura" },
  { segmento: "consolidation", rotulo: "Consolidação", grupo: "leitura" },
  { segmento: "factsmap", rotulo: "Fatos e provas", grupo: "leitura" },
  { segmento: "", rotulo: "Análise do processo", grupo: "decisao" },
  { segmento: "matrix", rotulo: "Linha jurídica", grupo: "decisao" },
  { segmento: "draft", rotulo: "Minuta", grupo: "decisao" },
  { segmento: "shield", rotulo: "Revisão", grupo: "decisao" },
  { segmento: "export", rotulo: "Exportação", grupo: "decisao" },
  { segmento: "chat", rotulo: "Copiloto", grupo: "apoio" },
  { segmento: "report", rotulo: "Relatório", grupo: "apoio" },
  { segmento: "comparison", rotulo: "Comparação", grupo: "apoio" },
];

export function caminhoEtapa(idProcesso: string, segmento: string): string {
  return segmento ? `/case/${idProcesso}/${segmento}` : `/case/${idProcesso}`;
}

/** Rótulo da etapa a partir do caminho — usado na trilha de navegação. */
export function etapaDoCaminho(caminho: string): EtapaProcesso | undefined {
  const partes = caminho.split("/").filter(Boolean); // ["case", ":id", "segmento?"]
  const segmento = partes[2] ?? "";
  return ETAPAS_PROCESSO.find((e) => e.segmento === segmento);
}
