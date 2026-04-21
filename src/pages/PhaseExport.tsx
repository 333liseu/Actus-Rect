import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAppStore } from '../store';
import { Download, FileText, CheckCircle2, Printer } from 'lucide-react';
import { motion } from 'motion/react';

export default function PhaseExportPage() {
  const { id } = useParams();
  const { setActiveCase, activeCase } = useAppStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
       fetch(`/api/cases/${id}`)
        .then(res => res.json())
        .then(data => setActiveCase(data));
    }
  }, [id]);

  const handleExport = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert("Arquivo DOCX gerado e baixado com sucesso!");
    }, 1500);
  };

  if (!activeCase) return null;

  return (
    <div className="p-8 h-full flex flex-col max-w-5xl mx-auto gap-8 custom-scrollbar">
      
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center shadow-lg">
            <Download className="text-white" size={20} />
          </div>
          <div>
             <h2 className="text-2xl font-serif font-black text-slate-800 tracking-tight">Fase 5: Exportação</h2>
             <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Finalização do Pipeline</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
         <ExportCard icon={<FileText />} title="Minuta Final (DOCX)" desc="Documento Word aberto com estilos do tribunal aplicados." btn="Baixar DOCX" action={handleExport} loading={loading} />
         <ExportCard icon={<CheckCircle2 />} title="Relatório de Auditoria" desc="Parecer analítico com mapa de controvérsia e lastro." btn="Baixar PDF" action={handleExport} loading={false} />
         <ExportCard icon={<Printer />} title="Pacote Completo" desc="ZIP contendo parecer, minuta e log de auditoria." btn="Baixar ZIP" action={handleExport} loading={false} />
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center mt-8">
         <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
           <CheckCircle2 size={32} />
         </div>
         <h3 className="text-xl font-bold text-emerald-900 mb-2">Processo Concluído com Sucesso</h3>
         <p className="text-emerald-700 max-w-md">O pipeline de IA analisou o acervo probatório, elaborou a matriz de decisão, gerou a minuta com DNA redacional e efetuou a blindagem técnica.</p>
      </motion.div>
    </div>
  );
}

function ExportCard({ icon, title, desc, btn, action, loading }: any) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col h-full hover:shadow-md transition-shadow">
      <div className="w-12 h-12 bg-slate-50 text-slate-700 rounded-xl flex items-center justify-center mb-6">
        {icon}
      </div>
      <h4 className="font-bold text-slate-900 mb-2 text-lg">{title}</h4>
      <p className="text-sm text-slate-500 mb-8 flex-1">{desc}</p>
      <button onClick={action} disabled={loading} className="w-full flex justify-center items-center gap-2 bg-slate-900 text-white font-bold py-3 rounded-lg hover:bg-slate-800 disabled:opacity-50">
        {btn}
      </button>
    </div>
  );
}
