import { useEffect } from "react";
import { Routes, Route, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Download,
  FileText,
  FolderOpen,
  LayoutDashboard,
  MessageSquare,
  Settings as SettingsIcon,
  GitCompareArrows,
  ScanLine,
  ScrollText,
  ShieldCheck,
  Grid3x3,
  Printer,
  Power,
  BookMarked,
} from "lucide-react";
import { BrandLockup } from "./components/Brand";
import { Toasts } from "./components/Toasts";
import { useAppStore } from "./store";

import LandingPage from "./pages/Landing";
import DashboardPage from "./pages/Dashboard";
import NewCasePage from "./pages/NewCase";
import WorkspacePage from "./pages/case/Workspace";
import PhaseAuditorPage from "./pages/case/PhaseAuditor";
import PhaseMatrixPage from "./pages/case/PhaseMatrix";
import PhaseDraftPage from "./pages/case/PhaseDraft";
import PhaseShieldPage from "./pages/case/PhaseShield";
import PhaseExportPage from "./pages/case/PhaseExport";
import CopilotChatPage from "./pages/case/CopilotChat";
import InteractiveReportPage from "./pages/case/InteractiveReport";
import ComparisonPage from "./pages/case/Comparison";
import SettingsPage from "./pages/Settings";
import TriagePage from "./pages/case/Triage";
import ReadingPage from "./pages/case/Reading";
import ConsolidationPage from "./pages/case/Consolidation";
import FactsMapPage from "./pages/case/FactsMap";

import { PHASES, phasePath, toneClasses } from "./lib/domain/phases";

