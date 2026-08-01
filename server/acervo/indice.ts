/**
 * Actus Rect — índice local do acervo (server-side only).
 *
 * A busca própria que substitui a do Projudi. Sobre SQLite FTS5, que já vem no
 * Node 24 (`node:sqlite`) — sem dependência nova, sem serviço para subir.
 *
 * Por que FTS5 e não um índice invertido próprio: ele já entrega BM25,
 * proximidade, truncamento e normalização de acento, tudo em C, e aguenta os
 * ~90 mil documentos do acervo sem esforço. Escrever isso à mão seria pior e
 * mais lento.
 *
 * A tokenização usa `unicode61 remove_diacritics 2`, que normaliza acentos na
 * indexação e na consulta — `débit*` acha "debito" e `debit*` acha "débito".
 */

import { DatabaseSync } from "node:sqlite";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { paraFts5 } from "./traduzir-fts.js";
import type {
  ConectorAcervo,
  ConsultaModelo,
  DocumentoIntegro,
  EstadoAcervo,
  TipoAto,
  TrechoResultado,
} from "./tipos.js";

export const CAMINHO_INDICE = process.env.ACERVO_INDICE || "./data/acervo.db";

/** Peso da aderência textual contra o peso da atualidade, no escore final. */
const PESO_RELEVANCIA = Number(process.env.ACERVO_PESO_RELEVANCIA ?? 0.75);
/** Meia-vida da atualidade, em anos: um ato mais velho que isso perde metade. */
const MEIA_VIDA_ANOS = Number(process.env.ACERVO_MEIA_VIDA_ANOS ?? 3);

// ─────────────────────────── esquema ───────────────────────────

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS documento (
  id_arquivo      TEXT PRIMARY KEY,
  numero_processo TEXT,
  vara            TEXT,
  magistrado      TEXT,
  tipo            TEXT,
  data_iso        TEXT,
  data_br         TEXT,
  texto           TEXT NOT NULL,
  chars           INTEGER,
  coletado_em     TEXT
);
CREATE INDEX IF NOT EXISTS idx_doc_tipo ON documento(tipo);
CREATE INDEX IF NOT EXISTS idx_doc_data ON documento(data_iso);

