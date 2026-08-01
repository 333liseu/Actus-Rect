import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  Copy,
  Cpu,
  FileSearch,
  FolderOpen,
  MessageSquare,
  PlayCircle,
  RefreshCcw,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import { api } from "../../api/client";
import { useAppStore } from "../../store";
import { PHASES, phasePath, toneClasses } from "../../lib/domain/phases";
import { EmptyState } from "../../components/EmptyState";

export default function WorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeCase, loadCase, pushToast, refreshCases } = useAppStore();
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (id && activeCase?.id !== id) loadCase(id);
  }, [id, activeCase?.id, loadCase]);

  if (!activeCase || activeCase.id !== id) {
    return (
      <div className="p-12">
        <EmptyState icon={<FolderOpen />} title="Carregando o processo" />
      </div>
    );
  }

  const runPipeline = async () => {
    if (!id) return;
    setRunning(true);
    try {
      const r = await api.runPipeline(id, 5);
      await loadCase(id);
      await refreshCases();
      const anyFallback = r.outputs.some((o) => o.usedFallback);
      pushToast({
        tone: anyFallback ? "warning" : "success",
        title: anyFallback ? "Análise concluída com ressalvas" : "Análise concluída",
        message: anyFallback
          ? "Algumas fases foram geradas sem o motor de análise e trazem apenas a linha base. Abra cada uma e confira antes de aprovar."
          : "As cinco fases foram geradas. O relatório consolidado já está disponível.",
      });
      navigate(`/case/${id}/report`);
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível concluir a análise",
        message:
          e?.message ??
          "As fases já concluídas foram preservadas. Tente novamente ou execute uma fase por vez para identificar onde parou.",
      });
    } finally {
      setRunning(false);
    }
  };

  const duplicate = async () => {
    if (!id) return;
    try {
      const copy = await api.duplicateCase(id);
      pushToast({ tone: "success", title: "Processo duplicado" });
      await refreshCases();
      navigate(`/case/${copy.id}/overview`);
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível duplicar o processo",
        message: e?.message ?? "O processo original continua intacto. Tente novamente em instantes.",
      });
    }
  };

  const remove = async () => {
    if (!id) return;
    const ok = window.confirm(
      "Remover este processo? As análises, a minuta e o histórico de conversa serão apagados junto, sem possibilidade de recuperação.",
    );
    if (!ok) return;
    try {
      await api.deleteCase(id);
      await refreshCases();
      pushToast({ tone: "success", title: "Processo removido" });
      navigate("/dashboard");
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível remover o processo",
        message: e?.message ?? "O processo continua no acervo. Tente novamente em instantes.",
      });
    }
  };

  const phaseOutputs = activeCase.phaseOutputs ?? [];
  const files = activeCase.files ?? [];

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="ar-kicker">Visão geral do processo</p>
          <h1 className="text-3xl md:text-4xl font-serif font-black text-slate-900 tracking-tight mt-1">
            {activeCase.plaintiff} × {activeCase.defendant}
          </h1>
          <p className="text-slate-500 mt-1 max-w-2xl">
            {activeCase.summary ?? "Processo em análise no DECISIUM. Nenhuma síntese foi informada no cadastro."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={duplicate} className="ar-btn-secondary">
            <Copy size={14} /> Duplicar
          </button>
          <button type="button" onClick={remove} className="ar-btn-secondary text-rose-600">
            <Trash2 size={14} /> Excluir
          </button>
          <button
            type="button"
            onClick={runPipeline}
            disabled={running}
            className="ar-btn-gold"
          >
            {running ? <Cpu size={14} className="animate-spin" /> : <PlayCircle size={14} />}
            {running ? "Analisando…" : "Analisar processo por completo"}
          </button>
        </div>
      </header>

      <section className="grid md:grid-cols-4 gap-4">
        <Info label="Processo" value={activeCase.processNumber} mono />
        <Info label="Classe" value={activeCase.caseClass} />
        <Info label="Juízo" value={activeCase.court} />
        <Info label="Comarca" value={activeCase.district} />
        <Info label="Autor(a)" value={activeCase.plaintiff} />
        <Info label="Réu(é)" value={activeCase.defendant} />
        <Info label="Valor" value={activeCase.caseValue ?? "—"} />
        <Info label="Modo" value={activeCase.mode === "copilot" ? "Copilotado" : "Automático"} />
      </section>

      <section className="grid md:grid-cols-3 gap-5">
        {PHASES.map((meta) => {
          const out = phaseOutputs.find((p) => p.phaseNumber === meta.number);
          const tone = toneClasses(meta.tone);
          return (
            <motion.button
              key={meta.number}
              whileHover={{ y: -2 }}
              type="button"
              onClick={() => navigate(phasePath(activeCase.id, meta.number))}
              className="ar-surface text-left p-5 flex flex-col gap-3 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between">
                <span className={`ar-badge ${tone.chip}`}>{meta.subtitle}</span>
                <span className={`ar-badge ${out?.approved ? "bg-emerald-50 text-emerald-700 border-emerald-200" : out ? "bg-slate-100 text-slate-600 border-slate-200" : "bg-slate-50 text-slate-400 border-slate-200"}`}>
                  {out?.approved ? "Aprovada" : out ? "Concluída" : "Pendente"}
                </span>
              </div>
              <h3 className="font-serif font-bold text-lg text-slate-900">{meta.label}</h3>
              <p className="text-sm text-slate-500 flex-1">{meta.tagline}</p>
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500 inline-flex items-center gap-1">
                Abrir <ArrowRight size={12} />
              </span>
            </motion.button>
          );
        })}
      </section>

      <section className="grid md:grid-cols-2 gap-5">
        <div className="ar-surface p-6">
          <header className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <FolderOpen size={16} /> Documentos do processo
            </h3>
            <span className="ar-kicker">{files.length} arquivo(s)</span>
          </header>
          {files.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum documento foi relacionado. A análise ainda roda, mas sem documentos ela não tem como comprovar
              nada — relacione os arquivos no cadastro do processo.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {files.map((f) => (
                <li key={f.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="truncate">{f.name}</span>
                  <span className="ar-badge bg-slate-100 text-slate-600 border-slate-200">{f.type}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ar-surface p-6">
          <header className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Zap size={16} /> Atalhos
            </h3>
          </header>
          <div className="grid grid-cols-2 gap-2">
            <Shortcut icon={<FileSearch size={14} />} label="Análise do processo" onClick={() => navigate(phasePath(activeCase.id, 1))} />
            <Shortcut icon={<ShieldCheck size={14} />} label="Revisão" onClick={() => navigate(phasePath(activeCase.id, 4))} />
            <Shortcut icon={<MessageSquare size={14} />} label="Copiloto" onClick={() => navigate(`/case/${activeCase.id}/chat`)} />
            <Shortcut icon={<RefreshCcw size={14} />} label="Comparação" onClick={() => navigate(`/case/${activeCase.id}/comparison`)} />
          </div>
        </div>
      </section>
    </div>
  );
}

function Info({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="ar-surface p-4">
      <p className="ar-kicker">{label}</p>
      <p className={`mt-1 text-sm font-semibold text-slate-900 truncate ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}

function Shortcut({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="ar-btn-secondary w-full justify-start">
      {icon} {label}
    </button>
  );
}
