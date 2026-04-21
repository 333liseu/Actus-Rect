import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { Plus, FolderOpen, ArrowRight, Activity, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function DashboardPage() {
  const { cases, setCases, setActiveCase } = useAppStore();
  const navigate = useNavigate();

  useEffect(() => {
    setActiveCase(null);
    fetch("/api/cases")
      .then(res => res.json())
      .then(data => setCases(data));
  }, []);

  return (
    <div className="p-8 max-w-6xl mx-auto h-full flex flex-col">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-serif font-black text-slate-900 tracking-tight">Painel de Auditoria</h1>
          <p className="text-slate-500 mt-2">Gerencie os casos em análise e monitore o pipeline de IA.</p>
        </div>
        <button onClick={() => navigate('/case/new')} className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-lg font-bold hover:bg-slate-800 shadow-md transition-all active:scale-95">
          <Plus size={18} />
          Novo Processo
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Nº do Processo</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Partes / Classe</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Fase Atual</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Atualizado</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cases.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center gap-3">
                    <FolderOpen size={32} className="opacity-20" />
                    <p>Nenhum processo no momento.</p>
                  </div>
                </td>
              </tr>
            ) : cases.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded border border-slate-200">{c.processNumber}</span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-800 truncate max-w-xs">{c.plaintiff} x {c.defendant}</span>
                    <span className="text-xs text-slate-500">{c.caseClass}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Activity size={12} /> Fase {c.currentPhase}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><Clock size={12} /> {format(new Date(c.updatedAt), 'dd/MM HH:mm')}</span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => navigate(`/case/${c.id}`)} className="text-slate-400 hover:text-slate-900 transition-colors flex items-center justify-end gap-1 ml-auto font-bold text-xs uppercase tracking-widest group-hover:translate-x-1">
                    Abrir <ArrowRight size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
