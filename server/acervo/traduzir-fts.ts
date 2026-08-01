/**
 * Actus Rect — tradutor de consulta Projudi → FTS5 (server-side only).
 *
 * O construtor produz expressões na sintaxe do Projudi porque é a que o
 * assessor lê e confere. O índice local fala FTS5. Esta peça converte uma na
 * outra, preservando a semântica.
 *
 * O mapeamento foi verificado contra o motor real, não deduzido:
 *
 *   $      → *                 truncamento de prefixo
 *   E      → AND
 *   OU     → OR
 *   NAO    → NOT
 *   ADJ    → NEAR(a b, 0)      adjacência estrita — rejeita termo intercalado
 *   PROX   → NEAR(a b, 10)     proximidade
 *
 * `NEAR(a b, 0)` reproduz `ADJ` melhor que uma frase entre aspas, porque
 * funciona com termos truncados: `"dano* moral*"` não é frase válida em FTS5,
 * mas `NEAR(dano* moral*, 0)` é.
 *
 * Acentos não são problema: o índice usa `unicode61 remove_diacritics 2`, que
 * normaliza na indexação e na consulta. `débit*` acha "debito" e vice-versa.
 */

/** Distância de `PROX`, em tokens. */
const DISTANCIA_PROX = Number(process.env.ACERVO_DISTANCIA_PROX ?? 10);

type Token = { tipo: "termo" | "op" | "abre" | "fecha"; valor: string };

const OPERADORES: Record<string, string> = {
  E: "AND",
  OU: "OR",
  NAO: "NOT",
  ADJ: "ADJ",
  PROX: "PROX",
};

function tokenizar(expr: string): Token[] {
  const tokens: Token[] = [];
  for (const bruto of expr.replace(/([()])/g, " $1 ").split(/\s+/)) {
    const t = bruto.trim();
    if (!t) continue;
    if (t === "(") tokens.push({ tipo: "abre", valor: "(" });
    else if (t === ")") tokens.push({ tipo: "fecha", valor: ")" });
    else if (OPERADORES[t.toUpperCase()]) tokens.push({ tipo: "op", valor: t.toUpperCase() });
    else tokens.push({ tipo: "termo", valor: normalizarTermo(t) });
  }
  return tokens;
}

/**
 * Converte um termo do Projudi para FTS5. Mantém apenas letras, dígitos e o
 * marcador de truncamento — qualquer outro caractere quebraria a consulta ou
 * permitiria injeção de sintaxe.
 */
function normalizarTermo(t: string): string {
  const truncado = t.endsWith("$") || t.endsWith("*");
  const nu = t.replace(/[$*]$/, "").replace(/[^\p{L}\p{N}]/gu, "");
  if (!nu) return "";
  return truncado ? `${nu}*` : nu;
}

export interface ResultadoTraducao {
  /** Expressão pronta para `MATCH`. Vazia se nada sobreviveu. */
  fts: string;
  /** Ajustes feitos, para a auditoria (§18). */
  observacoes: string[];
}

/**
 * Traduz a expressão. Nunca lança: entrada inválida devolve `fts: ""`, e o
 * chamador decide o que fazer — melhor não buscar que buscar errado.
 */
export function paraFts5(expressao: string): ResultadoTraducao {
  const observacoes: string[] = [];
  const tokens = tokenizar(expressao).filter((t) => !(t.tipo === "termo" && !t.valor));

  // ADJ e PROX são infixos binários e viram função. Reescreve termo-op-termo.
  const saida: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.tipo === "op" && (t.valor === "ADJ" || t.valor === "PROX")) {
      const esq = saida[saida.length - 1];
      const dir = tokens[i + 1];
      if (esq?.tipo === "termo" && dir?.tipo === "termo") {
        const distancia = t.valor === "ADJ" ? 0 : DISTANCIA_PROX;
        saida.pop();
        saida.push({ tipo: "termo", valor: `NEAR(${esq.valor} ${dir.valor}, ${distancia})` });
        i++; // consome o operando da direita
        continue;
      }
      // Operando não simples (grupo entre parênteses, por exemplo): não há
      // equivalente direto. Degrada para AND e registra, em vez de inventar.
      observacoes.push(`"${t.valor}" entre expressões compostas foi reduzido a AND`);
      saida.push({ tipo: "op", valor: "E" });
      continue;
    }
    saida.push(t);
  }

  const partes = saida.map((t) => (t.tipo === "op" ? OPERADORES[t.valor] ?? "AND" : t.valor));
  let fts = partes.join(" ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").trim();

  // Sobras sintáticas que o FTS5 rejeitaria.
  fts = fts.replace(/^(AND|OR|NOT)\s+/i, "").replace(/\s+(AND|OR|NOT)$/i, "");
  if (!fts.replace(/[()\s]/g, "")) return { fts: "", observacoes: ["expressão vazia"] };

  return { fts, observacoes };
}
