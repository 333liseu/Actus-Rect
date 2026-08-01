/**
 * Actus Rect — construtor de consultas ao acervo (server-side only).
 *
 * Converte a análise aprovada pelo assessor em expressões de busca do Projudi.
 * Como magistrado, serventia e comarca são fixos (ver `config.ts`), esta é a
 * única peça que varia de ação para ação — e, portanto, a que determina a
 * qualidade de todo o resto do pipeline.
 *
 * Duas decisões de projeto merecem registro:
 *
 * 1. **Escada, não consulta única.** Uma busca muito específica costuma voltar
 *    vazia; uma genérica devolve lixo. O construtor produz uma sequência do
 *    mais restrito ao mais amplo, e o chamador desce um degrau só enquanto não
 *    tiver resultado suficiente. Isso gasta poucas requisições e evita tanto o
 *    zero quanto a enxurrada.
 *
 * 2. **Regras decidem a estrutura; a IA só propõe termos.** Deixar o modelo
 *    montar operadores produz consulta imprevisível e difícil de auditar. Aqui
 *    a IA entrega palavras (via `InsumoConsulta`) e o código monta a expressão.
 *    Sem IA, o construtor ainda funciona a partir da classificação.
 */

import type { ConsultaModelo, InsumoConsulta } from "./tipos.js";

/**
 * Palavras que não discriminam nada dentro de um acervo judicial: aparecem em
 * praticamente todo documento e só encarecem a consulta.
 */
const RUIDO = new Set([
  "ação", "ações", "acao", "acoes", "processo", "processos", "autos", "auto",
  "demanda", "feito", "feitos", "requerimento", "pedido", "pedidos", "parte",
  "partes", "autor", "autora", "réu", "ré", "reu", "requerente", "requerido",
  "juízo", "juizo", "vara", "comarca", "sentença", "sentenca", "decisão",
  "decisao", "despacho", "direito", "lei", "artigo", "art",
]);

/** Preposições, artigos e conectivos. Removidos, mas o buraco é lembrado. */
const VAZIAS = new Set([
  "a", "o", "as", "os", "um", "uma", "uns", "umas", "de", "da", "do", "das",
  "dos", "em", "no", "na", "nos", "nas", "por", "pelo", "pela", "para", "com",
  "sem", "sob", "sobre", "ao", "aos", "à", "às", "e", "ou", "que", "se",
]);

/**
 * Sufixos removidos para gerar o radical, do mais longo ao mais curto. A
 * truncagem com `$` já cobre plural e flexão, então o objetivo é chegar ao
 * menor prefixo que ainda seja inequívoco.
 */
const SUFIXOS = [
  "ências", "ência", "encias", "encia", "ações", "ação", "acoes", "acao",
  "órias", "órios", "oria", "orio", "ória", "ório", "orias", "orios",
  "mentos", "mento", "antes", "ante", "ivas", "ivos", "iva", "ivo",
  "ções", "ção", "coes", "cao", "dades", "dade", "ais", "al", "es", "s",
];

/** Tamanho mínimo do radical. Abaixo disso a truncagem passa a colher lixo. */
const RADICAL_MIN = 5;
/** A partir daqui vale truncar; abaixo, a palavra vai inteira. */
const TRUNCAR_A_PARTIR_DE = 4;
/** Termos por expressão. Mais que isso restringe demais sem ganho real. */
const MAX_TERMOS_POR_EXPRESSAO = 3;
/** Qualificadores considerados. Protege contra uma análise verborrágica. */
const MAX_QUALIFICADORES = 4;
/** Teto defensivo para o campo de busca do formulário. */
const MAX_CARACTERES = 500;

/**
 * Reduz uma palavra ao radical truncado do Projudi.
 * `declaratória` → `declarat$` · `inexistência` → `inexist$` · `dano` → `dano$`
 *
 * Os acentos do radical são preservados porque o acervo é indexado com eles;
 * a remoção de sufixo, na prática, já elimina a maioria (`ação` → `declarat`).
 */
