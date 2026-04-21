/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { Routes, Route, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  FileText, 
  Search, 
  ShieldCheck, 
  Download, 
  FileSpreadsheet, 
  Cpu, 
  Database,
  LayoutDashboard,
  CheckCircle2,
  AlertTriangle,
  Info,
  Scale,
  FolderOpen
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAppStore } from './store';

// --- Layouts & Common ---

function Topbar() {
  const { activeCase } = useAppStore();
  const navigate = useNavigate();
  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 flex-shrink-0 z-10 shadow-sm shadow-slate-200/50">
      <div className="flex items-center gap-6 cursor-pointer" onClick={() => navigate('/')}>
        <div className="flex items-center gap-2 relative">
          <div className="relative w-8 h-8 bg-gradient-to-br from-slate-800 to-slate-900 rounded-md flex items-center justify-center shadow-sm border border-slate-700">
            <Scale className="text-emerald-400 absolute opacity-30" size={18} strokeWidth={2} />
            <span className="text-slate-100 font-serif font-bold text-lg relative z-10 leading-none tracking-tighter">A</span>
          </div>
          <h1 className="text-slate-900 font-serif font-black text-xl tracking-tighter">
            ACTUS<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-blue-600 font-sans ml-0.5">RECT</span>
          </h1>
        </div>
      </div>
      {activeCase ? (
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Processo em Auditoria</span>
            <div className="flex items-center gap-3">
               <span className="text-xs text-slate-400 italic font-serif opacity-80 select-none">{activeCase.caseClass || 'Ação Declaratória'}</span>
               <span className="text-sm font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 uppercase">{activeCase.processNumber}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 border-l border-slate-200 pl-6">
             <button className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-lg hover:border-slate-400 hover:bg-slate-50 transition-all shadow-sm">
                <Download size={14} />
                <span>Exportar Parecer</span>
             </button>
             <button onClick={() => navigate(`/case/${activeCase.id}/chat`)} className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-all shadow-md">
                <Search size={14} />
                <span>Copiloto de IA</span>
             </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
           <button onClick={() => navigate('/dashboard')} className="text-xs font-bold text-slate-600 hover:text-slate-900 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors">Voltar ao Painel</button>
        </div>
      )}
    </header>
  );
}

function Sidebar() {
  const { activeCase } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();

  if (!activeCase) return null;

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 flex-shrink-0 transition-all">
      <div className="p-6 border-b border-slate-800">
        <h2 className="text-white font-bold text-sm tracking-tight truncate" title={activeCase.processNumber}>{activeCase.processNumber}</h2>
        <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1 truncate" title={activeCase.plaintiff}>{activeCase.plaintiff.split(' ')[0]}</p>
      </div>
      
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <div className="text-[10px] font-bold text-slate-500 uppercase px-3 py-2 tracking-widest">Pipeline de Análise</div>
        
        <SidebarItem 
          id="nav-auditor" 
          icon={<ShieldCheck size={16} />} 
          label="Fase 1: Auditoria (RAG)" 
          status={activeCase.currentPhase >= 1 ? 'active' : 'pending'} 
          color="emerald" 
          onClick={() => navigate(`/case/${activeCase.id}`)}
          isActive={location.pathname === `/case/${activeCase.id}`}
        />
        <SidebarItem 
          id="nav-matrix" 
          icon={<LayoutDashboard size={16} />} 
          label="Fase 2: Matriz" 
          status={activeCase.currentPhase >= 2 ? 'active' : 'pending'} 
          color="blue" 
          onClick={() => navigate(`/case/${activeCase.id}/matrix`)}
          isActive={location.pathname === `/case/${activeCase.id}/matrix`}
        />
        <SidebarItem 
          id="nav-draft" 
          icon={<FileText size={16} />} 
          label="Fase 3: Redação" 
          status={activeCase.currentPhase >= 3 ? 'active' : 'pending'} 
          color="amber"
          onClick={() => navigate(`/case/${activeCase.id}/draft`)} 
          isActive={location.pathname === `/case/${activeCase.id}/draft`}
        />
        <SidebarItem 
          id="nav-shield" 
          icon={<AlertTriangle size={16} />} 
          label="Fase 4: Blindagem" 
          status={activeCase.currentPhase >= 4 ? 'active' : 'pending'} 
          color="slate" 
          onClick={() => navigate(`/case/${activeCase.id}/shield`)}
          isActive={location.pathname === `/case/${activeCase.id}/shield`}
        />
        <SidebarItem 
          id="nav-export" 
          icon={<Download size={16} />} 
          label="Fase 5: Exportação" 
          status={activeCase.currentPhase >= 5 ? 'active' : 'pending'} 
          color="slate" 
          onClick={() => navigate(`/case/${activeCase.id}/export`)}
          isActive={location.pathname === `/case/${activeCase.id}/export`}
        />
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="bg-slate-800 p-4 rounded-xl shadow-inner border border-slate-700/50">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Maturidade</p>
            <Cpu size={12} className="text-emerald-400" />
          </div>
          <div className="flex items-end justify-between">
            <span className="text-2xl font-mono font-bold text-white tracking-tighter">FASE {activeCase.currentPhase}</span>
            <span className="text-[9px] font-bold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded border border-emerald-400/20 uppercase tracking-tighter">{activeCase.status}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

function SidebarItem({ icon, label, status, color, id, onClick, isActive }: { icon: React.ReactNode, label: string, status: 'active' | 'pending' | 'disabled', color: string, id: string, onClick: () => void, isActive: boolean }) {
  const colorMap: Record<string, string> = {
    emerald: 'bg-emerald-500',
    blue: 'bg-blue-500',
    amber: 'bg-amber-500',
    slate: 'bg-slate-600'
  };

  return (
    <div 
      id={id}
      onClick={status !== 'disabled' ? onClick : undefined}
      className={`flex items-center justify-between px-3 py-2.5 text-sm rounded-lg transition-all border border-transparent cursor-pointer
        ${isActive ? 'bg-slate-800 text-white border-slate-700 shadow-md' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}
        ${status === 'disabled' || status === 'pending' ? 'opacity-40 pointer-events-none' : ''}
      `}
    >
      <div className="flex items-center gap-3">
        <span className={`w-1.5 h-1.5 rounded-full ${colorMap[color]}`}></span>
        <span className="font-semibold">{label}</span>
      </div>
      <div className="opacity-30">
        {icon}
      </div>
    </div>
  );
}

function AppLayout() {
  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans text-slate-900">
      <Sidebar />
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <Topbar />
        <div className="flex-1 overflow-y-auto custom-scrollbar relative">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

// --- Pages ---

import LandingPage from './pages/Landing';
import DashboardPage from './pages/Dashboard';
import NewCasePage from './pages/NewCase';
import PhaseAuditorPage from './pages/PhaseAuditor';
import PhaseMatrixPage from './pages/PhaseMatrix';
import PhaseDraftPage from './pages/PhaseDraft';
import CopilotChatPage from './pages/CopilotChat';
import PhaseExportPage from './pages/PhaseExport';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="case/new" element={<NewCasePage />} />
        <Route path="case/:id" element={<PhaseAuditorPage />} />
        <Route path="case/:id/matrix" element={<PhaseMatrixPage />} />
        <Route path="case/:id/draft" element={<PhaseDraftPage />} />
        <Route path="case/:id/shield" element={<div className="p-8"><h1 className="text-2xl font-serif">Fase 4: Blindagem Técnica em construção</h1></div>} />
        <Route path="case/:id/export" element={<PhaseExportPage />} />
        <Route path="case/:id/chat" element={<CopilotChatPage />} />
      </Route>
    </Routes>
  );
}

