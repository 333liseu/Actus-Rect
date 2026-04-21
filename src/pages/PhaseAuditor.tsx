import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { ShieldCheck, Play, CheckCircle2, AlertTriangle, Cpu, Info, FileSpreadsheet, Download } from 'lucide-react';
import { motion } from 'motion/react';

export default function PhaseAuditorPage() {
  const { id } = useParams();
  const { setActiveCase, activeCase } = useAppStore();
  const [phaseData, setPhaseData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      fetch(`/api/cases/${id}`)
        .then(res => res.json())
        .then(data => {
          setActiveCase(data);
          const p1 = data.phaseOutputs?.find((p: any) => p.phaseNumber === 1);
          if (p1) {
            setPhaseData({
               exec: JSON.parse(p1.executivePanelJson || '{}'),
               tech: JSON.parse(p1.technicalRecordJson || '{}'),
               approved: p1.approved
            });
          }
        });
    }
  }, [id]);

  const runPhase = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cases/${id}/phases/1`, { method: 'POST' });
      const p1 = await res.json();
      setPhaseData({
        exec: JSON.parse(p1.executivePanelJson || '{}'),
        tech: JSON.parse(p1.technicalRecordJson || '{}'),
        approved: p1.approved
      });
      // Refresh case
      const caseRes = await fetch(`/api/cases/${id}`);
      setActiveCase(await caseRes.json());
    } finally {
      setLoading(false);
    }
  };

  const approvePhase = async () => {
    setLoading(true);
    await fetch(`/api/cases/${id}/phases/1/approve`, {
      method: "PATCH"
    });
    navigate(`/case/${id}/matrix`);
  };

  if (!activeCase) return null;

  return (
    <div className="p-8 h-full flex flex-col max-w-6xl mx-auto gap-8 overflow-y-auto custom-scrollbar">
      
      {/* Title Area */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
            <ShieldCheck className="text-emerald-600" size={20} />
          </div>
          <div>
             <h2 className="text-2xl font-serif font-black text-slate-800 tracking-tight">Fase 1: Auditoria Probatória (RAG)</h2>
             <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Extração e Ancoragem Documental</p>
          </div>
        </div>
        
        {!phaseData && (
          <button onClick={runPhase} disabled={loading} className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-lg font-bold hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50">
            {loading ? <Cpu className="animate-spin" size={18} /> : <Play fill="currentColor" size={14} />}
            Processar Autos (Scanner IA)
          </button>
        )}
        {phaseData && (
           <button onClick={approvePhase} disabled={loading || phaseData.approved} className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50">
             <CheckCircle2 size={18} />
             {phaseData.approved ? "Fase Finalizada" : "Aprovar Auditoria & Avançar"}
           </button>
        )}
      </div>

      {phaseData && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-12 gap-8">
          
          {/* Executive Panel */}
          <div className="col-span-8 flex flex-col gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-200/40 overflow-hidden flex flex-col">
              <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                 <h3 className="font-bold text-slate-800 font-serif">Mapa de Provas e Lastro Probatório</h3>
                 <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-white px-2 py-1 rounded border border-slate-200">{phaseData.tech.mapaControversia?.length || 0} fatos identificados</span>
              </div>
              
              <table className="w-full text-left border-collapse">
                <thead className="bg-white border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Fato Alegado</th>
                    <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Status</th>
                    <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Fonte PDF</th>
                    <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 text-center">Fidelidade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {phaseData.tech.mapaControversia?.map((c: any, i: number) => (
                    <ProofRow key={i} allegation={c.fato} status={c.status} source={c.fonte} confidence={c.confianca} statusColor={c.color || 'emerald'} />
                  ))}
                </tbody>
              </table>

              <div className="p-6 bg-blue-50/30 border-t border-slate-100">
                 <div className="flex items-center gap-2 mb-3">
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black rounded border border-blue-200 uppercase tracking-widest">Audit Insight</span>
                 </div>
                 <p className="text-sm text-slate-600 font-medium leading-relaxed">
                   <strong className="text-slate-900 border-b border-amber-200">Alerta de Divergência:</strong> {phaseData.tech.insight}
                 </p>
              </div>
            </div>
          </div>

          {/* Right Panel */}
          <div className="col-span-4 flex flex-col gap-6">
             <div className="bg-slate-950 text-white rounded-2xl p-6 shadow-2xl relative overflow-hidden group border border-slate-800">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 blur-3xl rounded-full -mr-16 -mt-16"></div>
                <h3 className="text-sm font-bold mb-6 flex items-center gap-2 text-white uppercase tracking-widest">
                  <AlertTriangle className="text-amber-400" size={16} />
                  Risk Auditor (Gabinete)
                </h3>
                <ul className="space-y-4">
                  {phaseData.exec.pendingIssues?.map((iss: string, i: number) => (
                    <li key={i} className="flex gap-3">
                      <span className="text-amber-400 text-[10px] font-black font-mono">![CRÍTICO]</span>
                      <span className="text-xs text-slate-300 leading-relaxed">{iss}</span>
                    </li>
                  ))}
                </ul>
             </div>

             <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Resumo Executivo</h3>
                <div className="space-y-3">
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs text-slate-500">Classificação</span>
                    <span className="text-xs font-bold text-slate-800">{phaseData.exec.classification}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs text-slate-500">Risco Estrutural</span>
                    <span className="text-xs font-bold text-amber-600 uppercase tracking-widest">{phaseData.exec.riskLevel}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs text-slate-500">Higiene Proc.</span>
                    <span className="text-xs font-bold text-emerald-600">{phaseData.tech.higieneProcessual}</span>
                  </div>
                </div>
             </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ProofRow({ allegation, status, source, confidence, statusColor = 'emerald' }: any) {
  const colorClasses: Record<string, string> = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    slate: 'bg-slate-100 text-slate-600 border-slate-200'
  };

  const progressColor: Record<string, string> = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    slate: 'bg-slate-300'
  };

  return (
    <tr className={`group transition-colors ${statusColor === 'amber' ? 'bg-amber-50/10' : 'hover:bg-slate-50/50'}`}>
      <td className="px-6 py-4">
        <span className={`text-xs font-bold ${statusColor === 'slate' ? 'text-slate-400 italic' : 'text-slate-800'}`}>
          {allegation}
        </span>
      </td>
      <td className="px-6 py-4">
        <span className={`text-[9px] px-2 py-0.5 rounded-full font-black border tracking-tighter uppercase ${colorClasses[statusColor]}`}>
          {status}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2 group-hover:translate-x-1 transition-transform cursor-pointer">
          <span className="text-[10px] font-mono text-slate-500 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">{source}</span>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
            <motion.div initial={{ width: 0 }} animate={{ width: `${confidence}%` }} transition={{ duration: 1 }} className={`h-full ${progressColor[statusColor]}`} />
          </div>
          <span className="text-[9px] font-mono font-bold text-slate-400">{confidence}%</span>
        </div>
      </td>
    </tr>
  );
}
