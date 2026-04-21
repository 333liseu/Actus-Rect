import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { Scale, ArrowRight, ShieldCheck, Cpu } from 'lucide-react';
import { motion } from 'motion/react';

export default function LandingPage() {
  const navigate = useNavigate();
  const { setActiveCase } = useAppStore();

  useEffect(() => {
    setActiveCase(null);
  }, [setActiveCase]);

  const handleDemo = async () => {
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (data.caseId) {
        navigate(`/case/${data.caseId}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-8 relative">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/5 blur-[100px] rounded-full pointer-events-none"></div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl w-full text-center space-y-8 z-10">
        <div className="inline-flex items-center justify-center p-4 bg-white border border-slate-200 shadow-xl shadow-slate-200/50 rounded-2xl mb-4">
          <Scale size={48} className="text-slate-900" />
        </div>
        
        <h1 className="text-6xl font-serif font-black text-slate-900 tracking-tight leading-tight">
          Ação do Justo.<br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-blue-600">Lastro Probatório em Segundos.</span>
        </h1>
        
        <p className="text-lg text-slate-500 max-w-2xl mx-auto leading-relaxed">
          Plataforma de auditoria e apoio decisório. O Actus Rect não sugere por similaridade. Ele lê, extrai, e ancora a prova na página exata do processo.
        </p>

        <div className="flex justify-center items-center gap-4 pt-8">
          <button onClick={() => navigate('/case/new')} className="flex items-center gap-2 px-8 py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20 hover:-translate-y-0.5">
            Novo Caso
            <ArrowRight size={18} />
          </button>
          
          <button onClick={handleDemo} className="flex items-center gap-2 px-8 py-4 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm hover:-translate-y-0.5">
            <Cpu size={18} />
            Abrir Caso Demo
          </button>
        </div>

        <div className="grid grid-cols-3 gap-6 pt-16">
          <FeatureCard icon={<ShieldCheck />} title="Truth Checker" text="Cross-validation entre a alegação da IA e o documento PDF original." />
          <FeatureCard icon={<Cpu />} title="RAG Cirúrgico" text="Busca híbrida otimizada para identificar contratos e comprovantes." />
          <FeatureCard icon={<Scale />} title="DNA Redacional" text="Few-shot learning com 500 sentenças validadas." />
        </div>
      </motion.div>
    </div>
  );
}

function FeatureCard({ icon, title, text }: any) {
  return (
    <div className="p-6 bg-white border border-slate-200 rounded-2xl text-left shadow-sm hover:shadow-md transition-shadow">
      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 mb-4">
        {icon}
      </div>
      <h3 className="font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{text}</p>
    </div>
  );
}
