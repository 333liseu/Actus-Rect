import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  PlayCircle,
  RefreshCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { PhaseHeader } from "../../components/PhaseHeader";
import { FallbackBanner } from "../../components/FallbackBanner";
import { EmptyState } from "../../components/EmptyState";
import { Spinner } from "../../components/Spinner";
import { usePhaseData } from "../../lib/usePhaseData";
import { PHASES } from "../../lib/domain/phases";

export default function PhaseShieldPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meta = PHASES[3];
  const { data, run, regenerate, approve, running, regenerating, approving } = usePhaseData(id, 4);

  const actions = (
    <>
      <button type="button" onClick={run} disabled={running} className="ar-btn-secondary">
        {running ? <Spinner /> : <PlayCircle size={14} />}
        {data ? "Revisar novamente" : "Revisar minuta"}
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
            navigate(`/case/${id}/export`);
          }}
          disabled={approving}
          className="ar-btn-primary"
        >
          {approving ? <Spinner /> : <CheckCircle2 size={14} />} Aprovar e exportar <ArrowRight size={14} />
        </button>
      )}
    </>
  );

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <PhaseHeader meta={meta} icon={<ShieldCheck size={20} />} actions={actions} />

      {!data ? (
        <EmptyState
          icon={<ShieldCheck />}
          title="A minuta ainda não foi revisada"
          description="Nesta fase o sistema relê a minuta em busca de omissões, contradições e obscuridades e estima o risco de reforma em grau recursal. É a última conferência antes da exportação."
          action={
            <button type="button" onClick={run} disabled={running} className="ar-btn-primary">
              {running ? <Spinner /> : <PlayCircle size={14} />} Revisar minuta
            </button>
          }
        />
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {data.usedFallback && <FallbackBanner error={data.error} />}

          <div className="grid md:grid-cols-4 gap-4">
            <ChecklistCard label="Omissões" value={data.tech?.checklist?.omissoes} />
            <ChecklistCard label="Contradições" value={data.tech?.checklist?.contradicoes} />
            <ChecklistCard label="Obscuridades" value={data.tech?.checklist?.obscuridades} />
            <ChecklistCard label="Risco recursal" value={data.tech?.checklist?.riscoRecursal} variant="risk" />
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="ar-surface p-6">
              <header className="flex items-center gap-2 mb-3">
                <AlertTriangle size={16} className="text-amber-600" />
                <h3 className="font-bold text-slate-900">Pontos identificados</h3>
              </header>
              {data.tech?.achados?.length ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {data.tech.achados.map((a: string, i: number) => (
                    <li key={i} className="border-l-2 border-amber-300 pl-3 leading-relaxed">{a}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">A revisão não encontrou omissões nem contradições na minuta.</p>
              )}
            </div>

            <div className="ar-surface p-6">
              <header className="flex items-center gap-2 mb-3">
                <CheckCircle2 size={16} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">Recomendações de ajuste</h3>
              </header>
              {data.tech?.recomendacoes?.length ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {data.tech.recomendacoes.map((r: string, i: number) => (
                    <li key={i} className="border-l-2 border-emerald-300 pl-3 leading-relaxed">{r}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Nenhum ajuste foi recomendado. A minuta pode seguir para a exportação.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0b1220] text-slate-100 p-6 border border-white/10 shadow-xl">
            <p className="ar-kicker text-slate-400">Parecer da revisão</p>
            <p className="text-sm leading-relaxed mt-2 text-slate-200">{data.tech?.observacao}</p>
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center gap-3">
              <span className="ar-badge bg-white/10 text-white border-white/20">
                Risco: {labelRisk(data.exec?.riskLevel)}
              </span>
              <span className="ar-badge bg-white/10 text-white border-white/20">
                {data.exec?.canAdvance ? "Pronta para exportação" : "Requer ajuste antes de exportar"}
              </span>
            </div>
          </div>

          <div className="ar-surface p-6 border-l-4 border-sky-400">
            <p className="ar-kicker">Recomendação executiva</p>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed">{data.exec?.recommendation}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ChecklistCard({ label, value, variant }: { label: string; value?: string; variant?: "risk" }) {
  const tone = toneFor(value, variant);
  return (
    <div className={`ar-surface p-5 border ${tone.border}`}>
      <p className="ar-kicker">{label}</p>
      <div className="mt-2 flex items-center gap-2">
        {tone.icon}
        <span className={`text-sm font-bold ${tone.text}`}>{value ?? "—"}</span>
      </div>
    </div>
  );
}

function toneFor(value: string | undefined, variant?: "risk"): { border: string; text: string; icon: React.ReactNode } {
  if (variant === "risk") {
    if (value === "Alto") return { border: "border-rose-200", text: "text-rose-700", icon: <XCircle size={16} className="text-rose-600" /> };
    if (value === "Medio" || value === "Médio") return { border: "border-amber-200", text: "text-amber-700", icon: <AlertTriangle size={16} className="text-amber-600" /> };
    return { border: "border-emerald-200", text: "text-emerald-700", icon: <CheckCircle2 size={16} className="text-emerald-600" /> };
  }
  if (value === "Ok") return { border: "border-emerald-200", text: "text-emerald-700", icon: <CheckCircle2 size={16} className="text-emerald-600" /> };
  if (value === "Atencao" || value === "Atenção") return { border: "border-amber-200", text: "text-amber-700", icon: <AlertTriangle size={16} className="text-amber-600" /> };
  if (value === "Falha") return { border: "border-rose-200", text: "text-rose-700", icon: <XCircle size={16} className="text-rose-600" /> };
  return { border: "border-slate-200", text: "text-slate-700", icon: <ShieldCheck size={16} className="text-slate-500" /> };
}

function labelRisk(level?: string): string {
  if (!level) return "—";
  if (level === "low") return "Baixo";
  if (level === "medium") return "Médio";
  if (level === "high") return "Alto";
  return level;
}
