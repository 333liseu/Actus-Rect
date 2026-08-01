import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Power,
  RefreshCcw,
  Settings as SettingsIcon,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useAppStore } from "../store";
import { api } from "../api/client";
import { Spinner } from "../components/Spinner";

export default function SettingsPage() {
  const { status, refreshStatus, refreshCases, pushToast } = useAppStore();
  const navigate = useNavigate();
  const [resetting, setResetting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  async function resetDemo() {
    const ok = window.confirm(
      "Apagar todos os processos do banco e recriar apenas o caso de demonstração? Nada do que existe hoje poderá ser recuperado.",
    );
    if (!ok) return;
    setResetting(true);
    try {
      const r = await api.resetDemo();
      await Promise.all([refreshStatus(), refreshCases()]);
      pushToast({ tone: "success", title: "Banco reiniciado", message: "O caso de demonstração foi recriado." });
      navigate(`/case/${r.caseId}/overview`);
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível reiniciar o banco",
        message: e?.message ?? "O banco continua como estava. Verifique se o servidor está no ar e tente novamente.",
      });
    } finally {
      setResetting(false);
    }
  }

  async function seedDemo() {
    setSeeding(true);
    try {
      const r = await api.seedDemo();
      await Promise.all([refreshStatus(), refreshCases()]);
      pushToast({ tone: "success", title: "Caso de demonstração disponível" });
      navigate(`/case/${r.caseId}/overview`);
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível criar o caso de demonstração",
        message: e?.message ?? "Nada foi gravado. Verifique se o servidor está no ar e tente novamente.",
      });
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <header className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl border border-slate-200 bg-white flex items-center justify-center text-slate-700">
          <SettingsIcon size={20} />
        </div>
        <div>
          <p className="ar-kicker">Configurações da plataforma</p>
          <h2 className="text-2xl md:text-3xl font-serif font-black text-slate-900 tracking-tight">DECISIUM · Painel técnico</h2>
          <p className="text-sm text-slate-500 mt-1">Estado do motor de análise, do banco de dados e dos utilitários de demonstração.</p>
        </div>
      </header>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid md:grid-cols-3 gap-5">
        <div className="ar-surface p-6 col-span-2">
          <header className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Cpu size={16} /> Motor de análise
            </h3>
            <button type="button" onClick={refreshStatus} className="ar-btn-ghost" title="Atualizar">
              <RefreshCcw size={14} />
            </button>
          </header>
          <div className="space-y-3">
            <Line
              label="Status"
              value={
                status?.aiEnabled ? (
                  <span className="inline-flex items-center gap-2 text-emerald-700 font-bold">
                    <CheckCircle2 size={14} /> Ativo
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-amber-700 font-bold">
                    <AlertTriangle size={14} /> Indisponível
                  </span>
                )
              }
            />
            <Line label="Modelo" value={<span className="font-mono text-slate-800">{status?.model ?? "—"}</span>} />
            <Line
              label="Uptime"
              value={<span className="font-mono text-slate-800">{formatUptime(status?.uptimeSeconds ?? 0)}</span>}
            />
            <Line
              label="Agora"
              value={<span className="font-mono text-slate-800">{status?.now ? new Date(status.now).toLocaleString("pt-BR") : "—"}</span>}
            />
          </div>
          {!status?.aiEnabled && (
            <div className="mt-5 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-sm leading-relaxed">
              <p className="font-bold flex items-center gap-2">
                <Terminal size={14} /> Como habilitar o motor de análise
              </p>
              <ol className="list-decimal pl-5 mt-2 space-y-1">
                <li>
                  Copie <code className="font-mono bg-amber-100 px-1 rounded">.env.example</code> para{" "}
                  <code className="font-mono bg-amber-100 px-1 rounded">.env</code>.
                </li>
                <li>
                  Preencha <code className="font-mono bg-amber-100 px-1 rounded">GEMINI_API_KEY</code> com uma chave válida.
                </li>
                <li>
                  Reinicie o servidor (<code className="font-mono bg-amber-100 px-1 rounded">npm run dev</code>).
                </li>
              </ol>
              <p className="mt-2 text-xs">
                Sem a chave, o DECISIUM continua funcionando com a rotina determinística: o resultado é mais simples,
                serve como ponto de partida e exige revisão atenta antes de qualquer aprovação.
              </p>
            </div>
          )}
        </div>

        <div className="ar-surface p-6">
          <header className="flex items-center gap-2 mb-3">
            <Database size={16} className="text-slate-700" />
            <h3 className="font-bold text-slate-900">Banco de dados</h3>
          </header>
          <div className="space-y-3">
            <Line label="Processos" value={<span className="font-mono">{status?.stats?.cases ?? 0}</span>} />
            <Line label="Fases salvas" value={<span className="font-mono">{status?.stats?.phaseOutputs ?? 0}</span>} />
            <Line label="Mensagens do copiloto" value={<span className="font-mono">{status?.stats?.chatMessages ?? 0}</span>} />
            <Line label="Comparações" value={<span className="font-mono">{status?.stats?.comparisons ?? 0}</span>} />
          </div>
        </div>
      </motion.div>

      <div className="ar-surface p-6">
        <header className="flex items-center gap-2 mb-3">
          <Sparkles size={16} className="text-[#a78244]" />
          <h3 className="font-bold text-slate-900">Demonstração guiada</h3>
        </header>
        <p className="text-sm text-slate-600 leading-relaxed">
          O caso <span className="font-bold">Maria Inez × Construtora Meridiano</span> traz 5 arquivos, as fases 1 a 4 já
          preenchidas e um relatório comparativo. Serve para percorrer o sistema inteiro sem usar autos reais.
          Criar o caso apenas acrescenta um processo ao acervo; reiniciar o banco apaga todos os demais.
        </p>
        <div className="flex flex-wrap gap-3 mt-4">
          <button type="button" onClick={seedDemo} disabled={seeding} className="ar-btn-secondary">
            {seeding ? <Spinner /> : <Sparkles size={14} />} Criar caso de demonstração
          </button>
          <button type="button" onClick={resetDemo} disabled={resetting} className="ar-btn-gold">
            {resetting ? <Spinner /> : <Power size={14} />} Reiniciar o banco com o caso de demonstração
          </button>
        </div>
      </div>

      <div className="ar-surface p-6 border-l-4 border-slate-700">
        <h3 className="font-bold text-slate-900">Segurança & permissões</h3>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          <li>• A chave de acesso ao motor de análise fica apenas no servidor.</li>
          <li>• A interface nunca recebe a chave nem conversa diretamente com o serviço de IA.</li>
          <li>• Toda chamada ao motor tem uma rotina determinística de reserva, para que o trabalho do gabinete não pare.</li>
          <li>• As minutas são editáveis, e cada fase só avança com aprovação de uma pessoa.</li>
        </ul>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2 last:border-none last:pb-0">
      <span className="ar-kicker">{label}</span>
      <span className="text-sm font-semibold text-slate-800 text-right">{value}</span>
    </div>
  );
}

function formatUptime(seconds: number): string {
  if (!seconds) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
}
