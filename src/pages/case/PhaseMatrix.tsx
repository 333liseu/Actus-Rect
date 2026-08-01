import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, CheckCircle2, Cpu, Grid3x3, PlayCircle, RefreshCcw } from "lucide-react";
import { PhaseHeader } from "../../components/PhaseHeader";
import { FallbackBanner } from "../../components/FallbackBanner";
import { EmptyState } from "../../components/EmptyState";
import { Spinner } from "../../components/Spinner";
import { usePhaseData } from "../../lib/usePhaseData";
import { PHASES } from "../../lib/domain/phases";

export default function PhaseMatrixPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meta = PHASES[1];
  const { data, run, regenerate, approve, running, regenerating, approving } = usePhaseData(id, 2);

  const actions = (
    <>
      <button type="button" onClick={run} disabled={running} className="ar-btn-secondary">
        {running ? <Spinner /> : <PlayCircle size={14} />}
        {data ? "Definir novamente" : "Definir linha jurídica"}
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
            navigate(`/case/${id}/draft`);
          }}
          disabled={approving}
          className="ar-btn-primary"
        >
          {approving ? <Spinner /> : <CheckCircle2 size={14} />} Aprovar e redigir <ArrowRight size={14} />
        </button>
      )}
    </>
  );

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <PhaseHeader meta={meta} icon={<Grid3x3 size={20} />} actions={actions} />

      {!data ? (
        <EmptyState
          icon={<Grid3x3 />}
          title="A linha jurídica ainda não foi definida"
          description="Nesta fase o sistema parte do que ficou provado na análise e organiza preliminares, pontos de mérito e a proposta de dispositivo. Exige a Fase 1 concluída."
          action={
            <button type="button" onClick={run} disabled={running} className="ar-btn-primary">
              {running ? <Spinner /> : <PlayCircle size={14} />} Definir linha jurídica
            </button>
          }
        />
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {data.usedFallback && <FallbackBanner error={data.error} />}

          <div className="grid md:grid-cols-2 gap-5">
            <div className="ar-surface p-6">
              <h3 className="ar-kicker">Preliminares</h3>
              {data.tech?.preliminares?.length ? (
                <ul className="mt-3 space-y-3">
                  {data.tech.preliminares.map((p: any, i: number) => (
                    <li key={i} className="border border-slate-100 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800 text-sm">{p.tema}</span>
                        <span className="ar-badge bg-slate-100 text-slate-700 border-slate-200">{p.status}</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1">{p.fundamento}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500 mt-3">Nenhuma preliminar foi identificada nas peças.</p>
              )}
            </div>

            <div className="ar-surface p-6">
              <h3 className="ar-kicker">Mérito</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {(data.tech?.merito ?? []).map((m: string, i: number) => (
                  <li key={i} className="border border-emerald-100 bg-emerald-50/40 px-3 py-2 rounded-lg">• {m}</li>
                ))}
              </ul>

              <h3 className="ar-kicker mt-5">Pontos controversos</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {(data.tech?.pontosControversos ?? []).map((p: string, i: number) => (
                  <li key={i}>• {p}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0b1220] text-slate-100 p-6 border border-white/10 shadow-xl">
            <p className="ar-kicker text-slate-400">Dispositivo proposto</p>
            <p className="font-serif italic text-lg leading-relaxed mt-3 text-[#f7f4ee]">"{data.tech?.dispositivo}"</p>
          </div>

          <div className="bg-blue-50/50 rounded-2xl border border-blue-100 p-5 flex items-start gap-4">
            <Cpu size={20} className="text-blue-500 mt-0.5 flex-shrink-0" />
            <div>
              <h5 className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">Recomendação do sistema</h5>
              <p className="text-sm text-blue-900/80 leading-relaxed">{data.exec?.recommendation}</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
