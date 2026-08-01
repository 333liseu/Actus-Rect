import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  Cpu,
  FileSearch,
  Scale,
  ShieldCheck,
  Sparkles,
  Workflow,
  BookMarked,
} from "lucide-react";
import { api } from "../api/client";
import { useAppStore } from "../store";
import { BrandLockup } from "../components/Brand";

export default function LandingPage() {
  const navigate = useNavigate();
  const { setActiveCase, pushToast, status } = useAppStore();
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    setActiveCase(null);
  }, [setActiveCase]);

  const handleDemo = async () => {
    setDemoLoading(true);
    try {
      const data = await api.seedDemo();
      pushToast({ tone: "success", title: "Caso de demonstração carregado", message: "Abrindo o processo…" });
      navigate(`/case/${data.caseId}/overview`);
    } catch (err: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível carregar o caso de demonstração",
        message:
          err?.message ??
          "O servidor não respondeu. Verifique se o serviço está no ar e tente novamente; nada foi gravado.",
      });
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-full px-6 py-16 bg-gradient-to-b from-slate-50 via-white to-slate-100 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 right-[-10%] w-[640px] h-[640px] bg-[#0b1220]/5 blur-3xl rounded-full" />
        <div className="absolute -bottom-40 left-[-10%] w-[520px] h-[520px] bg-[#a78244]/10 blur-3xl rounded-full" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 max-w-5xl w-full text-center space-y-10"
      >
        <div className="flex justify-center">
          <BrandLockup size={60} />
        </div>

        <div className="space-y-6">
          <span className="ar-badge bg-[#0b1220] text-slate-100 border-white/10 shadow-sm">
            <Sparkles size={12} /> Apoio decisório institucional
          </span>
          <h1 className="text-5xl md:text-6xl font-serif font-black text-slate-900 leading-[1.05] tracking-tight">
            O rito correto, comprovado documento por documento.
          </h1>
          <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
            O DECISIUM lê os autos, separa fato provado de alegação, organiza a linha jurídica e entrega uma minuta pronta para revisão. Cada afirmação fica vinculada ao documento que a sustenta, e a decisão continua sendo do juízo.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-center items-center gap-3">
          <button type="button" onClick={() => navigate("/case/new")} className="ar-btn-primary">
            <FileSearch size={16} /> Iniciar novo processo <ArrowRight size={16} />
          </button>
          <button type="button" onClick={handleDemo} disabled={demoLoading} className="ar-btn-secondary">
            <Cpu size={16} className={demoLoading ? "animate-spin" : ""} />{" "}
            {demoLoading ? "Carregando…" : "Abrir caso de demonstração"}
          </button>
          <button type="button" onClick={() => navigate("/dashboard")} className="ar-btn-ghost">
            <BookMarked size={14} /> Ir para o painel
          </button>
        </div>

        <p className="text-xs text-slate-400 uppercase tracking-[0.2em]">
          {status?.aiEnabled
            ? `Motor de análise ativo · modelo ${status.model}`
            : "Motor de análise indisponível — configure GEMINI_API_KEY no arquivo .env"}
        </p>

        <div className="grid md:grid-cols-3 gap-4 pt-8">
          <FeatureCard
            icon={<ShieldCheck size={18} />}
            title="Verificação de lastro"
            text="Toda afirmação de fato aponta para o documento que a sustenta. Sem lastro, o sistema registra a lacuna em vez de preencher."
          />
          <FeatureCard
            icon={<Workflow size={18} />}
            title="Cinco etapas, cinco conferências"
            text="Análise do processo, linha jurídica, minuta, revisão e exportação — nenhuma avança sem aprovação do gabinete."
          />
          <FeatureCard
            icon={<Scale size={18} />}
            title="Redação institucional"
            text="A minuta sai em linguagem forense brasileira, no formato que o gabinete já usa, pronta para ajuste."
          />
        </div>
      </motion.div>
    </div>
  );
}

function FeatureCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="ar-surface text-left p-6 space-y-3 bg-white/95 backdrop-blur">
      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">{icon}</div>
      <h3 className="font-bold text-slate-900 text-base">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{text}</p>
    </div>
  );
}
