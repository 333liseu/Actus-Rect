/**
 * Demonstração do construtor de consultas — não toca a rede.
 *
 *   npx tsx scripts/demo-consulta.ts
 *
 * Serve para conferir, a olho, se as expressões geradas são as que um assessor
 * escreveria à mão na busca do Projudi. É o critério de aceitação desta peça.
 */

import { construirEscada, expressao, radical, validar } from "../server/acervo/construtor-consulta.js";
import { FILTROS, ID_ARQUIVO_TIPO, ROTULO_ARQUIVO_TIPO } from "../server/acervo/config.js";
import type { InsumoConsulta } from "../server/acervo/tipos.js";

const CASOS: Array<{ titulo: string; insumo: InsumoConsulta }> = [
  {
    titulo: "Declaratória de inexistência de débito com negativação",
    insumo: {
      classificacao: "ação declaratória de inexistência de débito",
      temas: ["ausência de notificação prévia", "inscrição indevida em cadastro de inadimplentes"],
      pedidos: ["dano moral"],
      excluir: ["revelia"],
      tipoAto: "sentenca",
      dataInicial: "01/01/2024",
    },
  },
  {
    titulo: "Obrigação de fazer contra operadora de plano de saúde",
    insumo: {
      classificacao: "ação de obrigação de fazer",
      temas: ["negativa de cobertura por operadora de plano de saúde", "rol da ANS"],
      pedidos: ["tutela de urgência"],
      tipoAto: "decisao",
    },
  },
  {
    titulo: "Ambiental — supressão de vegetação em área protegida",
    insumo: {
      classificacao: "ação civil pública ambiental",
      temas: ["supressão de vegetação em área de preservação permanente"],
      pedidos: ["reparação do dano ambiental"],
      tipoAto: "sentenca",
    },
  },
  {
    titulo: "Insumo pobre — só a classificação",
    insumo: { classificacao: "ação monitória", tipoAto: "despacho" },
  },
  {
    titulo: "Degenerado — classificação só com ruído",
    insumo: { classificacao: "ação do processo", tipoAto: "sentenca" },
  },
];

console.log("FILTROS FIXOS (não variam por caso)");
console.log(`  serventia   ${FILTROS.serventia}  ·  id ${FILTROS.idServentia}`);
console.log(`  magistrado  ${FILTROS.usuario}  ·  id ${FILTROS.idUsuario}`);
console.log();

console.log("RADICAIS");
for (const p of ["declaratória", "inexistência", "negativação", "notificação", "dano", "ANS", "ambiental"]) {
  console.log(`  ${p.padEnd(16)} → ${radical(p)}`);
}
console.log();

console.log("ESCOLHA DE OPERADOR");
for (const f of ["dano moral", "declaratória de inexistência", "ausência de notificação prévia"]) {
  console.log(`  ${f.padEnd(34)} → ${expressao(f).texto}`);
}
console.log();

for (const caso of CASOS) {
  const tipoId = ID_ARQUIVO_TIPO[caso.insumo.tipoAto];
  console.log("─".repeat(78));
  console.log(caso.titulo.toUpperCase());
  console.log(
    `tipo de ato: ${ROTULO_ARQUIVO_TIPO[caso.insumo.tipoAto]}` +
      (tipoId ? ` (id ${tipoId})` : "  ⚠ id não descoberto — buscar no autocomplete"),
  );
  const escada = construirEscada(caso.insumo);
  if (escada.length === 0) {
    console.log("  ✗ nenhuma consulta gerada — insumo insuficiente, não se consulta o Projudi");
    console.log();
    continue;
  }
  for (const c of escada) {
    const v = validar(c.texto);
    console.log(`\n  nível ${c.nivel} ${v.ok ? "✓" : "✗ " + JSON.stringify(v.problemas)}`);
    console.log(`  ${c.texto}`);
    console.log(`  └─ ${c.explicacao}`);
  }
  console.log();
}
