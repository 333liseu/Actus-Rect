import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { FileText, CheckCircle2, Cpu, FileSpreadsheet, Download } from 'lucide-react';
import { motion } from 'motion/react';

export default function PhaseDraftPage() {
  const { id } = useParams();
  const { setActiveCase, activeCase } = useAppStore();
  const [phaseData, setPhaseData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
       fetch(`/api/cases/${id}`)
        .then(res => res.json())
        .then(data => {
          setActiveCase(data);
          const p3 = data.phaseOutputs?.find((p: any) => p.phaseNumber === 3);
          if (p3) {
             setPhaseData({
               exec: JSON.parse(p3.executivePanelJson || '{}'),
               tech: JSON.parse(p3.technicalRecordJson || '{}'),
               approved: p3.approved
             });
             setText(p3.rawText || '');
          }
        });
    }
  }, [id]);

  const runPhase = async () => {
    setLoading(true);
    const res = await fetch(`/api/cases/${id}/phases/3`, { method: 'POST' });
    const p3 = await res.json();
    setPhaseData({
      exec: JSON.parse(p3.executivePanelJson || '{}'),
      tech: JSON.parse(p3.technicalRecordJson || '{}'),
      approved: p3.approved
    });
    setText(p3.rawText || '');
    const caseRes = await fetch(`/api/cases/${id}`);
    setActiveCase(await caseRes.json());
    setLoading(false);
  };

  const approvePhase = async () => {
    setLoading(true);
    await fetch(`/api/cases/${id}/phases/3/approve`, { method: "PATCH" });
    navigate(`/case/${id}/export`);
  };

  if (!activeCase) return null;

  return (
    <div className="flex flex-col h-full bg-slate-100">
      <div className="p-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
            <FileText className="text-amber-600" size={20} />
          </div>
          <div>
             <h2 className="text-xl font-serif font-black text-slate-800 tracking-tight">Fase 3: Redação da Sentença</h2>
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Editor Assistido com DNA Redacional</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {!phaseData ? (
            <button onClick={runPhase} disabled={loading} className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-slate-800 transition-all disabled:opacity-50">
              {loading ? <Cpu className="animate-spin" size={16} /> : <FileSpreadsheet size={16} />}
              Gerar Minuta Base
            </button>
          ) : (
            <>
              <button className="flex items-center gap-2 bg-white border border-slate-300 text-slate-700 px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-slate-50 transition-all shadow-sm">
                 <Download size={16} /> Baixar DOCX
              </button>
              <button onClick={approvePhase} disabled={loading || phaseData.approved} className="flex items-center gap-2 bg-amber-600 text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-amber-700 transition-all shadow-md shadow-amber-600/20 disabled:opacity-50">
                 <CheckCircle2 size={16} />
                 {phaseData.approved ? "Minuta Aprovada" : "Aprovar & Exportar"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 flex justify-center custom-scrollbar">
        {phaseData ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-4xl bg-white border border-slate-200 shadow-xl rounded-sm">
             {/* Word Document Mock Representation */}
             <div className="bg-slate-100/50 border-b border-slate-200 p-3 flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-400"></div>
                <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
             </div>
             <div className="p-16 min-h-[800px]">
               <textarea 
                  value={text} 
                  onChange={(e) => setText(e.target.value)} 
                  className="w-full h-[700px] resize-none outline-none font-serif text-[15px] leading-loose text-slate-800 text-justify"
               />
             </div>
          </motion.div>
        ) : (
          <div className="m-auto flex flex-col items-center justify-center text-slate-400 gap-4 opacity-50">
             <FileText size={48} strokeWidth={1} />
             <p className="text-sm font-medium">Aguardando geração da minuta base.</p>
          </div>
        )}
      </div>
    </div>
  );
}