function Topbar() {
  const { activeCase, status } = useAppStore();
  const navigate = useNavigate();

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 flex-shrink-0 z-10 ar-no-print">
      <button type="button" onClick={() => navigate("/")} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
        <BrandLockup size={36} />
      </button>

      <div className="flex items-center gap-3">
        {activeCase ? (
          <>
            <div className="hidden md:flex flex-col items-end leading-tight">
              <span className="ar-kicker">Processo em auditoria</span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-slate-500 italic font-serif">{activeCase.caseClass}</span>
                <span className="text-[11px] font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {activeCase.processNumber}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <button type="button" onClick={() => navigate(`/case/${activeCase.id}/report`)} className="ar-btn-secondary" title="Relatório interativo">
                <BookMarked size={14} /> Relatório
              </button>
              <button type="button" onClick={() => navigate(`/case/${activeCase.id}/chat`)} className="ar-btn-primary" title="Abrir copiloto">
                <MessageSquare size={14} /> Copiloto
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => navigate("/dashboard")} className="ar-btn-ghost" title="Painel">
              <LayoutDashboard size={14} /> Painel
            </button>
            <button type="button" onClick={() => navigate("/settings")} className="ar-btn-ghost" title="Configurações">
              <SettingsIcon size={14} /> Configurações
            </button>
            <span
              className={`ar-badge ${status?.aiEnabled ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}
              title={status?.aiEnabled ? `Gemini ${status.model} ativo` : "Configure GEMINI_API_KEY em .env"}
            >
              <Power size={10} /> {status?.aiEnabled ? "IA ativa" : "IA em contingência"}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}

function Sidebar() {
  const { activeCase } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const caseId = activeCase?.id ?? params.id;

  if (!caseId) return null;

  const sections = [
    { icon: <ScanLine size={16} />, label: "Visão geral", path: `/case/${caseId}/overview`, match: (p: string) => p.endsWith("/overview"), dotColor: "bg-slate-500" },
    { icon: <FolderOpen size={16} />, label: "Triagem dos Autos", path: `/case/${caseId}/triage`, match: (p: string) => p.endsWith("/triage"), dotColor: "bg-slate-500" },
    { icon: <FileText size={16} />, label: "Leitura Guiada", path: `/case/${caseId}/reading`, match: (p: string) => p.endsWith("/reading"), dotColor: "bg-emerald-500" },
    { icon: <LayoutDashboard size={16} />, label: "Consolidação do Caso", path: `/case/${caseId}/consolidation`, match: (p: string) => p.endsWith("/consolidation"), dotColor: "bg-emerald-500" },
    { icon: <ShieldCheck size={16} />, label: "Mapa de Fatos e Provas", path: `/case/${caseId}/factsmap`, match: (p: string) => p.endsWith("/factsmap"), dotColor: "bg-blue-500" },
    ...PHASES.map((ph) => ({
      icon:
        ph.number === 1 ? <ShieldCheck size={16} /> :
        ph.number === 2 ? <Grid3x3 size={16} /> :
        ph.number === 3 ? <ScrollText size={16} /> :
        ph.number === 4 ? <ShieldCheck size={16} /> :
        <Printer size={16} />,
      label: `${ph.subtitle} · ${ph.label}`,
      path: phasePath(caseId, ph.number),
      match: (p: string) => p === phasePath(caseId, ph.number),
      tone: ph.tone,
      phase: ph.number,
      dotColor: undefined as string | undefined,
    })),
    { icon: <MessageSquare size={16} />, label: "Copiloto", path: `/case/${caseId}/chat`, match: (p: string) => p.endsWith("/chat"), dotColor: "bg-slate-500" },
    { icon: <GitCompareArrows size={16} />, label: "Comparação", path: `/case/${caseId}/comparison`, match: (p: string) => p.endsWith("/comparison"), dotColor: "bg-slate-500" },
    { icon: <BookMarked size={16} />, label: "Relatório", path: `/case/${caseId}/report`, match: (p: string) => p.endsWith("/report"), dotColor: "bg-slate-500" },
    { icon: <Download size={16} />, label: "Exportação", path: `/case/${caseId}/export`, match: (p: string) => p.endsWith("/export"), dotColor: "bg-slate-500" },
  ];

  return (
    <aside className="w-[260px] bg-[#0b1220] text-slate-300 flex flex-col border-r border-black/40 flex-shrink-0 ar-no-print">
      <div className="p-5 border-b border-white/5">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Processo</p>
        <p className="mt-1 font-mono text-sm font-bold text-white truncate" title={activeCase?.processNumber}>
          {activeCase?.processNumber ?? "—"}
        </p>
        <p className="mt-0.5 text-xs text-slate-400 truncate" title={`${activeCase?.plaintiff} × ${activeCase?.defendant}`}>
          {activeCase?.plaintiff} × {activeCase?.defendant}
        </p>
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
        <p className="ar-kicker px-3 py-2 text-slate-500">Pipeline</p>
        {sections.map((item) => {
          const isActive = item.match(location.pathname);
          const reached = !("phase" in item) || (activeCase && activeCase.currentPhase >= (item as any).phase);
          const toneDot = (item as any).tone ? toneClasses((item as any).tone).dot : "";
          const dotCls = (item as any).dotColor ?? (toneDot || "bg-slate-500");
          return (
            <button
              type="button"
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors text-left ${
                isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              } ${!reached ? "opacity-60" : ""}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
              <span className="flex-1 truncate">{item.label}</span>
              <span className="text-slate-500">{item.icon}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/5 text-xs text-slate-400 space-y-1">
        <p className="ar-kicker text-slate-500">Maturidade</p>
        <div className="flex items-center justify-between">
          <span className="font-mono text-white font-bold">Fase {activeCase?.currentPhase ?? 1}</span>
          <span className="text-[10px] uppercase tracking-[0.2em]">{activeCase?.status}</span>
        </div>
      </div>
    </aside>
  );
}

function CaseLayout() {
  const { id } = useParams();
  const { activeCase, loadCase } = useAppStore();
  useEffect(() => {
    if (id && activeCase?.id !== id) {
      loadCase(id);
    }
  }, [id, activeCase?.id, loadCase]);

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans text-slate-900">
      <Sidebar />
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <Topbar />
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <Outlet />
        </div>
      </div>
      <Toasts />
    </div>
  );
}

function ShellLayout() {
  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans text-slate-900">
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <Topbar />
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <Outlet />
        </div>
      </div>
      <Toasts />
    </div>
  );
}

export default function App() {
  const { refreshStatus } = useAppStore();
  useEffect(() => {
    refreshStatus();
    const id = setInterval(refreshStatus, 60000);
    return () => clearInterval(id);
  }, [refreshStatus]);

  return (
    <Routes>
      <Route element={<ShellLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="case/new" element={<NewCasePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="case/:id" element={<CaseLayout />}>
        <Route index element={<PhaseAuditorPage />} />
        <Route path="overview" element={<WorkspacePage />} />
        <Route path="triage" element={<TriagePage />} />
        <Route path="reading" element={<ReadingPage />} />
        <Route path="consolidation" element={<ConsolidationPage />} />
        <Route path="factsmap" element={<FactsMapPage />} />
        <Route path="matrix" element={<PhaseMatrixPage />} />
        <Route path="draft" element={<PhaseDraftPage />} />
        <Route path="shield" element={<PhaseShieldPage />} />
        <Route path="export" element={<PhaseExportPage />} />
        <Route path="chat" element={<CopilotChatPage />} />
        <Route path="report" element={<InteractiveReportPage />} />
        <Route path="comparison" element={<ComparisonPage />} />
      </Route>
    </Routes>
  );
}