export function radical(palavra: string): string {
  const limpa = palavra.trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (limpa.length < TRUNCAR_A_PARTIR_DE) return limpa;
  for (const sufixo of SUFIXOS) {
    if (limpa.endsWith(sufixo)) {
      const tronco = limpa.slice(0, -sufixo.length);
      if (tronco.length >= RADICAL_MIN) return `${tronco}$`;
    }
  }
  return `${limpa}$`;
}

interface Expressao {
  texto: string;
  /** Termos que sobreviveram à limpeza. Vazio = a frase não gerou nada útil. */
  termos: string[];
}

/**
 * Converte uma frase em linguagem natural numa expressão de busca.
 *
 * A escolha do operador é o ponto delicado. `ADJ` exige adjacência literal:
 * aplicá-lo a "declaratória **de** inexistência" devolveria zero, porque as
 * palavras não são vizinhas no texto indexado. Por isso:
 *
 * - dois termos vizinhos na frase original  → `ADJ` ("dano ADJ moral")
 * - dois termos separados por preposição    → `PROX` ("declarat$ PROX inexist$")
 * - três ou mais termos                     → `E` entre eles
 *
 * O último caso troca precisão por previsibilidade: encadear `PROX` entre três
 * ou mais termos tem semântica incerta no Projudi, e uma consulta que talvez
 * funcione é pior que uma que certamente funciona.
 */
export function expressao(frase: string): Expressao {
  const brutos = frase
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

  // Mantém a informação de "houve palavra descartada entre estes dois termos".
  const mantidos: Array<{ palavra: string; coladoNoAnterior: boolean }> = [];
  let lacuna = false;
  for (const b of brutos) {
    if (VAZIAS.has(b) || RUIDO.has(b) || b.length < 3) {
      if (mantidos.length > 0) lacuna = true;
      continue;
    }
    mantidos.push({ palavra: b, coladoNoAnterior: !lacuna && mantidos.length > 0 });
    lacuna = false;
  }

  if (mantidos.length === 0) return { texto: "", termos: [] };

  // Excesso de termos: fica com os mais longos, que são os mais discriminantes.
  let selecionados = mantidos;
  if (mantidos.length > MAX_TERMOS_POR_EXPRESSAO) {
    const ordenados = [...mantidos].sort((a, b) => b.palavra.length - a.palavra.length);
    const eleitos = new Set(ordenados.slice(0, MAX_TERMOS_POR_EXPRESSAO).map((t) => t.palavra));
    selecionados = mantidos.filter((t) => eleitos.has(t.palavra));
  }

  const termos = selecionados.map((t) => radical(t.palavra));

  if (termos.length === 1) return { texto: termos[0], termos };
  if (termos.length === 2) {
    const op = selecionados[1].coladoNoAnterior ? "ADJ" : "PROX";
    return { texto: `(${termos[0]} ${op} ${termos[1]})`, termos };
  }
  return { texto: `(${termos.join(" E ")})`, termos };
}

/** Junta expressões num grupo disjuntivo, sem parênteses redundantes. */
function grupoOu(partes: string[]): string {
  const uteis = partes.filter(Boolean);
  if (uteis.length === 0) return "";
  if (uteis.length === 1) return uteis[0];
  return `(${uteis.join(" OU ")})`;
}

export interface ProblemaConsulta {
  campo: string;
  detalhe: string;
}

/**
 * Verificação sintática da expressão antes de gastar uma requisição.
 * Não valida semântica — só impede o que o Projudi certamente rejeitaria.
 */
