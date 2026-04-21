import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { LayoutDashboard, CheckCircle2, Cpu, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export default function PhaseMatrixPage() {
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
          const p2 = data.phaseOutputs?.find((p: any) => p.phaseNumber === 2);
          if (p2) {
             setPhaseData({
               exec: JSON.parse(p2.executivePanelJson || '{}'),
               tech: JSON.parse(p2.technicalRecordJson || '{}'),
               approved: p2.approved
             });
          }
        });
    }
  }, [id]);

  const runPhase = async () => {
    setLoading(true);
    const res = await fetch(`/api/cases/${id}/phases/2`, { method: 'POST' });
    const p2 = await res.json();
    setPhaseData({
      exec: JSON.parse(p2.executivePanelJson || '{}'),
      tech: JSON.parse(p2.technicalRecordJson || '{}'),
      approved: p2.approved
    });
    const caseRes = await fetch(`/api/cases/${id}`);
    setActiveCase(await caseRes.json());
    setLoading(false);
  };

  const approvePhase = async () => {
    setLoading(true);
    await fetch(`/api/cases/${id}/phases/2/approve`, { method: "PATCH" });
    navigate(`/case/${id}/draft`);
  };

  if (!activeCase) return null;

  return (
    <div className="p-8 h-full flex flex-col max-w-5xl mx-auto gap-8 custom-scrollbar">
      
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
            <LayoutDashboard className="text-blue-600" size={20} />
          </div>
          <div>
             <h2 className="text-2xl font-serif font-black text-slate-800 tracking-tight">Fase 2: Matriz da Decisão</h2>
             <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Estruturação Lógica do Mérito</p>
          </div>
        </div>
        
        {!phaseData ? (
          <button onClick={runPhase} disabled={loading} className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-lg font-bold hover:bg-slate-800 transition-all disabled:opacity-50">
            {loading ? <Cpu className="animate-spin" size={18} /> : <LayoutDashboard size={14} />}
            Gerar Matriz Decisória
          </button>
        ) : (
          <button onClick={approvePhase} disabled={loading || phaseData.approved} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 disabled:opacity-50">
             <CheckCircle2 size={18} />
             {phaseData.approved ? "Matriz Aprovada" : "Aprovar & Iniciar Redação"}
          </button>
        )}
      </div>

      {phaseData && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white border border-slate-200 rounded-2xl shadow-lg p-8 flex flex-col gap-8">
           
           <div className="grid grid-cols-2 gap-8">
              <div className="space-y-4">
                 <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2">Preliminares</h4>
                 <ul className="space-y-2">
                   {phaseData.tech.preliminares?.map((item: string, i: number) => (
                     <li key={i} className="text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded border border-slate-100">{item}</li>
                   ))}
                 </ul>
              </div>
              <div className="space-y-4">
                 <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2">Mérito / Fatos</h4>
                 <ul className="space-y-2">
                   {phaseData.tech.merito?.map((item: string, i: number) => (
                     <li key={i} className="text-sm text-slate-900 font-medium bg-emerald-50/50 px-3 py-2 rounded border border-emerald-100/50">{item}</li>
                   ))}
                 </ul>
              </div>
           </div>

           <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2">Direção Estrutural (Dispositivo)</h4>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-white font-serif italic text-lg leading-relaxed shadow-inner">
                "{phaseData.tech.dispositivo}"
              </div>
           </div>

           <div className="bg-blue-50/50 rounded-xl border border-blue-100 p-5 flex items-start gap-4">
              <Cpu className="text-blue-500 mt-1" size={20} />
              <div>
                <h5 className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">Recomendação IA</h5>
                <p className="text-sm text-blue-900/80 leading-relaxed">{phaseData.exec.recommendation}</p>
              </div>
           </div>

        </motion.div>
      )}

    </div>
  );
}
