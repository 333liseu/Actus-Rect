/**
 * Actus Rect — configuração fixa da consulta ao acervo (server-side only).
 *
 * O gabinete atendido é sempre o mesmo: mesmo magistrado, mesma serventia,
 * mesma comarca. Esses filtros são configuração, não entrada por caso — o que
 * varia de ação para ação é apenas o texto da busca e o tipo de ato.
 *
 * Valores confirmados na captura de rede do Projudi (POST /ConsultaPublicacao).
 * Todos sobrescrevíveis por ambiente, para que outro gabinete use o mesmo
 * código sem alteração.
 */

import type { TipoAto } from "./tipos.js";

export interface FiltrosFixos {
  /** Código interno da serventia no Projudi. */
  idServentia: string;
  /** Nome legível — o Projudi exige o par texto+id no formulário. */
  serventia: string;
  /** Código interno do magistrado. */
  idUsuario: string;
  usuario: string;
  /** Modo de consulta do formulário. `campo` = busca por campos estruturados. */
  tipoConsulta: string;
}

export const FILTROS: FiltrosFixos = {
  idServentia: process.env.PROJUDI_ID_SERVENTIA || "609",
  serventia: process.env.PROJUDI_SERVENTIA || "Goiânia - 18ª Vara Cível e Ambiental",
  idUsuario: process.env.PROJUDI_ID_USUARIO || "9323",
  usuario: process.env.PROJUDI_USUARIO || "DANILO LUIZ MEIRELES DOS SANTOS",
  tipoConsulta: process.env.PROJUDI_TIPO_CONSULTA || "campo",
};

/**
 * Códigos de tipo de arquivo, confirmados em capturas de rede reais:
 * Sentença = 14, Decisão = 15. "Despacho" segue `null` de propósito — preferimos
 * falhar de forma explícita a chutar 16 pela vizinhança e buscar a categoria
 * errada em silêncio. É descoberto em runtime pelo autocomplete do próprio
 * Projudi (`imaLocalizarArquivoTipo`) ou fixado por ambiente quando confirmado.
 */
export const ID_ARQUIVO_TIPO: Record<TipoAto, string | null> = {
  sentenca: process.env.PROJUDI_ID_TIPO_SENTENCA || "14",
  decisao: process.env.PROJUDI_ID_TIPO_DECISAO || "15",
  despacho: process.env.PROJUDI_ID_TIPO_DESPACHO || null,
};

/** Rótulo do tipo de ato como o formulário do Projudi o escreve. */
export const ROTULO_ARQUIVO_TIPO: Record<TipoAto, string> = {
  sentenca: "Sentença",
  decisao: "Decisão",
  despacho: "Despacho",
};

/** Base do portal. */
export const PROJUDI_BASE = process.env.PROJUDI_BASE_URL || "https://projudi.tjgo.jus.br";
export const PROJUDI_CONSULTA = `${PROJUDI_BASE}/ConsultaPublicacao`;

/**
 * Limites de convivência com um serviço público de terceiro (§6 da arquitetura).
 * Existem para que o uso do sistema seja equivalente ao de um humano atento, e
 * não a uma varredura.
 */
export const LIMITES = {
  /** Consultas por processo, contando os degraus da escada. */
  maxConsultasPorProcesso: Number(process.env.PROJUDI_MAX_CONSULTAS ?? 4),
  /** Downloads de íntegro por processo. */
  maxDownloadsPorProcesso: Number(process.env.PROJUDI_MAX_DOWNLOADS ?? 5),
  /** Intervalo mínimo entre requisições, em ms. */
  intervaloMs: Number(process.env.PROJUDI_INTERVALO_MS ?? 1_500),
} as const;
