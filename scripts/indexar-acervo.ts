/**
 * Indexação e consulta do acervo local.
 *
 *   npx tsx scripts/indexar-acervo.ts acervo_sentenca.jsonl [outro.jsonl ...]
 *   npx tsx scripts/indexar-acervo.ts --stats
 *   npx tsx scripts/indexar-acervo.ts --buscar "(declarat$ PROX inexist$) E dano$"
 *   npx tsx scripts/indexar-acervo.ts --caso        (roda a escada de um caso exemplo)
 *
 * O índice fica em ./data/acervo.db (ajustável por ACERVO_INDICE).
 */

import { existsSync } from "node:fs";
import { abrir, buscar, estatisticas, indexarJsonl, CAMINHO_INDICE } from "../server/acervo/indice.js";
import { paraFts5 } from "../server/acervo/traduzir-fts.js";
import { construirEscada } from "../server/acervo/construtor-consulta.js";
import type { InsumoConsulta } from "../server/acervo/tipos.js";

const args = process.argv.slice(2);
const db = abrir();

function mostrarEstatisticas() {
  const e = estatisticas(db);
  console.log(`\níndice: ${CAMINHO_INDICE}`);
  console.log(`  documentos    ${e.total.toLocaleString("pt-BR")}`);
  console.log(`  por tipo      ${JSON.stringify(e.porTipo)}`);
  console.log(`  período       ${e.maisAntigo || "—"} a ${e.maisRecente || "—"}`);
  console.log(`  tamanho médio ${e.charsMedio.toLocaleString("pt-BR")} caracteres`);
}

function executar(expressao: string, limite = 5) {
  const t0 = Date.now();
  const { achados, fts, observacoes } = buscar(db, expressao, { limite });
  const ms = Date.now() - t0;
  console.log(`\n  projudi: ${expressao}`);
  console.log(`  fts5   : ${fts || "(vazia)"}`);
  for (const o of observacoes) console.log(`  nota   : ${o}`);
  console.log(`  ${achados.length} achados em ${ms} ms`);
  for (const a of achados) {
    console.log(
      `\n   ${(a.pontuacao * 100).toFixed(0).padStart(3)}%  ${a.numeroProcesso}  ${a.dataBr}` +
        `  ${a.tipo}  ${a.chars.toLocaleString("pt-BR")} chars`,
    );
    console.log(`         ${a.justificativa}`);
    console.log(`         ${a.trecho.replace(/\s+/g, " ").slice(0, 190)}`);
  }
}

if (args.includes("--stats")) {
  mostrarEstatisticas();
} else if (args.includes("--buscar")) {
  const expr = args[args.indexOf("--buscar") + 1];
  if (!expr) {
    console.error("faltou a expressão de busca");
    process.exit(1);
  }
  executar(expr);
} else if (args.includes("--caso")) {
  const insumo: InsumoConsulta = {
    classificacao: "ação declaratória de inexistência de débito",
    temas: ["ausência de notificação prévia", "inscrição indevida em cadastro de inadimplentes"],
    pedidos: ["dano moral"],
    excluir: ["revelia"],
    tipoAto: "sentenca",
  };
  console.log("\nescada de consultas para o caso exemplo:");
  for (const c of construirEscada(insumo)) {
    console.log(`\n${"─".repeat(76)}\nNÍVEL ${c.nivel} — ${c.explicacao}`);
    executar(c.texto, 3);
  }
} else if (args.length > 0) {
  let totais = { lidos: 0, inseridos: 0, atualizados: 0, ignorados: 0 };
  for (const arq of args) {
    if (!existsSync(arq)) {
      console.error(`  ✗ não encontrei ${arq}`);
      continue;
    }
    const t0 = Date.now();
    const r = indexarJsonl(db, arq);
    const s = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(
      `  ✓ ${arq}: ${r.lidos} lidos, ${r.inseridos} novos, ${r.atualizados} atualizados,` +
        ` ${r.ignorados} ignorados  (${s}s)`,
    );
    for (const [motivo, n] of Object.entries(r.motivos)) console.log(`      ${n}× ${motivo}`);
    totais = {
      lidos: totais.lidos + r.lidos,
      inseridos: totais.inseridos + r.inseridos,
      atualizados: totais.atualizados + r.atualizados,
      ignorados: totais.ignorados + r.ignorados,
    };
  }
  console.log(`\ntotal: ${totais.inseridos} novos, ${totais.atualizados} atualizados`);
  mostrarEstatisticas();
} else {
  console.log(`
uso:
  npx tsx scripts/indexar-acervo.ts <arquivo.jsonl> [...]   indexa
  npx tsx scripts/indexar-acervo.ts --stats                 estado do índice
  npx tsx scripts/indexar-acervo.ts --buscar "<expressão>"  consulta avulsa
  npx tsx scripts/indexar-acervo.ts --caso                  escada de um caso exemplo
`);
  const traduzido = paraFts5("(declarat$ PROX inexist$) E dano$ NAO revelia$");
  console.log(`exemplo de tradução:\n  ${traduzido.fts}\n`);
}