export function validar(texto: string): { ok: boolean; problemas: ProblemaConsulta[] } {
  const problemas: ProblemaConsulta[] = [];
  const t = texto.trim();

  if (!t) problemas.push({ campo: "texto", detalhe: "consulta vazia" });
  if (t.length > MAX_CARACTERES) {
    problemas.push({ campo: "texto", detalhe: `excede ${MAX_CARACTERES} caracteres` });
  }

  let profundidade = 0;
  for (const c of t) {
    if (c === "(") profundidade++;
    if (c === ")") profundidade--;
    if (profundidade < 0) break;
  }
  if (profundidade !== 0) {
    problemas.push({ campo: "texto", detalhe: "parênteses desbalanceados" });
  }

  const OPERADORES = new Set(["E", "OU", "NAO", "ADJ", "PROX"]);
  const tokens = t.split(/\s+/).filter(Boolean);
  const nus = tokens.map((x) => x.replace(/[()]/g, "")).filter(Boolean);

  if (nus.length > 0) {
    if (OPERADORES.has(nus[0])) {
      problemas.push({ campo: "texto", detalhe: `começa com operador "${nus[0]}"` });
    }
    if (OPERADORES.has(nus[nus.length - 1])) {
      problemas.push({ campo: "texto", detalhe: `termina com operador "${nus[nus.length - 1]}"` });
    }
    for (let i = 1; i < nus.length; i++) {
      if (OPERADORES.has(nus[i]) && OPERADORES.has(nus[i - 1])) {
        problemas.push({ campo: "texto", detalhe: `operadores seguidos: "${nus[i - 1]} ${nus[i]}"` });
        break;
      }
    }
    if (!nus.some((x) => !OPERADORES.has(x))) {
      problemas.push({ campo: "texto", detalhe: "nenhum termo de busca" });
    }
  }

  return { ok: problemas.length === 0, problemas };
}

/**
 * Monta a escada de consultas, do mais restrito ao mais amplo.
 *
 * Degraus idênticos são colapsados — um caso sem qualificadores gera uma escada
 * curta, e isso é correto: não há por que gastar requisição repetindo a mesma
 * busca. Degraus sintaticamente inválidos são descartados em silêncio, nunca
 * enviados.
 */
export function construirEscada(insumo: InsumoConsulta): ConsultaModelo[] {
  const nucleo = expressao(insumo.classificacao);
  if (!nucleo.texto) return [];

  const qualificadores = [...(insumo.temas ?? []), ...(insumo.pedidos ?? [])]
    .map((f) => expressao(f).texto)
    .filter(Boolean)
    .slice(0, MAX_QUALIFICADORES);

  const exclusoes = (insumo.excluir ?? [])
    .map((f) => expressao(f).texto)
    .filter(Boolean);

  const conjuncao = qualificadores.length ? ` E ${qualificadores.join(" E ")}` : "";
  const disjuncao = qualificadores.length ? ` E ${grupoOu(qualificadores)}` : "";
  const negativa = exclusoes.length ? ` NAO ${grupoOu(exclusoes)}` : "";

  const candidatos: Array<{ texto: string; explicacao: string }> = [
    {
      texto: `${nucleo.texto}${conjuncao}${negativa}`,
      explicacao:
        "Classe da ação somada a todos os elementos distintivos, excluindo o que desqualifica o modelo. É a busca mais aderente ao caso.",
    },
    {
      texto: `${nucleo.texto}${disjuncao}${negativa}`,
      explicacao:
        "Exige a classe da ação e ao menos um dos elementos distintivos. Amplia o alcance quando a combinação exata não aparece no acervo.",
    },
    {
      texto: `${nucleo.texto}${disjuncao}`,
      explicacao: "Mesma abertura anterior, sem as exclusões. Traz também modelos de contexto processual diverso.",
    },
    {
      texto: nucleo.texto,
      explicacao: "Apenas a classe da ação. Último recurso: garante retorno, ao custo de exigir triagem mais dura.",
    },
  ];

  const vistos = new Set<string>();
  const escada: ConsultaModelo[] = [];
  for (const c of candidatos) {
    const texto = c.texto.trim().replace(/\s+/g, " ");
    if (vistos.has(texto)) continue;
    if (!validar(texto).ok) continue;
    vistos.add(texto);
    escada.push({
      texto,
      tipoAto: insumo.tipoAto,
      dataInicial: insumo.dataInicial,
      dataFinal: insumo.dataFinal,
      nivel: escada.length + 1,
      explicacao: c.explicacao,
    });
  }
  return escada;
}
