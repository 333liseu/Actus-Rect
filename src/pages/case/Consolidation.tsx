import { useParams, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShieldCheck,
  ArrowRight,
  FileText,
  FolderOpen,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { useAppStore } from "../../store";
import { TRIAGE_PIECES } from "./Triage";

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

interface Finding {
  kind: string;
  color: string;
  title: string;
  detail: string;
  origins: string[];
  conf: string;
}

interface Gap {
  type: string;
  title: string;
  detail: string;
  severity: string;
}

const findings: Finding[] = [
  { kind: "fact",      color: "emerald", title: "Contratação e pagamento",              detail: "R$ 48.000,00 quitados em 12/03/2022 via TED (Doc. 2).",                 origins: ["PI", "CT", "LAU"], conf: "alta" },
  { kind: "doc",       color: "blue",    title: "Contrato firmado digitalmente",        detail: "Parágrafo Primeiro prevê prazo de 90 dias (fl. 14).",                   origins: ["PI", "CT", "LAU"], conf: "alta" },
  { kind: "fact",      color: "amber",   title: "Divergência sobre o prazo",             detail: "Autor alega 15 dias (fl. 31) · Réu afirma 90 dias · Perícia confirma 90.", origins: ["PI", "CT", "LAU"], conf: "alta" },
  { kind: "request",   color: "violet",  title: "Pedidos da inicial",                    detail: "Rescisão · restituição R$ 48.000 · dano moral ≥ R$ 25.000.",             origins: ["PI"],              conf: "alta" },
  { kind: "thesis",    color: "rose",    title: "Tese central da defesa",                detail: "Ausência de mora — não há prazo de 15 dias vinculante.",                  origins: ["CT", "LAU"],       conf: "alta" },
  { kind: "decision",  color: "slate",   title: "Saneamento e pontos controvertidos",     detail: "Fixados prazo, mora e dano moral como pontos a instruir.",                origins: ["DEC"],             conf: "alta" },
  { kind: "sensitive", color: "amber",   title: "Ponto sensível — dano moral",            detail: "Alegação genérica · sem prova documental ou testemunhal até o momento.", origins: ["PI", "CT"],        conf: "média" },
];

const gaps: Gap[] = [
  { type: "prova-faltante", title: "Dano moral sem lastro probatório",   detail: "Não há documentação médica, testemunhas ou elementos objetivos de abalo psíquico.", severity: "alta" },
  { type: "contradicao",    title: "Divergência documental sobre prazo", detail: "Contrato escrito (90d) vs. troca de mensagens (15d) — contradição não totalmente esclarecida.", severity: "média" },
  { type: "doc-ausente",    title: "Extrato bancário corroborativo",     detail: "Citado na inicial mas não anexado aos autos.",                                    severity: "baixa" },
  { type: "revisao",        title: "Autenticação do WhatsApp de fl. 31", detail: "Print apresentado sem ata notarial ou autenticação formal.",                       severity: "alta" },
  { type: "delim",          title: "Enquadramento no CDC",               detail: "Relação de consumo invocada mas sem análise profunda quanto à habitualidade.",    severity: "média" },
];

function PieceIcon({ icon, size = 15, style }: { icon: string; size?: number; style?: React.CSSProperties }) {
  if (icon === "file-text") return <FileText size={size} style={style} />;
  if (icon === "folder-open") return <FolderOpen size={size} style={style} />;
  if (icon === "file-spreadsheet") return <FileSpreadsheet size={size} style={style} />;
  return <FileText size={size} style={style} />;
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-sm font-bold text-slate-900 ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}

function KPI({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3">
      <div className="w-1 self-stretch rounded-full" style={{ backgroundColor: HL_BORDER[color] }} />
      <div className="flex-1">
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
        <p className="text-lg font-black font-mono text-slate-900 leading-tight mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function MaturityLine({ ok, label }: { ok?: boolean; warn?: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-3 h-3 rounded-full flex items-center justify-center flex-shrink-0 ${ok ? "bg-emerald-500/20" : "bg-amber-500/20"}`}>
        <div className={`w-1.5 h-1.5 rounded-full ${ok ? "bg-emerald-400" : "bg-amber-400"}`} />
      </div>
      <span className="text-slate-300 text-[11px]">{label}</span>
    </div>
  );
}

function ActionItem({
  icon,
  title,
  hint,
  onClick,
  primary,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  onClick?: () => void;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
        primary
          ? "bg-slate-900 border-slate-900 text-white hover:bg-slate-800"
          : "bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50"
      }`}
    >
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${primary ? "bg-white/10" : "bg-slate-100"}`}>
        <span className={primary ? "text-white" : "text-slate-600"}>{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <h4 className={`text-sm font-bold ${primary ? "text-white" : "text-slate-900"}`}>{title}</h4>
        <p className={`text-[11px] ${primary ? "text-slate-300" : "text-slate-500"}`}>{hint}</p>
      </div>
      <ArrowRight size={14} className={primary ? "text-slate-300" : "text-slate-400"} />
    </button>
  );
}

