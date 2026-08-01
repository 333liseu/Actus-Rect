import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Download,
  ArrowRight,
  AlertTriangle,
  Search,
  FileText,
  CheckCircle,
} from "lucide-react";
import { useAppStore } from "../../store";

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

interface FactRow {
  id: string;
  fact: string;
  who: string;
  piece: string;
  pieceLabel: string;
  proof: string;
  loc: string;
  status: string;
  obs: string;
  critical?: boolean;
}

const FACT_ROWS: FactRow[] = [
  { id: "f1",  fact: "Contrato de consultoria firmado em 12/03/2022",    who: "Autor",  piece: "PI",  pieceLabel: "Petição Inicial",  proof: "Contrato físico (Doc. 1)",           loc: "fl. 14",  status: "comprovado",    obs: "Autenticado por perícia (fl. 260).",          critical: true },
  { id: "f2",  fact: "Pagamento integral de R$ 48.000,00",               who: "Autor",  piece: "PI",  pieceLabel: "Petição Inicial",  proof: "Comprovante TED (Doc. 2)",           loc: "fl. 22",  status: "comprovado",    obs: "Comprovante bancário íntegro.",              critical: true },
  { id: "f3",  fact: "Prazo ajustado de 15 dias",                        who: "Autor",  piece: "PI",  pieceLabel: "Petição Inicial",  proof: "WhatsApp print (Doc. 3)",            loc: "fl. 31",  status: "apenas-alegado", obs: "Print sem ata notarial.",                    critical: true },
  { id: "f4",  fact: "Prazo contratual de 90 dias",                      who: "Réu",    piece: "CT",  pieceLabel: "Contestação",      proof: "Parágrafo Primeiro do contrato",     loc: "fl. 14",  status: "comprovado",    obs: "Confirmado pela perícia (fl. 292).",          critical: true },
  { id: "f5",  fact: "Notificação extrajudicial em 18/08/2022",          who: "Autor",  piece: "PI",  pieceLabel: "Petição Inicial",  proof: "AR dos Correios (Doc. 4)",           loc: "fl. 47",  status: "comprovado",    obs: "Recebimento efetivamente comprovado." },
  { id: "f6",  fact: "Inadimplemento da Ré no prazo de 15 dias",        who: "Autor",  piece: "PI",  pieceLabel: "Petição Inicial",  proof: "Inferência da narrativa",            loc: "—",       status: "contraditorio", obs: "Conflito direto com prazo de 90 dias.",       critical: true },
  { id: "f7",  fact: "Abalo psíquico e frustração de expectativas",      who: "Autor",  piece: "PI",  pieceLabel: "Petição Inicial",  proof: "—",                                   loc: "—",       status: "nao-localizado", obs: "Sem documentação médica ou testemunhal." },
  { id: "f8",  fact: "Ausência de aceite formal dos 15 dias",            who: "Réu",    piece: "CT",  pieceLabel: "Contestação",      proof: "Cadeia do WhatsApp",                  loc: "fl. 118", status: "parcial",       obs: "Metadados íntegros mas sem resposta positiva." },
  { id: "f9",  fact: "Conduta informal posterior confirmaria 15d",       who: "Autor",  piece: "RP",  pieceLabel: "Réplica",          proof: "Correspondência complementar",        loc: "fl. 220", status: "apenas-alegado", obs: "Alegação não sustentada por elemento novo." },
  { id: "f10", fact: "Integridade do contrato físico",                   who: "Perito", piece: "LAU", pieceLabel: "Laudo Pericial",   proof: "Exame grafotécnico",                  loc: "fl. 260", status: "comprovado",    obs: "Sem sinais de adulteração." },
  { id: "f11", fact: "Relação de consumo (CDC)",                         who: "Autor",  piece: "PI",  pieceLabel: "Petição Inicial",  proof: "Alegação jurídica",                   loc: "fl. 15",  status: "parcial",       obs: "Enquadramento pendente de análise judicial." },
  { id: "f12", fact: "Prorrogação tácita do prazo",                      who: "Autor",  piece: "RP",  pieceLabel: "Réplica",          proof: "—",                                   loc: "—",       status: "nao-localizado", obs: "Afirmação sem elementos probatórios." },
];

interface StatusMeta {
  color: string;
  label: string;
  icon: "check-circle" | "shield-check" | "alert-triangle" | "search";
}

const STATUS_META: Record<string, StatusMeta> = {
  comprovado:       { color: "emerald", label: "Comprovado",     icon: "check-circle" },
  parcial:          { color: "blue",    label: "Parcialmente",   icon: "shield-check" },
  "apenas-alegado": { color: "amber",   label: "Apenas alegado", icon: "alert-triangle" },
  contraditorio:    { color: "rose",    label: "Contraditório",  icon: "alert-triangle" },
  "nao-localizado": { color: "slate",   label: "Não localizado", icon: "search" },
};

