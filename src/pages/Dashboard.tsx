import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import {
  Plus,
  FolderOpen,
  ArrowRight,
  Clock,
  Cpu,
  Trash2,
  Copy,
  Search,
  Activity,
  Layers,
  Filter,
} from "lucide-react";
import { api, type CaseRecord } from "../api/client";
import { useAppStore } from "../store";
import { EmptyState } from "../components/EmptyState";
import { LoadingBlock } from "../components/Spinner";

export default function DashboardPage() {
  const { cases, refreshCases, loadingCases, setActiveCase, pushToast, status } = useAppStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");

  useEffect(() => {
    setActiveCase(null);
    refreshCases();
  }, [setActiveCase, refreshCases]);

  const filtered = useMemo(() => {
    return cases
      .filter((c) => {
        if (filter === "open") return c.status !== "completed";
        if (filter === "done") return c.status === "completed";
        return true;
      })
      .filter((c) => {
        if (!query.trim()) return true;
        const q = query.trim().toLowerCase();
        return (
          c.processNumber.toLowerCase().includes(q) ||
          c.plaintiff.toLowerCase().includes(q) ||
          c.defendant.toLowerCase().includes(q) ||
          c.caseClass.toLowerCase().includes(q)
        );
      });
  }, [cases, filter, query]);

  const handleDemo = async () => {
    try {
      const r = await api.seedDemo();
      pushToast({ tone: "success", title: "Caso de demonstração pronto" });
      await refreshCases();
      navigate(`/case/${r.caseId}/overview`);
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível carregar o caso de demonstração",
        message:
          e?.message ??
          "O servidor não respondeu. Os processos já cadastrados não foram afetados; tente novamente em instantes.",
      });
    }
  };

  const handleDuplicate = async (c: CaseRecord) => {
    try {
      const copy = await api.duplicateCase(c.id);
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

  const handleDelete = async (c: CaseRecord) => {
    const ok = window.confirm(
      `Remover o processo ${c.processNumber}? As análises, a minuta e o histórico de conversa serão apagados junto, sem possibilidade de recuperação.`,
    );
    if (!ok) return;
    try {
      await api.deleteCase(c.id);
      pushToast({ tone: "success", title: "Processo removido" });
      await refreshCases();
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível remover o processo",
        message: e?.message ?? "O processo continua no acervo. Tente novamente em instantes.",
      });
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
        <div>
          <p className="ar-kicker">Painel institucional</p>
          <h1 className="text-3xl md:text-4xl font-serif font-black text-slate-900 tracking-tight mt-2">
            Processos em análise
          </h1>
          <p className="text-slate-500 mt-2 max-w-xl">
            Acompanhe cada processo do acervo, a etapa em que ele está e o risco apontado na revisão.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={handleDemo} className="ar-btn-secondary">
            <Cpu size={14} /> Caso de demonstração
          </button>
          <button type="button" onClick={() => navigate("/case/new")} className="ar-btn-primary">
            <Plus size={14} /> Novo processo
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Processos" value={cases.length} icon={<FolderOpen size={14} />} />
        <StatCard label="Em análise" value={cases.filter((c) => c.status !== "completed").length} icon={<Activity size={14} />} />
        <StatCard label="Concluídos" value={cases.filter((c) => c.status === "completed").length} icon={<Layers size={14} />} />
        <StatCard
          label="Motor de análise"
          value={status?.aiEnabled ? "Ativo" : "Indisponível"}
          icon={<Cpu size={14} />}
          tone={status?.aiEnabled ? "emerald" : "amber"}
        />
      </div>

      <div className="ar-surface overflow-hidden">
        <div className="flex flex-col md:flex-row gap-3 px-6 py-4 border-b border-slate-100 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por número, partes ou classe"
              className="ar-input pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <FilterChip current={filter} value="all" onSelect={setFilter}>Todos</FilterChip>
            <FilterChip current={filter} value="open" onSelect={setFilter}>Em aberto</FilterChip>
            <FilterChip current={filter} value="done" onSelect={setFilter}>Concluídos</FilterChip>
          </div>
        </div>

        {loadingCases ? (
          <LoadingBlock label="Carregando os processos" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FolderOpen />}
            title={cases.length === 0 ? "O acervo ainda está vazio" : "Nenhum processo corresponde ao filtro"}
            description={
              cases.length === 0
                ? "Cadastre um processo para começar, ou carregue o caso de demonstração se quiser percorrer as cinco etapas antes de usar autos reais."
                : "Nenhum processo atende à busca e ao filtro atuais. Limpe a busca ou volte para “Todos”."
            }
            action={
              cases.length === 0 ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => navigate("/case/new")} className="ar-btn-primary">
                    <Plus size={14} /> Novo processo
                  </button>
                  <button type="button" onClick={handleDemo} className="ar-btn-secondary">
                    <Cpu size={14} /> Caso de demonstração
                  </button>
                </div>
              ) : null
            }
          />
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <Th>Processo</Th>
                <Th>Partes / Classe</Th>
                <Th>Fase</Th>
                <Th>Risco</Th>
                <Th>Atualizado</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="group hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4 align-top">
                    <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 border border-slate-200 rounded px-2 py-1">
                      {c.processNumber}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <p className="font-semibold text-slate-800 truncate max-w-[320px]">{c.plaintiff} × {c.defendant}</p>
                    <p className="text-xs text-slate-500">{c.caseClass}</p>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span className="ar-badge bg-slate-100 text-slate-700 border-slate-200">Fase {c.currentPhase}</span>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <RiskChip risk={c.riskLevel} />
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5">
                      <Clock size={12} /> {format(new Date(c.updatedAt), "dd/MM HH:mm")}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(c)}
                        className="ar-btn-ghost"
                        title="Duplicar processo"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="ar-btn-ghost text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                        title="Remover processo"
                      >
                        <Trash2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/case/${c.id}/overview`)}
                        className="ar-btn-primary py-2 text-xs"
                      >
                        Abrir <ArrowRight size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone = "slate",
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  tone?: "slate" | "emerald" | "amber";
}) {
  const toneCls =
    tone === "emerald"
      ? "text-emerald-700 bg-emerald-50 border-emerald-100"
      : tone === "amber"
      ? "text-amber-800 bg-amber-50 border-amber-100"
      : "text-slate-700 bg-slate-50 border-slate-100";
  return (
    <div className={`ar-surface p-5`}>
      <div className="flex items-center justify-between">
        <p className="ar-kicker">{label}</p>
        <span className={`w-7 h-7 rounded-lg border flex items-center justify-center ${toneCls}`}>{icon}</span>
      </div>
      <p className="text-2xl font-serif font-black text-slate-900 mt-2">{value}</p>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={`px-6 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 ${className ?? ""}`}>
      {children}
    </th>
  );
}

function FilterChip({
  current,
  value,
  onSelect,
  children,
}: {
  current: string;
  value: "all" | "open" | "done";
  onSelect: (v: "all" | "open" | "done") => void;
  children: React.ReactNode;
}) {
  const active = current === value;
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`text-[11px] font-bold uppercase tracking-[0.18em] px-3 py-1.5 rounded-full border transition-colors ${
        active
          ? "bg-[#0b1220] text-white border-[#0b1220]"
          : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

function RiskChip({ risk }: { risk: string }) {
  const map: Record<string, string> = {
    low: "bg-emerald-50 text-emerald-700 border-emerald-200",
    medium: "bg-amber-50 text-amber-800 border-amber-200",
    high: "bg-rose-50 text-rose-700 border-rose-200",
  };
  const label = risk === "low" ? "Baixo" : risk === "medium" ? "Médio" : "Alto";
  return <span className={`ar-badge ${map[risk] ?? map.medium}`}>{label}</span>;
}