const KIND_LABEL: Record<string, string> = {
  fact: "fato",
  doc: "documento",
  request: "pedido",
  thesis: "tese",
  decision: "decisão",
  sensitive: "ponto sensível",
};

const TYPE_LABEL: Record<string, string> = {
  "prova-faltante": "prova faltante",
  contradicao: "contradição",
  "doc-ausente": "documento ausente",
  revisao: "revisão humana",
  delim: "delimitação",
};

export default function ConsolidationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeCase, setActivePieceId } = useAppStore();
  const pieces = TRIAGE_PIECES;

  const readCount = pieces.filter((p) => p.readStatus === "Lida" || p.readStatus === "Parcial").length;
  const findingsTotal = 42;
  const maturity = 72;

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-y-auto custom-scrollbar">
      <div className="px-8 py-6 bg-gradient-to-b from-white to-slate-50/40 border-b border-slate-200 flex-shrink-0">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/case/${id}/reading`)}
              className="p-2 -ml-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <div className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center shadow-md">
              <LayoutDashboard size={22} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-black uppercase tracking-widest rounded">
                  Consolidação
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Visão única do processo</span>
              </div>
              <h2 className="text-2xl font-serif font-black text-slate-900 tracking-tight mt-1">Consolidação do Caso</h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/case/${id}/factsmap`)}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-lg hover:border-slate-400 transition-all shadow-sm"
            >
              <ShieldCheck size={14} /> Mapa de Fatos e Provas
            </button>
            <button
              onClick={() => navigate(`/case/${id}`)}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-black text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-all shadow-md uppercase tracking-wider"
            >
              Prosseguir para a análise <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-1 h-5 bg-slate-900 rounded-full" />
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Resumo executivo</p>
            </div>
            <div className="grid grid-cols-4 gap-4 mb-4 pb-4 border-b border-slate-100">
              <Field label="Processo" value={activeCase?.processNumber ?? "5024781-37.2024.8.09.0051"} mono />
              <Field label="Classe" value="Ação Declaratória c/c Repetição" />
              <Field label="Autor" value={activeCase?.plaintiff?.split(" ").slice(0, 2).join(" ") ?? "M. Oliveira"} />
              <Field label="Réu" value="Alfa Seguros S.A." />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Objeto da ação</p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Rescisão contratual por inadimplemento, restituição de R$ 48.000,00 pagos a título de consultoria em seguros patrimoniais e indenização por dano moral.
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Núcleo do litígio</p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Divergência sobre o prazo contratual de execução — 15 dias (autor) vs. 90 dias (réu/perícia), com impacto direto na configuração de mora e no dano moral alegado.
                </p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-6">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Estágio processual</p>
                <p className="text-sm text-slate-700">Feito saneado · audiência de instrução designada · alegações finais apresentadas.</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Principal tensão jurídica</p>
                <p className="text-sm text-slate-700">
                  Interpretação do contrato conforme letra (art. 114 CC) × conduta posterior (art. 113 CC) — terreno em que se decide a mora.
                </p>
              </div>
            </div>
          </div>

          <div className="col-span-4 bg-slate-950 border border-slate-800 rounded-2xl p-5 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/10 blur-3xl rounded-full -mr-20 -mt-20" />
            <div className="relative">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-1 h-5 bg-emerald-400 rounded-full" />
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Maturidade do caso</p>
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-5xl font-black font-mono tracking-tighter">{maturity}</span>
                <span className="text-sm text-slate-400">/100</span>
                <span className="ml-auto text-[10px] font-black uppercase tracking-widest bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-1 rounded">
                  Parcialmente maduro
                </span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden mb-4">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-amber-400" style={{ width: `${maturity}%` }} />
              </div>
              <div className="space-y-2 text-[11px]">
                <MaturityLine ok label="Provas centrais do contrato juntadas" />
                <MaturityLine ok label="Contraditório integral e saneamento concluído" />
                <MaturityLine ok label="Perícia realizada e conclusiva quanto ao prazo" />
                <MaturityLine warn label="Dano moral pendente de instrução oral" />
                <MaturityLine warn label="Autenticação formal de mensagens eletrônicas" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-3 mt-4">
          <KPI label="Peças lidas" value={`${readCount}/${pieces.length}`} color="emerald" />
          <KPI label="Achados consolidados" value={findingsTotal} color="blue" />
          <KPI label="Lacunas identificadas" value={gaps.length} color="amber" />
          <KPI label="Contradições relevantes" value="2" color="rose" />
          <KPI label="Próxima ação sugerida" value="Análise" color="violet" />
        </div>
      </div>

      <div className="p-8 grid grid-cols-12 gap-6">
        <section className="col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-1 h-5 bg-slate-900 rounded-full" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Peças consolidadas</h3>
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
              {pieces.length} peças
            </span>
          </div>
          <div className="space-y-2">
            {pieces.map((p, i) => {
              const read = p.readStatus === "Lida";
              const partial = p.readStatus === "Parcial";
              const badge = read ? "emerald" : partial ? "amber" : "slate";
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-3 bg-slate-50/60 border border-slate-200 rounded-xl hover:bg-white hover:border-slate-300 transition-all"
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 border"
                    style={{ backgroundColor: HL_BG[p.color], borderColor: HL_BORDER[p.color] + "40" }}
                  >
                    <PieceIcon icon={p.icon} size={15} style={{ color: HL_BORDER[p.color] }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-slate-400">#{String(i + 1).padStart(2, "0")}</span>
                      <h4 className="text-sm font-bold text-slate-800 truncate">{p.tipo}</h4>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-mono text-slate-500">fls. {p.pages}</span>
                      <span className="w-1 h-1 rounded-full bg-slate-300" />
                      <span className="text-[10px] text-slate-500">{p.parte}</span>
                      {p.relevant && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <span className="text-[10px] text-amber-700 font-bold flex items-center gap-0.5">
                            <ShieldCheck size={10} />
                            relevante
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border"
                      style={{
                        color: HL_BORDER[badge],
                        borderColor: HL_BORDER[badge] + "40",
                        backgroundColor: HL_BG[badge],
                      }}
                    >
                      {p.readStatus}
                    </span>
                    <button
                      onClick={() => {
                        setActivePieceId(p.id);
                        navigate(`/case/${id}/reading`);
                      }}
                      className="text-[10px] font-bold text-slate-500 hover:text-slate-900 underline underline-offset-2"
                    >
                      abrir peça
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-1 h-5 bg-emerald-500 rounded-full" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Achados consolidados</h3>
            </div>
            <div className="flex items-center gap-1">
              {["fato", "doc", "pedido", "tese", "decisão", "sensível"].map((c, i) => (
                <span key={i} className="text-[9px] font-bold text-slate-500 uppercase px-1.5 py-0.5 border border-slate-200 rounded bg-slate-50">
                  {c}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            {findings.map((f, i) => (
              <div key={i} className="flex items-start gap-3 p-3 border border-slate-200 rounded-xl hover:border-slate-300 transition-all">
                <div className="w-1 self-stretch rounded-full flex-shrink-0" style={{ backgroundColor: HL_BORDER[f.color] }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border"
                      style={{
                        color: HL_BORDER[f.color],
                        borderColor: HL_BORDER[f.color] + "40",
                        backgroundColor: HL_BG[f.color],
                      }}
                    >
                      {KIND_LABEL[f.kind] ?? f.kind}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 truncate">{f.title}</h4>
                  </div>
                  <p className="text-[12px] text-slate-600 leading-snug mb-2">{f.detail}</p>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="font-bold text-slate-400 uppercase tracking-widest">Origens:</span>
                    {f.origins.map((o) => (
                      <span key={o} className="font-mono font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                        {o}
                      </span>
                    ))}
                    <span className="ml-auto text-slate-500">
                      confiança <span className="font-bold text-slate-800">{f.conf}</span>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-1 h-5 bg-amber-500 rounded-full" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Lacunas e pendências</h3>
            </div>
            <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
              {gaps.length} pendências
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {gaps.map((g, i) => {
              const sev = g.severity === "alta" ? "rose" : g.severity === "média" ? "amber" : "slate";
              return (
                <div
                  key={i}
                  className="p-3 border-2 border-dashed rounded-xl bg-slate-50/40"
                  style={{ borderColor: HL_BORDER[sev] + "50" }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border"
                      style={{ color: HL_BORDER[sev], borderColor: HL_BORDER[sev] + "50", backgroundColor: HL_BG[sev] }}
                    >
                      {TYPE_LABEL[g.type] ?? g.type}
                    </span>
                    <span className="text-[9px] font-bold uppercase text-slate-500">{g.severity}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mb-1">{g.title}</h4>
                  <p className="text-[11px] text-slate-600 leading-snug">{g.detail}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-1 h-5 bg-violet-500 rounded-full" />
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Próximas ações</h3>
          </div>
          <div className="space-y-2">
            <ActionItem
              icon={<FileText size={14} />}
              title="Revisar peça específica"
              hint="Voltar à leitura guiada para um ponto de atenção"
              onClick={() => navigate(`/case/${id}/reading`)}
            />
            <ActionItem
              icon={<ShieldCheck size={14} />}
              title="Abrir Mapa de Fatos e Provas"
              hint="Cada fato ao lado da prova que o sustenta"
              onClick={() => navigate(`/case/${id}/factsmap`)}
              primary
            />
            <ActionItem
              icon={<CheckCircle size={14} />}
              title="Prosseguir para a análise"
              hint="Inicia a Fase 1 — Análise do processo"
              onClick={() => navigate(`/case/${id}`)}
            />
            <ActionItem
              icon={<AlertTriangle size={14} />}
              title="Marcar caso como apto com cautela"
              hint="Exige confirmação do gabinete"
            />
            <ActionItem
              icon={<AlertTriangle size={14} />}
              title="Solicitar aprofundamento"
              hint="Pendências críticas impedem avanço"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
