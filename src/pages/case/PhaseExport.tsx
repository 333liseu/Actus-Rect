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
        {data ? "Reprocessar" : "Consolidar publicação"}
      </button>
      {data && (
        <button type="button" onClick={regenerate} disabled={regenerating} className="ar-btn-secondary">
          {regenerating ? <Spinner /> : <RefreshCcw size={14} />} Regenerar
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
          {approving ? <Spinner /> : <CheckCircle2 size={14} />} Selar publicação <ArrowRight size={14} />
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
          title="Publicação ainda não consolidada"
          description="A Fase 5 produz ementa, título, palavras-chave e o checklist de publicação para selar o rito."
          action={
            <button type="button" onClick={run} disabled={running} className="ar-btn-primary">
              {running ? <Spinner /> : <PlayCircle size={14} />} Consolidar publicação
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

          <div className="grid md:grid-cols-3 gap-4">
            <a
              href={id ? api.reportDownloadUrl(id) : "#"}
              target="_blank"
              rel="noreferrer"
              className="ar-surface p-5 hover:shadow-md transition-shadow flex items-center gap-3"
            >
              <BookMarked size={20} className="text-slate-700" />
              <div className="flex-1">
                <p className="font-bold text-slate-900 text-sm">Relatório institucional</p>
                <p className="text-xs text-slate-500">HTML diagramado para impressão</p>
              </div>
              <Download size={14} className="text-slate-400" />
            </a>
            <a
              href={id ? api.sentenceTxtUrl(id) : "#"}
              target="_blank"
              rel="noreferrer"
              className="ar-surface p-5 hover:shadow-md transition-shadow flex items-center gap-3"
            >
              <FileText size={20} className="text-slate-700" />
              <div className="flex-1">
                <p className="font-bold text-slate-900 text-sm">Minuta (TXT)</p>
                <p className="text-xs text-slate-500">Texto puro da sentença</p>
              </div>
              <Download size={14} className="text-slate-400" />
            </a>
            <a
              href={id ? api.sentenceDocxUrl(id) : "#"}
              target="_blank"
              rel="noreferrer"
              className="ar-surface p-5 hover:shadow-md transition-shadow flex items-center gap-3"
            >
              <FileText size={20} className="text-slate-700" />
              <div className="flex-1">
                <p className="font-bold text-slate-900 text-sm">Minuta (DOCX)</p>
                <p className="text-xs text-slate-500">Compatível com editores Office</p>
              </div>
              <Download size={14} className="text-slate-400" />
            </a>
          </div>

          <div className="ar-surface p-6">
            <h3 className="font-bold text-slate-900 mb-3">Checklist de publicação</h3>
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
        </motion.div>
      )}
    </div>
  );
}