CREATE VIRTUAL TABLE IF NOT EXISTS documento_fts USING fts5(
  texto,
  content='documento',
  content_rowid='rowid',
  tokenize='unicode61 remove_diacritics 2'
);
`;

export function abrir(caminho = CAMINHO_INDICE): DatabaseSync {
  const pasta = dirname(caminho);
  if (pasta && pasta !== "." && !existsSync(pasta)) mkdirSync(pasta, { recursive: true });
  const db = new DatabaseSync(caminho);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec(ESQUEMA);
  return db;
}

// ─────────────────────────── normalização ───────────────────────────

const TIPOS: Record<string, TipoAto> = {
  sentenca: "sentenca",
  sentença: "sentenca",
  decisao: "decisao",
  decisão: "decisao",
  despacho: "despacho",
};

export function normalizarTipo(bruto: string): TipoAto | null {
  const chave = (bruto || "").trim().toLowerCase();
  return TIPOS[chave] ?? null;
}

/** `dd/mm/aaaa` → `aaaa-mm-dd`, para que a ordenação por data seja lexicográfica. */
export function dataIso(br: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((br || "").trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
}

// ─────────────────────────── ingestão ───────────────────────────

export interface ResumoIngestao {
  lidos: number;
  inseridos: number;
  atualizados: number;
  ignorados: number;
  motivos: Record<string, number>;
}

/**
 * Indexa um arquivo JSONL produzido pelo coletor. Reindexar o mesmo arquivo é
 * seguro: a chave é o `id_arquivo`, e um documento já presente é substituído.
 */
export function indexarJsonl(db: DatabaseSync, caminho: string): ResumoIngestao {
  const resumo: ResumoIngestao = {
    lidos: 0,
    inseridos: 0,
    atualizados: 0,
    ignorados: 0,
    motivos: {},
  };
  const recusar = (motivo: string) => {
    resumo.ignorados++;
    resumo.motivos[motivo] = (resumo.motivos[motivo] ?? 0) + 1;
  };

  const existe = db.prepare("SELECT rowid FROM documento WHERE id_arquivo = ?");
  const apagarFts = db.prepare("DELETE FROM documento_fts WHERE rowid = ?");
  const apagarDoc = db.prepare("DELETE FROM documento WHERE id_arquivo = ?");
  const inserirDoc = db.prepare(`
    INSERT INTO documento
      (id_arquivo, numero_processo, vara, magistrado, tipo, data_iso, data_br, texto, chars, coletado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const inserirFts = db.prepare("INSERT INTO documento_fts(rowid, texto) VALUES (?, ?)");

  db.exec("BEGIN");
  try {
    for (const linha of readFileSync(caminho, "utf-8").split("\n")) {
      const cru = linha.trim();
      if (!cru) continue;
      resumo.lidos++;

      let r: Record<string, unknown>;
      try {
        r = JSON.parse(cru) as Record<string, unknown>;
      } catch {
        recusar("json inválido");
        continue;
      }

      const id = String(r.id_arquivo ?? "").trim();
      const texto = String(r.texto ?? "").trim();
      if (!id) {
        recusar("sem id_arquivo");
        continue;
      }
      if (texto.length < 200) {
        // Abaixo disso não é ato judicial: é sobra de extração.
        recusar("texto curto demais");
        continue;
      }

      const tipo = normalizarTipo(String(r.tipo ?? ""));
      const anterior = existe.get(id) as { rowid: number } | undefined;
      if (anterior) {
        apagarFts.run(anterior.rowid);
        apagarDoc.run(id);
        resumo.atualizados++;
      } else {
        resumo.inseridos++;
      }

      const br = String(r.data_publicacao ?? "");
      inserirDoc.run(
        id,
        String(r.numero_processo ?? ""),
        String(r.vara ?? ""),
        String(r.magistrado ?? ""),
        tipo ?? "",
        dataIso(br),
        br,
        texto,
        texto.length,
        String(r.coletado_em ?? ""),
      );
      const novo = existe.get(id) as { rowid: number };
      inserirFts.run(novo.rowid, texto);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return resumo;
}

// ─────────────────────────── busca ───────────────────────────

export interface OpcoesBusca {
  tipo?: TipoAto;
  /** `aaaa-mm-dd`. */
  desde?: string;
  ate?: string;
  limite?: number;
}

export interface Achado {
  idArquivo: string;
  numeroProcesso: string;
  tipo: string;
  dataBr: string;
  dataIso: string;
  chars: number;
  /** Trecho com o destaque, no formato «termo». */
  trecho: string;
  /** Aderência textual (BM25 invertido: maior é melhor). */
  relevancia: number;
  /** 1,0 para um ato de hoje; decai com a idade. */
  atualidade: number;
  /** Combinação das duas, entre 0 e 1. */
  pontuacao: number;
  justificativa: string;
}

function atualidadeDe(dataIso: string, hoje: Date): number {
  if (!dataIso) return 0.5; // sem data, nem premia nem pune
  const t = Date.parse(dataIso);
  if (Number.isNaN(t)) return 0.5;
  const anos = (hoje.getTime() - t) / (365.25 * 24 * 3600 * 1000);
  if (anos <= 0) return 1;
  return Math.pow(0.5, anos / MEIA_VIDA_ANOS);
}

/**
 * Executa a consulta e devolve os achados ordenados pelo escore combinado.
 *
 * A ordenação não é a do BM25 puro de propósito. Para servir de modelo, um ato
 * recente vale mais que um antigo de aderência parecida: mudou o CPC, mudou a
 * jurisprudência e mudou a própria escrita do magistrado. O peso é ajustável.
 */
export function buscar(db: DatabaseSync, expressaoProjudi: string, op: OpcoesBusca = {}): {
  achados: Achado[];
  fts: string;
  observacoes: string[];
} {
  const { fts, observacoes } = paraFts5(expressaoProjudi);
  if (!fts) return { achados: [], fts: "", observacoes };

  const limite = Math.max(1, Math.min(op.limite ?? 20, 200));
  const sql = `
    SELECT d.id_arquivo, d.numero_processo, d.tipo, d.data_br, d.data_iso, d.chars,
           bm25(documento_fts) AS bm25,
           snippet(documento_fts, 0, '«', '»', ' … ', 28) AS trecho
    FROM documento_fts
    JOIN documento d ON d.rowid = documento_fts.rowid
    WHERE documento_fts MATCH ?
      AND (? = '' OR d.tipo = ?)
      AND (? = '' OR d.data_iso >= ?)
      AND (? = '' OR d.data_iso <= ?)
    ORDER BY bm25
    LIMIT ?
  `;

  let linhas: Array<Record<string, unknown>>;
  try {
    linhas = db
      .prepare(sql)
      .all(
        fts,
        op.tipo ?? "", op.tipo ?? "",
        op.desde ?? "", op.desde ?? "",
        op.ate ?? "", op.ate ?? "",
        // Busca um excedente para reordenar pelo escore combinado sem perder
        // bons candidatos que o BM25 puro deixaria fora do corte.
        limite * 4,
      ) as Array<Record<string, unknown>>;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { achados: [], fts, observacoes: [...observacoes, `FTS5 rejeitou a consulta: ${msg}`] };
  }

  if (linhas.length === 0) return { achados: [], fts, observacoes };

  // BM25 do SQLite é negativo, quanto menor melhor. Inverte e normaliza no lote.
  const brutos = linhas.map((l) => -Number(l.bm25 ?? 0));
  const maior = Math.max(...brutos, 1e-9);
  const hoje = new Date();

  const achados = linhas.map((l, i): Achado => {
    const relevancia = brutos[i] / maior;
    const atualidade = atualidadeDe(String(l.data_iso ?? ""), hoje);
    const pontuacao = relevancia * PESO_RELEVANCIA + atualidade * (1 - PESO_RELEVANCIA);
    const ano = String(l.data_br ?? "").slice(-4);
    return {
      idArquivo: String(l.id_arquivo),
      numeroProcesso: String(l.numero_processo ?? ""),
      tipo: String(l.tipo ?? ""),
      dataBr: String(l.data_br ?? ""),
      dataIso: String(l.data_iso ?? ""),
      chars: Number(l.chars ?? 0),
      trecho: String(l.trecho ?? ""),
      relevancia,
      atualidade,
      pontuacao,
      justificativa:
        `aderência ${(relevancia * 100).toFixed(0)}%` +
        (ano ? `, ato de ${ano} (atualidade ${(atualidade * 100).toFixed(0)}%)` : ""),
    };
  });

  achados.sort((a, b) => b.pontuacao - a.pontuacao);
  return { achados: achados.slice(0, limite), fts, observacoes };
}

export function textoDe(db: DatabaseSync, idArquivo: string): DocumentoIntegro | null {
  const l = db
    .prepare("SELECT * FROM documento WHERE id_arquivo = ?")
    .get(idArquivo) as Record<string, unknown> | undefined;
  if (!l) return null;
  return {
    idArquivo: String(l.id_arquivo),
    processoNumero: String(l.numero_processo ?? ""),
    tipoAto: (normalizarTipo(String(l.tipo ?? "")) ?? "sentenca") as TipoAto,
    data: String(l.data_br ?? ""),
    texto: String(l.texto ?? ""),
    origem: "base-interna",
    obtidoEm: String(l.coletado_em ?? ""),
  };
}

export interface Estatisticas {
  total: number;
  porTipo: Record<string, number>;
  maisAntigo: string;
  maisRecente: string;
  charsMedio: number;
}

export function estatisticas(db: DatabaseSync): Estatisticas {
  const t = db.prepare("SELECT COUNT(*) n, AVG(chars) m FROM documento").get() as Record<string, number>;
  const tipos = db
    .prepare("SELECT tipo, COUNT(*) n FROM documento GROUP BY tipo")
    .all() as Array<{ tipo: string; n: number }>;
  const d = db
    .prepare("SELECT MIN(NULLIF(data_iso,'')) a, MAX(data_iso) b FROM documento")
    .get() as Record<string, string>;
  return {
    total: Number(t.n ?? 0),
    porTipo: Object.fromEntries(tipos.map((x) => [x.tipo || "(sem tipo)", x.n])),
    maisAntigo: d?.a ?? "",
    maisRecente: d?.b ?? "",
    charsMedio: Math.round(Number(t.m ?? 0)),
  };
}

// ─────────────────────────── conector ───────────────────────────

/**
 * O índice local satisfaz o mesmo contrato do conector do Projudi. Para o
 * resto do sistema, buscar no acervo próprio ou no portal é indistinguível —
 * que era o ponto de definir `ConectorAcervo` desde o começo.
 */
export class ConectorBaseInterna implements ConectorAcervo {
  readonly modo = "base-interna" as const;
  private db: DatabaseSync | null = null;

  constructor(private caminho = CAMINHO_INDICE) {}

  private conectar(): DatabaseSync {
    if (!this.db) this.db = abrir(this.caminho);
    return this.db;
  }

  async disponivel(): Promise<EstadoAcervo> {
    try {
      const n = estatisticas(this.conectar()).total;
      if (n === 0) {
        return { disponivel: false, motivo: "nao-configurado", detalhe: "índice vazio — rode a indexação" };
      }
      return { disponivel: true };
    } catch (e) {
      return {
        disponivel: false,
        motivo: "desconhecido",
        detalhe: e instanceof Error ? e.message : String(e),
      };
    }
  }

  async buscar(consulta: ConsultaModelo): Promise<TrechoResultado[]> {
    const { achados } = buscar(this.conectar(), consulta.texto, {
      tipo: consulta.tipoAto,
      desde: consulta.dataInicial ? dataIso(consulta.dataInicial) : undefined,
      ate: consulta.dataFinal ? dataIso(consulta.dataFinal) : undefined,
    });
    return achados.map((a, i) => ({
      idArquivo: a.idArquivo,
      processoNumero: a.numeroProcesso,
      tipoAto: consulta.tipoAto,
      data: a.dataBr,
      trecho: a.trecho,
      posicao: i + 1,
      consulta,
    }));
  }

  async baixar(idArquivo: string): Promise<DocumentoIntegro> {
    const doc = textoDe(this.conectar(), idArquivo);
    if (!doc) throw new Error(`documento ${idArquivo} não está no índice`);
    return doc;
  }

  fechar(): void {
    this.db?.close();
    this.db = null;
  }
}
