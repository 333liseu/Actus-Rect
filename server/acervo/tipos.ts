/**
 * Actus Rect — contratos do acervo de modelos (server-side only).
 *
 * Define a fronteira entre "de onde vêm os modelos" e "o que o sistema faz com
 * eles". Qualquer implementação de `ConectorAcervo` — navegador, importação
 * assistida ou base interna — satisfaz o mesmo contrato, de modo que trocar a
 * origem não toca no núcleo (§4.2 do escopo).
 */

/** Tipo de ato judicial procurado como modelo. */
export type TipoAto = "sentenca" | "decisao" | "despacho";

/** Origem de um documento — vai para a auditoria (§18). */
export type ModoConector = "projudi-navegador" | "importacao-assistida" | "base-interna";

/**
 * Insumo do construtor: o que a análise aprovada pelo assessor (checkpoint 1)
 * informa sobre o caso. Deliberadamente pobre em estrutura — o construtor não
 * deve depender do formato interno das fases.
 */
export interface InsumoConsulta {
  /** Classificação da ação. Ex.: "ação declaratória de inexistência de débito". */
  classificacao: string;
  /** Teses e temas centrais. Ex.: ["ausência de notificação prévia"]. */
  temas?: string[];
  /** Pedidos relevantes. Ex.: ["dano moral", "tutela de urgência"]. */
  pedidos?: string[];
  /** Situações que desqualificam um modelo. Ex.: ["revelia"]. */
  excluir?: string[];
  tipoAto: TipoAto;
  /** Recorte temporal, formato dd/MM/yyyy. */
  dataInicial?: string;
  dataFinal?: string;
}

/** Consulta pronta para submissão ao acervo. */
export interface ConsultaModelo {
  /** Expressão de busca com operadores do Projudi (E, OU, NAO, ADJ, PROX, $). */
  texto: string;
  tipoAto: TipoAto;
  dataInicial?: string;
  dataFinal?: string;
  /** Grau na escada de especificidade: 1 = mais restrita. */
  nivel: number;
  /** Como esta consulta foi montada, em português. Vai para a auditoria. */
  explicacao: string;
}

/** Um resultado da busca, ainda sem o documento íntegro. */
export interface TrechoResultado {
  /** Identificador do arquivo no acervo de origem. Chave para `baixar()`. */
  idArquivo: string;
  processoNumero?: string;
  tipoAto: TipoAto;
  /** Data do ato, formato dd/MM/yyyy, quando a origem informa. */
  data?: string;
  /** Trecho com o destaque devolvido pela busca. */
  trecho: string;
  /** Posição na lista devolvida pela origem (1 = primeiro). */
  posicao: number;
  /** Consulta que produziu este resultado — permite refazer o caminho. */
  consulta: ConsultaModelo;
}

/** Documento completo, já baixado. */
export interface DocumentoIntegro {
  idArquivo: string;
  processoNumero?: string;
  tipoAto: TipoAto;
  data?: string;
  /** Texto extraído, pronto para a reclassificação profunda. */
  texto: string;
  /** Bytes originais, quando o conector consegue preservá-los. */
  bruto?: Uint8Array;
  mimeType?: string;
  origem: ModoConector;
  /** ISO-8601. */
  obtidoEm: string;
}

/** Por que o acervo não está utilizável agora. */
export interface IndisponibilidadeAcervo {
  disponivel: false;
  /**
   * `desafio-anti-bot` é terminal por decisão de projeto: o sistema não tenta
   * resolver, contornar nem terceirizar o desafio. Cai para outro modo.
   */
  motivo: "desafio-anti-bot" | "rede" | "layout-mudou" | "nao-configurado" | "desconhecido";
  detalhe: string;
}

export type EstadoAcervo = { disponivel: true } | IndisponibilidadeAcervo;

export interface ConectorAcervo {
  readonly modo: ModoConector;
  /** Executa a consulta e devolve os trechos, sem baixar nada. */
  buscar(consulta: ConsultaModelo): Promise<TrechoResultado[]>;
  /** Baixa um documento íntegro pelo id vindo de `buscar()`. */
  baixar(idArquivo: string, tipoAto: TipoAto): Promise<DocumentoIntegro>;
  /** Verifica se o conector pode operar agora. Nunca lança. */
  disponivel(): Promise<EstadoAcervo>;
}
