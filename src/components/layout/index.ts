/**
 * DECISIUM — casca da aplicação.
 *
 * Ponto único de importação do layout: `import { PageHeader } from
 * "@/components/layout"`. As telas devem importar daqui, nunca de um arquivo
 * interno da pasta.
 */

export { AppShell } from "./AppShell";
export { Sidebar } from "./Sidebar";
export type { SidebarProps } from "./Sidebar";
export { ProcessoShell } from "./ProcessoShell";
export { PageHeader, Breadcrumb } from "./PageHeader";
export type { PageHeaderProps, EloTrilha } from "./PageHeader";
export { SeletorTema } from "./SeletorTema";
export { TelaEmConstrucao } from "./TelaEmConstrucao";
export type { TelaEmConstrucaoProps } from "./TelaEmConstrucao";

export { ITENS_NAV, itemAtual, ETAPAS_PROCESSO, caminhoEtapa, etapaDoCaminho } from "./navegacao";
export type { ItemNav, EtapaProcesso } from "./navegacao";

export { sessaoAtual, ambienteAtual, rotuloAmbiente } from "./sessao";
export type { Sessao, Ambiente } from "./sessao";
