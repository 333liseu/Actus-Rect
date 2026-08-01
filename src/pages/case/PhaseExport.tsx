import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Download,
  FileText,
  PlayCircle,
  Printer,
  RefreshCcw,
} from "lucide-react";
import type { ReactNode } from "react";
import { PhaseHeader } from "../../components/PhaseHeader";
import { FallbackBanner } from "../../components/FallbackBanner";
import { EmptyState } from "../../components/EmptyState";
import { Spinner } from "../../components/Spinner";
import { usePhaseData } from "../../lib/usePhaseData";
import { PHASES } from "../../lib/domain/phases";
import { api } from "../../api/client";

export default function PhaseExportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meta = PHASES[4];
  const { data, run, regenerate, approve, running, regenerating, approving } = usePhaseData(id, 5);

  const actions = (
    <>
      <button type="button" onClick={run} disabled={running} className="ar-btn-secondary">
        {running ? <Spinner /> : <PlayCircle size={14} />}
        {data ? "Preparar novamente" : "Preparar exportação"}
      </button>
      {data && (
        <button type="button" onClick={regenerate} disabled={regenerating} className="ar-btn-secondary">
          {regenerating ? <Spinner /> : <RefreshCcw size={14} />} Gerar outra versão
        </button>
      )}
      {data && (
        <button
          type="button"
          onClick={async () => {
            await approve();
            navigate(`/case/${id}/report`);
          }}
          disabled={approving}
          className="ar-btn-primary"
        >
          {approving ? <Spinner /> : <CheckCircle2 size={14} />} Concluir e ver o relatório <ArrowRight size={14} />
        </button>
      )}
    </>
  );

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <PhaseHeader meta={meta} icon={<Printer size={20} />} actions={actions} />

      {!data ? (
        <EmptyState
          icon={<Printer />}
          title="A exportação ainda não foi preparada"
          description="Nesta fase o sistema monta título, ementa, palavras-chave e a lista de conferência final, e disponibiliza os arquivos para download."
          action={
            <button type="button" onClick={run} disabled={running} className="ar-btn-primary">
              {running ? <Spinner /> : <PlayCircle size={14} />} Preparar exportação
            </button>
          }
        />
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {data.usedFallback && <FallbackBanner error={data.error} />}

          <div className="ar-surface p-8">
            <p className="ar-kicker">Título institucional</p>
            <h3 className="text-2xl md:text-3xl font-serif font-black text-slate-900 mt-2 leading-tight">
              {data.tech?.titulo ?? "—"}
            </h3>
            <p className="ar-kicker mt-6">Ementa</p>
            <p className="text-slate-700 font-serif leading-relaxed mt-2 whitespace-pre-wrap">{data.tech?.ementa}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {(data.tech?.palavrasChave ?? []).map((k: string, i: number) => (
                <span key={i} className="ar-badge bg-[#f7f4ee] text-[#7f5f2a] border-[#a78244]/30">
                  {k}
                </span>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <ExportCard
              icon={<FileText size={24} />}
              title="Minuta final"
              desc="Documento editável para abrir no Word e ajustar antes da assinatura."
              href={id ? api.sentenceDocxUrl(id) : "#"}
              btnLabel="Baixar DOCX"
            />
            <ExportCard
              icon={<BookMarked size={24} />}
              title="Relatório da análise"
              desc="Mapa de controvérsia, lastro probatório e pareceres de cada fase."
              href={id ? api.reportDownloadUrl(id) : "#"}
              btnLabel="Baixar relatório"
            />
            <ExportCard
              icon={<Printer size={24} />}
              title="Minuta em texto simples"
              desc="A íntegra da minuta sem formatação, para colar em outro sistema."
              href={id ? api.sentenceTxtUrl(id) : "#"}
              btnLabel="Baixar TXT"
            />
          </div>

          <div className="ar-surface p-6">
            <h3 className="font-bold text-slate-900 mb-3">Conferência final</h3>
            <ul className="space-y-2">
              {(data.tech?.checklistPublicacao ?? []).map(
                (item: { item: string; atendido: boolean }, i: number) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 border border-slate-100 rounded-lg px-3 py-2"
                  >
                    <CheckCircle2
                      size={16}
                      className={item.atendido ? "text-emerald-600" : "text-slate-300"}
                    />
                    <span className={`text-sm ${item.atendido ? "text-slate-800" : "text-slate-500"}`}>
                      {item.item}
                    </span>
                    <span
                      className={`ar-badge ml-auto ${
                        item.atendido
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {item.atendido ? "Atendido" : "Pendente"}
                    </span>
                  </li>
                ),
              )}
            </ul>
          </div>

          <div className="ar-surface p-6 border-l-4 border-violet-400">
            <p className="ar-kicker">Parecer final</p>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed whitespace-pre-wrap">
              {data.tech?.parecerFinal}
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-bold text-emerald-900 mb-2">Processo concluído</h3>
            <p className="text-emerald-700 max-w-md text-sm leading-relaxed">
              As cinco fases foram percorridas: análise do processo, linha jurídica, minuta, revisão e exportação. Os
              documentos acima estão disponíveis para download e continuam sujeitos à conferência do gabinete.
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ExportCard({
  icon,
  title,
  desc,
  href,
  btnLabel,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
  href: string;
  btnLabel: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col h-full hover:shadow-md transition-shadow">
      <div className="w-12 h-12 bg-slate-50 text-slate-700 rounded-xl flex items-center justify-center mb-6">
        {icon}
      </div>
      <h4 className="font-bold text-slate-900 mb-2 text-lg">{title}</h4>
      <p className="text-sm text-slate-500 mb-8 flex-1">{desc}</p>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="w-full flex justify-center items-center gap-2 bg-slate-900 text-white font-bold py-3 rounded-lg hover:bg-slate-800 transition-colors text-sm"
      >
        <Download size={14} /> {btnLabel}
      </a>
    </div>
  );
}
