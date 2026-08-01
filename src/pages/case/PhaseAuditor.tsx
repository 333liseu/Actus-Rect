import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  PlayCircle,
  RefreshCcw,
  ShieldCheck,
  Cpu,
} from "lucide-react";
import { PhaseHeader } from "../../components/PhaseHeader";
import { FallbackBanner } from "../../components/FallbackBanner";
import { EmptyState } from "../../components/EmptyState";
import { Spinner } from "../../components/Spinner";
import { usePhaseData } from "../../lib/usePhaseData";
import { PHASES, FACT_TYPE_META, statusMeta } from "../../lib/domain/phases";

export default function PhaseAuditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meta = PHASES[0];
  const { data, run, regenerate, approve, running, regenerating, approving } = usePhaseData(id, 1);

  const actions = (
    <>
      <button type="button" onClick={run} disabled={running || regenerating} className="ar-btn-secondary">
        {running ? <Spinner /> : <PlayCircle size={14} />}
        {data ? "Analisar novamente" : "Analisar processo"}
      </button>
      {data && (
        <button type="button" onClick={regenerate} disabled={regenerating || running} className="ar-btn-secondary">
          {regenerating ? <Spinner /> : <RefreshCcw size={14} />} Gerar outra versão
        </button>
      )}
      {data && (
        <button
          type="button"
          onClick={async () => {
            await approve();
            navigate(`/case/${id}/matrix`);
          }}
          disabled={approving}
          className="ar-btn-primary"
        >
          {approving ? <Spinner /> : <CheckCircle2 size={14} />} Aprovar e avançar <ArrowRight size={14} />
        </button>
      )}
    </>
  );

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <PhaseHeader meta={meta} icon={<ShieldCheck size={20} />} actions={actions} />

      {!data ? (
        <EmptyState
          icon={<Cpu />}
          title="Este processo ainda não foi analisado"
          description="A análise percorre os documentos relacionados, separa o que está provado do que foi apenas alegado e monta o mapa de controvérsia. Leva alguns instantes e pode ser refeita quantas vezes for preciso."
          action={
            <button type="button" onClick={run} disabled={running} className="ar-btn-primary">
              {running ? <Spinner /> : <PlayCircle size={14} />} Analisar processo
            </button>
          }
        />
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {data.usedFallback && <FallbackBanner error={data.error} />}

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 ar-surface overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Mapa de controvérsia</h3>
                <span className="ar-kicker">{data.tech?.mapaControversia?.length ?? 0} fatos</span>
              </div>
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <Th>Fato</Th>
                    <Th>Tipo</Th>
                    <Th>Status</Th>
                    <Th>Fonte</Th>
                    <Th className="text-right">Confiança</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.tech?.mapaControversia?.map((c: any, i: number) => (
                    <ProofRow key={i} row={c} />
                  ))}
                </tbody>
              </table>

              <div className="px-6 py-5 bg-sky-50/40 border-t border-slate-100">
                <span className="ar-badge bg-sky-100 text-sky-800 border-sky-200">Leitura técnica</span>
                <p className="text-sm text-slate-700 mt-3 leading-relaxed">{data.tech?.insight}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-[#0b1220] text-slate-100 p-6 border border-white/10 shadow-xl">
                <header className="flex items-center gap-2 mb-4">
                  <AlertTriangle size={16} className="text-[#d9bf8e]" />
                  <h3 className="font-bold uppercase tracking-[0.18em] text-sm">Pontos críticos</h3>
                </header>
                {data.exec?.pendingIssues?.length ? (
                  <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
                    {data.exec.pendingIssues.map((p: string, i: number) => (
                      <li key={i} className="flex gap-3">
                        <span className="text-[#d9bf8e] font-mono text-[10px] pt-1">Crítico</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-300">Nenhuma pendência crítica foi identificada nesta análise.</p>
                )}
              </div>

              <div className="ar-surface p-6 space-y-3">
                <h3 className="font-bold text-slate-900">Resumo executivo</h3>
                <InfoLine label="Classificação" value={data.exec?.classification} />
                <InfoLine label="Risco" value={labelRisk(data.exec?.riskLevel)} />
                <InfoLine label="Maturidade" value={labelRisk(data.exec?.maturityLevel)} />
                <InfoLine label="Regularidade processual" value={data.tech?.higieneProcessual} />
                <InfoLine label="Próxima ação" value={data.exec?.nextAction} />
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <FactList title="Fatos provados" items={data.tech?.fatosProvados ?? []} tone="emerald" />
            <FactList title="Fatos não provados" items={data.tech?.fatosNaoProvados ?? []} tone="rose" />
          </div>

          <div className="ar-surface p-6">
            <h3 className="font-bold text-slate-900">Recomendação</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{data.exec?.recommendation}</p>
            <p className="ar-kicker mt-4">Razão central</p>
            <p className="text-sm text-slate-600 leading-relaxed">{data.exec?.centralReason}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={`px-6 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 ${className ?? ""}`}>
      {children}
    </th>
  );
}

function ProofRow({ row }: { row: any }) {
  const typeMeta = FACT_TYPE_META[(row.tipo ?? "alegacao") as keyof typeof FACT_TYPE_META] ?? FACT_TYPE_META.alegacao;
  const status = statusMeta(String(row.status ?? ""));
  const confidence = Number(row.confianca ?? 0);
  return (
    <tr className="hover:bg-slate-50/60">
      <td className="px-6 py-4">
        <p className="text-sm font-semibold text-slate-800">{row.fato}</p>
      </td>
      <td className="px-6 py-4">
        <span className={`ar-badge ${typeMeta.chip}`}>{typeMeta.label}</span>
      </td>
      <td className="px-6 py-4">
        <span className={`ar-badge ${status.chip}`}>{status.label}</span>
      </td>
      <td className="px-6 py-4">
        <span className="text-xs font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
          {row.fonte || "—"}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2 justify-end">
          <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
            <div
              className={`h-full ${confidence > 70 ? "bg-emerald-500" : confidence > 40 ? "bg-amber-500" : "bg-rose-500"}`}
              style={{ width: `${Math.min(100, Math.max(0, confidence))}%` }}
            />
          </div>
          <span className="text-[10px] font-mono font-bold text-slate-500 w-8 text-right">{confidence}%</span>
        </div>
      </td>
    </tr>
  );
}

function FactList({ title, items, tone }: { title: string; items: string[]; tone: "emerald" | "rose" }) {
  const toneCls = tone === "emerald" ? "border-emerald-100 bg-emerald-50/40" : "border-rose-100 bg-rose-50/40";
  return (
    <div className={`ar-surface p-5 border ${toneCls}`}>
      <h4 className="ar-kicker">{title}</h4>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500 mt-2">Nenhum item nesta categoria.</p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          {items.map((it, i) => (
            <li key={i} className="leading-relaxed">• {it}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-none last:pb-0">
      <span className="ar-kicker">{label}</span>
      <span className="text-sm font-semibold text-slate-800 text-right">{value ?? "—"}</span>
    </div>
  );
}

function labelRisk(level?: string): string {
  if (!level) return "—";
  if (level === "low") return "Baixo";
  if (level === "medium") return "Médio";
  if (level === "high") return "Alto";
  return level;
}
