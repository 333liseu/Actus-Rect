import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Search,
  ShieldCheck,
  LayoutDashboard,
  Play,
  CheckCircle,
} from "lucide-react";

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
const COLOR_BADGE: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  slate: "bg-slate-50 text-slate-600 border-slate-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
};

export interface Piece {
  id: string;
  tipo: string;
  kind: string;
  parte: string;
  pages: string;
  pageStart: number;
  pageEnd: number;
  totalPages: number;
  confianca: number;
  status: string;
  icon: string;
  color: string;
  date: string;
  relevant: boolean;
  readStatus: string;
}

export const TRIAGE_PIECES: Piece[] = [
  { id: "pi",  tipo: "Petição Inicial",           kind: "inicial",     parte: "Autor",  pages: "1–28",    pageStart: 1,   pageEnd: 28,  totalPages: 28, confianca: 98, status: "Classificada", icon: "file-text",        color: "emerald", date: "12/03/2024", relevant: true,  readStatus: "Lida" },
  { id: "di",  tipo: "Documentos da Inicial",     kind: "documentos",  parte: "Autor",  pages: "29–94",   pageStart: 29,  pageEnd: 94,  totalPages: 66, confianca: 95, status: "Classificada", icon: "folder-open",      color: "emerald", date: "12/03/2024", relevant: false, readStatus: "Parcial" },
  { id: "ct",  tipo: "Contestação",               kind: "contestacao", parte: "Réu",    pages: "95–134",  pageStart: 95,  pageEnd: 134, totalPages: 40, confianca: 97, status: "Classificada", icon: "file-text",        color: "blue",    date: "08/05/2024", relevant: true,  readStatus: "Lida" },
  { id: "dc",  tipo: "Documentos da Contestação", kind: "documentos",  parte: "Réu",    pages: "135–210", pageStart: 135, pageEnd: 210, totalPages: 76, confianca: 92, status: "Classificada", icon: "folder-open",      color: "blue",    date: "08/05/2024", relevant: false, readStatus: "Pendente" },
  { id: "rp",  tipo: "Réplica",                   kind: "replica",     parte: "Autor",  pages: "211–225", pageStart: 211, pageEnd: 225, totalPages: 15, confianca: 96, status: "Classificada", icon: "file-text",        color: "emerald", date: "01/06/2024", relevant: false, readStatus: "Lida" },
  { id: "dec", tipo: "Decisão Saneadora",         kind: "decisao",     parte: "Juízo",  pages: "226–233", pageStart: 226, pageEnd: 233, totalPages: 8,  confianca: 99, status: "Classificada", icon: "file-spreadsheet", color: "slate",   date: "14/07/2024", relevant: true,  readStatus: "Lida" },
  { id: "aud", tipo: "Ata de Audiência",          kind: "certidao",    parte: "Juízo",  pages: "234–241", pageStart: 234, pageEnd: 241, totalPages: 8,  confianca: 88, status: "Revisão",      icon: "file-text",        color: "slate",   date: "22/08/2024", relevant: false, readStatus: "Pendente" },
  { id: "lau", tipo: "Laudo Pericial",            kind: "laudo",       parte: "Perito", pages: "242–298", pageStart: 242, pageEnd: 298, totalPages: 57, confianca: 94, status: "Classificada", icon: "file-spreadsheet", color: "violet",  date: "30/09/2024", relevant: true,  readStatus: "Parcial" },
  { id: "alg", tipo: "Alegações Finais (Autor)",  kind: "alegacoes",   parte: "Autor",  pages: "299–312", pageStart: 299, pageEnd: 312, totalPages: 14, confianca: 93, status: "Classificada", icon: "file-text",        color: "emerald", date: "15/11/2024", relevant: false, readStatus: "Pendente" },
  { id: "alr", tipo: "Alegações Finais (Réu)",    kind: "alegacoes",   parte: "Réu",    pages: "313–327", pageStart: 313, pageEnd: 327, totalPages: 15, confianca: 93, status: "Classificada", icon: "file-text",        color: "blue",    date: "18/11/2024", relevant: false, readStatus: "Pendente" },
];

