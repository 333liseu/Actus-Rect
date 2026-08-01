import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  PlayCircle,
  Printer,
  RefreshCcw,
  ScrollText,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { PhaseHeader } from "../../components/PhaseHeader";
import { FallbackBanner } from "../../components/FallbackBanner";
import { EmptyState } from "../../components/EmptyState";
import { Spinner } from "../../components/Spinner";
import { usePhaseData } from "../../lib/usePhaseData";
import { PHASES } from "../../lib/domain/phases";
import { useAppStore } from "../../store";
import { api } from "../../api/client";

export default function PhaseDraftPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meta = PHASES[2];
  const { pushToast } = useAppStore();
  const { data, run, regenerate, approve, running, regenerating, approving } = usePhaseData(id, 3);
  const [draft, setDraft] = useState<string>("");
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    if (data?.rawText) setDraft(data.rawText);
  }, [data?.rawText]);

  const actions = (
    <>
      <button type="button" onClick={run} disabled={running} className="ar-btn-secondary">
        {running ? <Spinner /> : <PlayCircle size={14} />}
        {data ? "Redigir novamente" : "Redigir minuta"}
      </button>
      {data && (
        <>
          <button type="button" onClick={regenerate} disabled={regenerating} className="ar-btn-secondary">
            {regenerating ? <Spinner /> : <RefreshCcw size={14} />} Gerar outra versão
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(draft || "");
              pushToast({ tone: "success", title: "Minuta copiada", message: "O texto está na área de transferência." });
            }}
            className="ar-btn-secondary"
          >
            <Copy size={14} /> Copiar
          </button>
          <button
            type="button"
            onClick={() => id && window.open(api.sentenceDocxUrl(id), "_blank")}
            className="ar-btn-secondary"
          >
            <Download size={14} /> DOCX
          </button>
          <button
            type="button"
            onClick={async () => {
              await approve();
              navigate(`/case/${id}/shield`);
            }}
            disabled={approving}
            className="ar-btn-primary"
          >
            {approving ? <Spinner /> : <CheckCircle2 size={14} />} Aprovar e revisar <ArrowRight size={14} />
          </button>
        </>
      )}
    </>
  );

  return (
    <div className={`flex flex-col h-full ${focus ? "bg-[#f7f4ee]" : "bg-slate-100"}`}>
      <div className="p-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-10 shadow-sm ar-no-print">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
            <ScrollText size={18} />
          </div>
          <div>
            <p className="ar-kicker">{meta.subtitle}</p>
            <h2 className="text-xl font-serif font-black text-slate-900 tracking-tight">{meta.label}</h2>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={() => setFocus((f) => !f)} className="ar-btn-ghost" title={focus ? "Sair do modo foco" : "Modo foco"}>
            {focus ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button type="button" onClick={() => window.print()} className="ar-btn-secondary">
            <Printer size={14} /> Imprimir
          </button>
          {actions}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-8 flex justify-center">
        {!data ? (
          <EmptyState
            icon={<FileText />}
            title="A minuta ainda não foi redigida"
            description="Nesta fase o sistema redige a sentença base seguindo a linha jurídica aprovada e limitada ao que ficou comprovado. O texto vem editável e nada é publicado sem revisão."
            action={
              <button type="button" onClick={run} disabled={running} className="ar-btn-primary">
                {running ? <Spinner /> : <PlayCircle size={14} />} Redigir minuta
              </button>
            }
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`w-full ${focus ? "max-w-3xl" : "max-w-4xl"} ar-paper rounded-2xl overflow-hidden`}
          >
            <div className="ar-no-print bg-slate-100/70 border-b border-slate-200 px-4 py-2.5 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-400" />
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              <span className="w-3 h-3 rounded-full bg-emerald-400" />
              <span className="flex-1" />
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#7f5f2a] font-bold">
                Minuta institucional — sujeita à revisão do gabinete
              </span>
              <span className="flex-1 flex justify-end">
                {data.usedFallback && (
                  <span className="ar-badge bg-amber-100 text-amber-800 border-amber-200">Gerada sem o motor</span>
                )}
              </span>
            </div>
            <div className="p-10 md:p-14">
              {data.usedFallback && (
                <div className="mb-6 ar-no-print">
                  <FallbackBanner error={data.error} />
                </div>
              )}
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full min-h-[720px] resize-none outline-none bg-transparent font-serif text-[15.5px] leading-[1.85] text-slate-900 text-justify"
                spellCheck
              />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