function StatusIcon({ icon, size = 9, style }: { icon: string; size?: number; style?: React.CSSProperties }) {
  if (icon === "check-circle") return <CheckCircle size={size} style={style} />;
  if (icon === "shield-check") return <ShieldCheck size={size} style={style} />;
  if (icon === "alert-triangle") return <AlertTriangle size={size} style={style} />;
  if (icon === "search") return <Search size={size} style={style} />;
  return null;
}

function FilterDropdown({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-semibold text-slate-500">{label}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-white border border-slate-200 rounded-md px-2 py-1 text-[11px] font-bold text-slate-800 outline-none hover:border-slate-400 cursor-pointer"
      >
        {options.map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

function SectionBlock({ label, danger, children }: { label: string; danger?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <p className={`text-[10px] font-black uppercase tracking-widest mb-2 ${danger ? "text-rose-700" : "text-slate-400"}`}>{label}</p>
      <div className={danger ? "bg-rose-50 border border-rose-200 rounded-lg p-3" : ""}>{children}</div>
    </div>
  );
}

const PIECE_ID_MAP: Record<string, string> = { PI: "pi", CT: "ct", RP: "rp", LAU: "lau" };

export default function FactsMapPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeCase, setActivePieceId } = useAppStore();
  const [filters, setFilters] = useState({ who: "all", status: "all", piece: "all", critical: false });
  const [selectedId, setSelectedId] = useState("f3");

  const rows = FACT_ROWS.filter((r) => {
    if (filters.who !== "all" && r.who !== filters.who) return false;
    if (filters.status !== "all" && r.status !== filters.status) return false;
    if (filters.piece !== "all" && r.piece !== filters.piece) return false;
    if (filters.critical && !r.critical) return false;
    return true;
  });

  const selected = FACT_ROWS.find((r) => r.id === selectedId);
  const counts = FACT_ROWS.reduce<Record<string, number>>((a, r) => { a[r.status] = (a[r.status] ?? 0) + 1; return a; }, {});
  const robustez = Math.round(((counts.comprovado ?? 0) / FACT_ROWS.length) * 100);

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="px-8 py-5 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/case/${id}/consolidation`)}
            className="p-2 -ml-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center shadow-md">
            <ShieldCheck size={22} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 text-blue-700 text-[9px] font-black uppercase tracking-widest rounded">
                Auditável
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Partir do provado</span>
            </div>
            <h2 className="text-2xl font-serif font-black text-slate-900 tracking-tight mt-0.5">Mapa de Fatos e Provas</h2>
            <p className="text-[10px] font-mono text-slate-500 mt-0.5">
              {activeCase?.processNumber ?? "5024781-37.2024.8.09.0051"} · {FACT_ROWS.length} fatos auditados · origens: PI · CT · RP · LAU
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-lg">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-widest">Robustez probatória</span>
            <span className="text-sm font-mono font-black text-emerald-900">{robustez}%</span>
          </div>
          <button className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-lg hover:border-slate-400">
            <Download size={14} /> Exportar mapa
          </button>
          <button
            onClick={() => navigate(`/case/${id}`)}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-black text-white bg-slate-900 rounded-lg hover:bg-slate-800 shadow-md uppercase tracking-wider"
          >
            Enviar para a análise <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="px-8 pt-5 pb-3 grid grid-cols-5 gap-3 bg-white border-b border-slate-200">
        {(Object.entries(STATUS_META) as [string, StatusMeta][]).map(([k, m]) => (
          <button
            key={k}
            onClick={() => setFilters((f) => ({ ...f, status: f.status === k ? "all" : k }))}
            className={`border rounded-xl p-3 text-left transition-all ${filters.status === k ? "ring-2 shadow-md" : "hover:border-slate-300"}`}
            style={{
              borderColor: HL_BORDER[m.color] + "40",
              backgroundColor: HL_BG[m.color],
              ...(filters.status === k ? { outline: `2px solid ${HL_BORDER[m.color]}`, outlineOffset: "1px" } : {}),
            }}
          >
            <div className="flex items-center gap-1.5 mb-1">
              <StatusIcon icon={m.icon} size={11} style={{ color: HL_BORDER[m.color] }} />
              <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: HL_BORDER[m.color] }}>
                {m.label}
              </p>
            </div>
            <p className="text-2xl font-black font-mono text-slate-900 leading-none">{counts[k] ?? 0}</p>
            <p className="text-[10px] text-slate-500 mt-1">fatos</p>
          </button>
        ))}
      </div>

      <div className="px-8 py-3 bg-white border-b border-slate-200 flex items-center gap-3 flex-shrink-0">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Filtros</span>
        <FilterDropdown
          label="Quem afirma"
          value={filters.who}
          onChange={(v) => setFilters((f) => ({ ...f, who: v }))}
          options={[["all", "Todos"], ["Autor", "Autor"], ["Réu", "Réu"], ["Perito", "Perito"]]}
        />
        <FilterDropdown
          label="Peça de origem"
          value={filters.piece}
          onChange={(v) => setFilters((f) => ({ ...f, piece: v }))}
          options={[["all", "Todas"], ["PI", "Petição Inicial"], ["CT", "Contestação"], ["RP", "Réplica"], ["LAU", "Laudo Pericial"]]}
        />
        <FilterDropdown
          label="Status"
          value={filters.status}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
          options={[["all", "Todos"], ...Object.entries(STATUS_META).map(([k, m]) => [k, m.label] as [string, string])]}
        />
        <button
          onClick={() => setFilters((f) => ({ ...f, critical: !f.critical }))}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
            filters.critical
              ? "bg-amber-100 text-amber-900 border border-amber-300"
              : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
          }`}
        >
          <ShieldCheck size={11} /> Somente críticos
        </button>
        <button
          onClick={() => setFilters({ who: "all", status: "all", piece: "all", critical: false })}
          className="text-[10px] font-bold text-slate-500 hover:text-slate-900 underline underline-offset-2 ml-auto"
        >
          Limpar filtros
        </button>
        <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
          {rows.length}/{FACT_ROWS.length}
        </span>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">Fato relevante</th>
                  <th className="text-left px-3 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest w-24">Quem afirma</th>
                  <th className="text-left px-3 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest w-32">Peça</th>
                  <th className="text-left px-3 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">Prova associada</th>
                  <th className="text-left px-3 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest w-20">Local</th>
                  <th className="text-left px-3 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest w-36">Status probatório</th>
                  <th className="text-left px-3 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">Observação técnica</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => {
                  const meta = STATUS_META[r.status] ?? STATUS_META.comprovado;
                  const active = r.id === selectedId;
                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      className={`border-b border-slate-100 cursor-pointer transition-colors ${active ? "bg-slate-900/5" : "hover:bg-slate-50/70"}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-2">
                          {r.critical && <span className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />}
                          <div>
                            <p className="text-[13px] font-bold text-slate-900 leading-tight">{r.fact}</p>
                            <p className="text-[10px] font-mono text-slate-400 mt-0.5">#{String(idx + 1).padStart(2, "0")}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded border ${
                            r.who === "Autor"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : r.who === "Réu"
                              ? "bg-blue-50 text-blue-800 border-blue-200"
                              : "bg-violet-50 text-violet-800 border-violet-200"
                          }`}
                        >
                          {r.who}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[11px] text-slate-800 font-semibold">{r.pieceLabel}</p>
                        <p className="text-[9px] font-mono text-slate-400 uppercase">{r.piece}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[11px] text-slate-700">{r.proof}</p>
                      </td>
                      <td className="px-3 py-3">
                        {r.loc !== "—" ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); setSelectedId(r.id); }}
                            className="text-[11px] font-mono font-bold text-slate-700 hover:text-slate-900 underline underline-offset-2"
                          >
                            {r.loc}
                          </button>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded border"
                          style={{
                            color: HL_BORDER[meta.color],
                            borderColor: HL_BORDER[meta.color] + "50",
                            backgroundColor: HL_BG[meta.color],
                          }}
                        >
                          <StatusIcon icon={meta.icon} size={9} /> {meta.label}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[11px] text-slate-600 leading-snug">{r.obs}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </main>

        <aside className="w-[400px] bg-white border-l border-slate-200 flex flex-col flex-shrink-0 overflow-y-auto custom-scrollbar">
          {selected && (() => {
            const meta = STATUS_META[selected.status] ?? STATUS_META.comprovado;
            return (
              <>
                <div className="px-5 py-4 border-b border-slate-100">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest rounded">
                      Detalhe
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fato selecionado</span>
                  </div>
                  <h3 className="text-lg font-serif font-black text-slate-900 leading-tight">{selected.fact}</h3>
                  <div className="flex items-center gap-2 mt-3">
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded border"
                      style={{
                        color: HL_BORDER[meta.color],
                        borderColor: HL_BORDER[meta.color] + "50",
                        backgroundColor: HL_BG[meta.color],
                      }}
                    >
                      <StatusIcon icon={meta.icon} size={10} /> {meta.label}
                    </span>
                    {selected.critical && (
                      <span className="text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-800">
                        Fato crítico
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-4 flex-1">
                  <SectionBlock label="Explicação técnica">
                    <p className="text-[12px] text-slate-700 leading-relaxed">
                      {selected.id === "f3"
                        ? "O autor sustenta ter ajustado prazo de 15 dias via mensagem eletrônica (fl. 31). Não há, porém, aceite formal da ré ou confirmação escrita em instrumento vinculante. O Parágrafo Primeiro do contrato (fl. 14) estabelece 90 dias, e a perícia (fl. 292) confirmou essa cláusula como único dispositivo formal sobre prazo."
                        : "Análise técnica detalhada do fato considerando peça de origem, elementos probatórios anexados, contraposição pela parte contrária e conclusões periciais quando aplicável."}
                    </p>
                  </SectionBlock>

                  <SectionBlock label="Trecho relevante">
                    <div className="bg-slate-50 border-l-2 border-slate-400 p-3 rounded-r">
                      <p className="text-[11px] text-slate-700 leading-relaxed font-serif italic">
                        {selected.id === "f3"
                          ? '"Restou ajustado entre as partes (…) que o prazo de entrega seria de 15 dias corridos a contar do pagamento."'
                          : '"(…) elemento probatório extraído da peça de origem."'}
                      </p>
                      <p className="text-[9px] font-mono text-slate-400 mt-2">
                        {selected.pieceLabel} · {selected.loc}
                      </p>
                    </div>
                  </SectionBlock>

                  <SectionBlock label="Prova associada">
                    {selected.proof !== "—" ? (
                      <button className="w-full flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-all text-left">
                        <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
                          <FileText size={14} className="text-blue-700" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{selected.proof}</p>
                          <p className="text-[10px] font-mono text-slate-500">{selected.loc}</p>
                        </div>
                        <ArrowRight size={13} className="text-slate-400" />
                      </button>
                    ) : (
                      <div className="p-3 bg-slate-50 border border-dashed border-slate-300 rounded-lg text-[11px] text-slate-500 italic">
                        Nenhum documento sustenta este fato até o momento.
                      </div>
                    )}
                  </SectionBlock>

                  <SectionBlock label="Origem da alegação">
                    <button
                      onClick={() => {
                        const pid = PIECE_ID_MAP[selected.piece];
                        if (pid) {
                          setActivePieceId(pid);
                          navigate(`/case/${id}/reading`);
                        }
                      }}
                      className="w-full flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-all text-left"
                    >
                      <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <FileText size={14} className="text-slate-700" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-slate-900">{selected.pieceLabel}</p>
                        <p className="text-[10px] font-mono text-slate-500">abrir peça · {selected.loc}</p>
                      </div>
                      <ArrowRight size={13} className="text-slate-400" />
                    </button>
                  </SectionBlock>

                  <SectionBlock label="Por que foi classificado assim">
                    <p className="text-[12px] text-slate-700 leading-relaxed">
                      {selected.id === "f3"
                        ? 'Status "apenas alegado": há indício (mensagem eletrônica) mas falta aceite expresso e contraposição formal no contrato escrito — a perícia afastou a força vinculante do indício isolado.'
                        : "Classificação baseada em lastro documental, confirmação ou contraposição entre peças e parecer pericial."}
                    </p>
                  </SectionBlock>

                  <SectionBlock label="Risco de leitura equivocada" danger>
                    <p className="text-[12px] text-rose-900 leading-relaxed">
                      {selected.id === "f3"
                        ? 'Alto — confundir "mensagem eletrônica" com "cláusula contratual" invalidaria o Parágrafo Primeiro. Sentença deve enfrentar expressamente o art. 112 CC.'
                        : "Considerar o status probatório antes de fundamentar decisão exclusivamente neste fato."}
                    </p>
                  </SectionBlock>
                </div>

                <div className="p-4 border-t border-slate-200 bg-slate-50/60 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-300 rounded-lg text-[10px] font-bold text-slate-700 hover:border-slate-400">
                      <ShieldCheck size={11} /> Marcar crítico
                    </button>
                    <button className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-300 rounded-lg text-[10px] font-bold text-slate-700 hover:border-slate-400">
                      <AlertTriangle size={11} /> Solicitar revisão
                    </button>
                  </div>
                  <button
                    onClick={() => navigate(`/case/${id}/matrix`)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-slate-900 text-white rounded-lg text-[11px] font-black uppercase tracking-widest hover:bg-slate-800"
                  >
                    Enviar para a linha jurídica <ArrowRight size={12} />
                  </button>
                </div>
              </>
            );
          })()}
        </aside>
      </div>
    </div>
  );
}