const PI_BODY = [
  "Excelentíssimo Senhor Doutor Juiz de Direito da 18ª Vara Cível e Ambiental da Comarca de Goiânia — Estado de Goiás.",
  "M. OLIVEIRA, brasileiro, casado, engenheiro civil, portador do RG nº 5.482.117 SSP/GO, vem, por intermédio de seu procurador que esta subscreve, propor a presente AÇÃO DECLARATÓRIA C/C REPETIÇÃO DE INDÉBITO E INDENIZAÇÃO POR DANOS MORAIS em face de ALFA SEGUROS S.A.",
  "DOS FATOS. Em 12 de março de 2022, o Autor firmou com a Ré contrato de prestação de serviços técnicos de consultoria em seguros patrimoniais, mediante proposta digital aceita eletronicamente, no valor total de R$ 48.000,00, quitados em parcela única.",
  "Restou ajustado entre as partes, conforme correspondência eletrônica em 14/03/2022, que o prazo de entrega seria de 15 (quinze) dias corridos a contar do pagamento (fl. 31).",
  "Transcorrido o prazo sem comunicação, o Autor notificou extrajudicialmente a Ré em 18/08/2022 (fl. 47), sem obter resposta ou providência.",
  "A conduta omissiva causou abalo psíquico relevante, frustração das expectativas legitimamente formadas e comprometimento financeiro, caracterizando dano moral indenizável.",
  "DO DIREITO. Aplicam-se as disposições do Código Civil (arts. 389 e 475) e do Código de Defesa do Consumidor.",
  "DOS PEDIDOS. Requer-se: rescisão do contrato por culpa exclusiva da Ré; restituição integral de R$ 48.000,00 corrigidos; indenização por dano moral ≥ R$ 25.000,00; custas e honorários sucumbenciais.",
];

function PieceIcon({ icon, size = 14, color, white }: { icon: string; size?: number; color?: string; white?: boolean }) {
  const cls = white ? "text-white" : color ? `text-${color}-700` : "text-slate-700";
  const s = size;
  if (icon === "file-text") return <FileText size={s} className={cls} />;
  if (icon === "folder-open") return <FolderOpen size={s} className={cls} />;
  if (icon === "file-spreadsheet") return <FileSpreadsheet size={s} className={cls} />;
  return <FileText size={s} className={cls} />;
}

function PdfPageMock({
  title,
  subtitle,
  pageNumber,
  totalPages,
  body,
}: {
  title?: string;
  subtitle?: string;
  pageNumber: number;
  totalPages: number;
  body?: string[];
}) {
  return (
    <div
      className="bg-white shadow-xl shadow-slate-300/40 border border-slate-200 mx-auto"
      style={{ width: 640, minHeight: 820 }}
    >
      <div className="px-16 py-14 font-serif text-slate-800 relative">
        <div className="text-center mb-8 pb-4 border-b border-slate-200">
          <p className="text-[10px] uppercase tracking-[0.25em] text-slate-400 font-sans font-bold">
            Poder Judiciário · Tribunal de Justiça de Goiás
          </p>
          <p className="text-[10px] uppercase tracking-[0.25em] text-slate-400 font-sans mt-1">18ª Vara Cível e Ambiental</p>
        </div>
        {title && <h1 className="text-center font-bold text-[15px] uppercase tracking-wider mb-6">{title}</h1>}
        {subtitle && <p className="text-center text-[11px] italic text-slate-500 mb-8">{subtitle}</p>}
        {body ? (
          <div className="space-y-4 text-[13px] leading-[1.9] text-justify">
            {body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="h-2 bg-slate-100 rounded" style={{ width: `${70 + (i * 17) % 30}%` }} />
            ))}
          </div>
        )}
        <div className="absolute bottom-4 left-0 right-0 flex justify-between px-16 text-[9px] font-sans text-slate-400 tracking-widest uppercase">
          <span>Autos nº 5024781-37.2024.8.09.0051</span>
          <span>
            fl. {pageNumber} / {totalPages}
          </span>
        </div>
      </div>
    </div>
  );
}

