import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeftRight, GitCompareArrows, PlayCircle, Trash2 } from "lucide-react";
import { api, type ComparisonRecord } from "../../api/client";
import { useAppStore } from "../../store";
import { Spinner } from "../../components/Spinner";
import { EmptyState } from "../../components/EmptyState";

interface ComparisonResult {
  resumoExecutivo: string;
  veredito: "CONVERGENTE" | "DIVERGENTE_PARCIAL" | "DIVERGENTE";
  scoreConvergencia: number;
  convergencias: Array<{ tema: string; observacao: string }>;
  // `minutaActus` é o nome do campo devolvido pelo backend em `resultJson`.
  // Preservado por ser contrato — só o rótulo exibido mudou para DECISIUM.
  divergencias: Array<{ tema: string; minutaActus: string; sentencaPublicada: string; gravidade: "baixa" | "media" | "alta" }>;
  recomendacao: string;
  usedFallback?: boolean;
  error?: string;
}

export default function ComparisonPage() {
  const { id } = useParams();
  const { pushToast, activeCase } = useAppStore();
  const [textA, setTextA] = useState("");
  const [textB, setTextB] = useState("");
  const [comparisons, setComparisons] = useState<ComparisonRecord[]>([]);
  const [running, setRunning] = useState(false);
  const [current, setCurrent] = useState<ComparisonRecord | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .listComparisons(id)
      .then((list) => {
        setComparisons(list);
        if (list.length) setCurrent(list[0]);
      })
      .catch((e) =>
        pushToast({
          tone: "error",
          title: "Não foi possível carregar as comparações salvas",
          message: e?.message ?? "Nada foi perdido. Recarregue a página para tentar de novo.",
        }),
      );
  }, [id, pushToast]);

  useEffect(() => {
    const minuta = activeCase?.phaseOutputs?.find((p) => p.phaseNumber === 3);
    if (minuta?.rawText) setTextA(minuta.rawText);
  }, [activeCase]);

  async function run() {
    if (!textA.trim() || !textB.trim()) {
      pushToast({
        tone: "warning",
        title: "Informe os dois textos",
        message: "A comparação precisa da minuta de um lado e da sentença publicada do outro.",
      });
      return;
    }
    setRunning(true);
    try {
      const record = await api.compareSentences(textA, textB, id);
      setComparisons((prev) => [record, ...prev]);
      setCurrent(record);
      pushToast({ tone: "success", title: "Comparação concluída" });
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível comparar os textos",
        message: e?.message ?? "Os textos digitados continuam na tela. Tente novamente em instantes.",
      });
    } finally {
      setRunning(false);
    }
  }

  async function remove(recId: string) {
    try {
      await api.deleteComparison(recId);
      setComparisons((prev) => prev.filter((c) => c.id !== recId));
      if (current?.id === recId) setCurrent(null);
      pushToast({ tone: "success", title: "Comparação removida" });
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível remover a comparação",
        message: e?.message ?? "Ela continua no histórico. Tente novamente em instantes.",
      });
    }
  }

  const result: ComparisonResult | null = current ? safeParse(current.resultJson) : null;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <header className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl border border-slate-200 bg-white flex items-center justify-center text-slate-700">
          <GitCompareArrows size={20} />
        </div>
        <div>
          <p className="ar-kicker">Comparação de textos</p>
          <h2 className="text-2xl md:text-3xl font-serif font-black text-slate-900 tracking-tight">
            Minuta do DECISIUM × sentença publicada
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Confronte dois textos de sentença e veja onde eles convergem e onde divergem.
          </p>
        </div>
      </header>

      <div className="grid md:grid-cols-2 gap-4">
        <TextBox label="Minuta do DECISIUM (A)" value={textA} onChange={setTextA} />
        <TextBox label="Sentença publicada (B)" value={textB} onChange={setTextB} />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={run}
          disabled={running || !textA.trim() || !textB.trim()}
          className="ar-btn-primary"
        >
          {running ? <Spinner /> : <ArrowLeftRight size={14} />} Comparar textos
        </button>
        {comparisons.length > 0 && (
          <span className="ar-kicker">{comparisons.length} comparação(ões) salva(s)</span>
        )}
      </div>

      {result ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="rounded-2xl bg-[#0b1220] text-slate-100 p-6 border border-white/10 shadow-xl">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="ar-kicker text-slate-400">Veredito</p>
                <p className="font-serif italic text-lg mt-1">{labelVerdict(result.veredito)}</p>
              </div>
              <div className="flex flex-col items-end">
                <p className="ar-kicker text-slate-400">Convergência</p>
                <p className="text-3xl font-mono font-bold text-[#d9bf8e]">{result.scoreConvergencia}%</p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mt-4">{result.resumoExecutivo}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="ar-surface p-6">
              <h3 className="font-bold text-slate-900 mb-3">Convergências</h3>
              {result.convergencias.length === 0 ? (
                <p className="text-sm text-slate-500">Os dois textos não coincidem em nenhum ponto relevante.</p>
              ) : (
                <ul className="space-y-3">
                  {result.convergencias.map((c, i) => (
                    <li key={i} className="border-l-2 border-emerald-300 pl-3">
                      <p className="text-sm font-semibold text-slate-800">{c.tema}</p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{c.observacao}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="ar-surface p-6">
              <h3 className="font-bold text-slate-900 mb-3">Divergências</h3>
              {result.divergencias.length === 0 ? (
                <p className="text-sm text-slate-500">Nenhuma divergência relevante entre os dois textos.</p>
              ) : (
                <ul className="space-y-3">
                  {result.divergencias.map((d, i) => (
                    <li key={i} className="border-l-2 border-rose-300 pl-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-800">{d.tema}</p>
                        <span className={`ar-badge ${severityChip(d.gravidade)}`}>{d.gravidade}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        <span className="font-bold text-slate-700">Minuta: </span>
                        {d.minutaActus}
                      </p>
                      <p className="text-xs text-slate-500">
                        <span className="font-bold text-slate-700">Sentença: </span>
                        {d.sentencaPublicada}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="ar-surface p-6 border-l-4 border-sky-400">
            <p className="ar-kicker">Recomendação</p>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed">{result.recomendacao}</p>
          </div>
        </motion.div>
      ) : (
        <EmptyState
          icon={<GitCompareArrows />}
          title="Nenhuma comparação selecionada"
          description="Cole a minuta do DECISIUM em um campo e a sentença publicada no outro. O resultado mostra os pontos em que os dois textos concordam e aqueles em que se afastam."
        />
      )}

      {comparisons.length > 0 && (
        <div className="ar-surface p-6">
          <h3 className="font-bold text-slate-900 mb-3">Histórico</h3>
          <ul className="divide-y divide-slate-100">
            {comparisons.map((c) => {
              const preview = safeParse<ComparisonResult>(c.resultJson);
              const isCurrent = current?.id === c.id;
              return (
                <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                  <button
                    type="button"
                    onClick={() => setCurrent(c)}
                    className={`flex-1 text-left ${isCurrent ? "font-bold text-slate-900" : "text-slate-600"}`}
                  >
                    {new Date(c.createdAt).toLocaleString("pt-BR")} · {preview ? labelVerdict(preview.veredito) : "—"} ·{" "}
                    {preview?.scoreConvergencia ?? 0}%
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(c.id)}
                    className="ar-btn-ghost text-rose-600"
                    title="Remover"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function TextBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="ar-surface p-4">
      <p className="ar-kicker mb-2">{label}</p>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Cole o texto aqui…"
        className="w-full min-h-[260px] resize-y outline-none bg-transparent font-serif text-sm leading-relaxed text-slate-800"
      />
    </div>
  );
}

function labelVerdict(v: string): string {
  if (v === "CONVERGENTE") return "Convergente";
  if (v === "DIVERGENTE_PARCIAL") return "Divergente parcialmente";
  if (v === "DIVERGENTE") return "Divergente";
  return v;
}

function severityChip(s: string): string {
  if (s === "alta") return "bg-rose-100 text-rose-800 border-rose-200";
  if (s === "media") return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function safeParse<T = any>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