function MetaBox({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3">
      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
      <p className={`text-xs font-bold text-slate-900 mt-1 ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}

export default function TriagePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState("pi");
  const [pieces, setPieces] = useState<Piece[]>(TRIAGE_PIECES);
  const selected = pieces.find((p) => p.id === selectedId) ?? pieces[0];
  const [currentPage, setCurrentPage] = useState(selected.pageStart);
  const [zoom, setZoom] = useState(100);

  const toggleRelevant = (pieceId: string) => {
    setPieces((ps) => ps.map((p) => (p.id === pieceId ? { ...p, relevant: !p.relevant } : p)));
  };

  const handleSelectPiece = (pieceId: string) => {
    setSelectedId(pieceId);
    const p = pieces.find((x) => x.id === pieceId);
    if (p) setCurrentPage(p.pageStart);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="px-8 py-5 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center shadow-md">
            <FolderOpen size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-black text-slate-800 tracking-tight">Triagem Estrutural dos Autos</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
              Segmentação documental · {pieces.length} peças identificadas · 327 páginas analisadas
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:border-slate-400 hover:bg-slate-50 transition-all shadow-sm">
            <FileSpreadsheet size={14} /> Exportar Índice
          </button>
          <button
            onClick={() => navigate(`/case/${id}/reading`)}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-black text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-all shadow-md uppercase tracking-wider"
          >
            <CheckCircle size={14} /> Confirmar Segmentação
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-[340px] bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Índice dos Autos</p>
              <span className="text-[9px] font-mono font-bold text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                327 fls.
              </span>
            </div>
            <div className="relative">
              <input
                placeholder="Buscar peça ou parte…"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-2 text-xs outline-none focus:border-slate-400 focus:bg-white transition-all"
              />
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-3 custom-scrollbar">
            {pieces.map((p, idx) => {
              const active = p.id === selectedId;
              return (
                <div key={p.id} className="px-3">
                  <button
                    onClick={() => handleSelectPiece(p.id)}
                    className={`w-full text-left group rounded-lg p-3 transition-all border ${
                      active ? "bg-slate-900 border-slate-900 shadow-md" : "border-transparent hover:bg-slate-50 hover:border-slate-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${
                          active ? "bg-white/10 border-white/20" : COLOR_BADGE[p.color]
                        }`}
                      >
                        {active
                          ? <PieceIcon icon={p.icon} size={14} white />
                          : <PieceIcon icon={p.icon} size={14} color={p.color} />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-bold uppercase tracking-wider ${active ? "text-white/60" : "text-slate-400"}`}>
                            #{String(idx + 1).padStart(2, "0")}
                          </span>
                          {p.relevant && <ShieldCheck size={11} className={active ? "text-amber-300" : "text-amber-500"} />}
                        </div>
                        <h4 className={`text-sm font-bold mt-0.5 leading-tight ${active ? "text-white" : "text-slate-800"}`}>{p.tipo}</h4>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className={`text-[10px] font-mono ${active ? "text-slate-300" : "text-slate-500"}`}>fls. {p.pages}</span>
                          <span className={`w-1 h-1 rounded-full ${active ? "bg-white/40" : "bg-slate-300"}`} />
                          <span className={`text-[10px] ${active ? "text-slate-300" : "text-slate-500"}`}>{p.parte}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-2">
                          <div className={`flex-1 h-1 rounded-full overflow-hidden ${active ? "bg-white/10" : "bg-slate-100"}`}>
                            <div
                              className={`h-full ${p.confianca > 95 ? "bg-emerald-500" : p.confianca > 90 ? "bg-emerald-400" : "bg-amber-500"}`}
                              style={{ width: `${p.confianca}%` }}
                            />
                          </div>
                          <span className={`text-[9px] font-mono font-bold ${active ? "text-slate-300" : "text-slate-500"}`}>
                            {p.confianca}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
              <span className="text-slate-500">Confiança média</span>
              <span className="text-emerald-700 font-mono">94,5%</span>
            </div>
          </div>
        </aside>

        <main className="flex-1 flex flex-col min-w-0 bg-slate-200/60">
          <div className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-slate-200 flex-shrink-0">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                <button
                  className="px-2 py-1 rounded hover:bg-white text-slate-500 hover:text-slate-800"
                  onClick={() => setCurrentPage((p) => Math.max(selected.pageStart, p - 1))}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <span className="text-[11px] font-mono font-bold text-slate-700 px-2 min-w-[70px] text-center">
                  fl. {currentPage} / {selected.pageEnd}
                </span>
                <button
                  className="px-2 py-1 rounded hover:bg-white text-slate-500 hover:text-slate-800"
                  onClick={() => setCurrentPage((p) => Math.min(selected.pageEnd, p + 1))}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                <button
                  className="px-2 py-1 text-slate-600 hover:text-slate-900 text-xs font-bold"
                  onClick={() => setZoom((z) => Math.max(50, z - 10))}
                >
                  −
                </button>
                <span className="text-[10px] font-mono font-bold text-slate-600 px-2 min-w-[42px] text-center">{zoom}%</span>
                <button
                  className="px-2 py-1 text-slate-600 hover:text-slate-900 text-xs font-bold"
                  onClick={() => setZoom((z) => Math.min(150, z + 10))}
                >
                  +
                </button>
              </div>
              <div className="h-5 w-px bg-slate-200" />
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <FileText size={12} />
                <span className="font-bold text-slate-700">{selected.tipo}</span>
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-8 px-6 flex gap-5 custom-scrollbar">
            <div className="w-20 flex-shrink-0 space-y-3 overflow-y-auto">
              {Array.from({ length: 5 }).map((_, i) => {
                const pg = selected.pageStart + i;
                if (pg > selected.pageEnd) return null;
                const isActive = pg === currentPage;
                return (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(pg)}
                    className={`block w-full aspect-[3/4] rounded border-2 transition-all overflow-hidden ${
                      isActive ? "border-slate-900 shadow-md" : "border-transparent hover:border-slate-300"
                    }`}
                  >
                    <div className="w-full h-full bg-white p-1.5 relative">
                      <div className="space-y-0.5">
                        {Array.from({ length: 10 }).map((_, j) => (
                          <div key={j} className="h-0.5 bg-slate-200 rounded" style={{ width: `${55 + (j * 13) % 40}%` }} />
                        ))}
                      </div>
                      <span className="absolute bottom-1 left-1 text-[7px] font-mono font-bold text-slate-400">{pg}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div
              className="flex-1 flex justify-center"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
            >
              <PdfPageMock
                title={selected.id === "pi" ? "Petição Inicial" : selected.tipo}
                subtitle={`${selected.parte} — ${selected.date}`}
                pageNumber={currentPage}
                totalPages={327}
                body={selected.id === "pi" ? PI_BODY : undefined}
              />
            </div>
          </div>
        </main>

        <aside className="w-[360px] bg-white border-l border-slate-200 flex flex-col flex-shrink-0">
          <div className="px-5 py-4 border-b border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Metadados da Peça</p>
            <h3 className="text-lg font-serif font-black text-slate-900 mt-1 leading-tight">{selected.tipo}</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
            <div className="grid grid-cols-2 gap-3">
              <MetaBox label="Páginas" value={selected.pages} mono />
              <MetaBox label="Parte associada" value={selected.parte} />
              <MetaBox label="Data da peça" value={selected.date} mono />
              <MetaBox label="Status" value={selected.status} />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Confiança da classificação</p>
                <span className="text-xs font-mono font-black text-slate-900">{selected.confianca}%</span>
              </div>
              <div className="h-2 bg-white rounded-full overflow-hidden border border-slate-200">
                <div
                  className={`h-full ${selected.confianca > 95 ? "bg-emerald-500" : selected.confianca > 90 ? "bg-emerald-400" : "bg-amber-500"}`}
                  style={{ width: `${selected.confianca}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                Classificação feita por análise estrutural. Revisável manualmente.
              </p>
            </div>
            <button
              onClick={() => toggleRelevant(selected.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${
                selected.relevant ? "bg-amber-50 border-amber-200 text-amber-900" : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={16} className={selected.relevant ? "text-amber-600" : "text-slate-400"} />
                <span className="text-xs font-bold">
                  {selected.relevant ? "Marcada como peça relevante" : "Marcar como peça relevante"}
                </span>
              </div>
              <div className={`w-8 h-4 rounded-full relative transition-all ${selected.relevant ? "bg-amber-500" : "bg-slate-300"}`}>
                <div
                  className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-sm transition-all ${
                    selected.relevant ? "right-0.5" : "left-0.5"
                  }`}
                />
              </div>
            </button>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Correções manuais</p>
              <div className="space-y-2">
                <button className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-400 transition-all">
                  <LayoutDashboard size={13} className="text-slate-500" /> Reclassificar tipo
                </button>
                <button className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-400 transition-all">
                  <FileText size={13} className="text-slate-500" /> Editar intervalo
                </button>
              </div>
            </div>
          </div>
          <div className="p-5 border-t border-slate-100 bg-slate-50/60">
            <button
              onClick={() => navigate(`/case/${id}/reading`)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-slate-900 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
            >
              <Play size={14} /> Iniciar leitura guiada desta peça
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
