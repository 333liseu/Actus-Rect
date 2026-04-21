import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useAppStore } from "../store";

export function Toasts() {
  const { toasts, dismissToast } = useAppStore();
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 w-[360px] max-w-[calc(100vw-3rem)]">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            className={`flex gap-3 items-start bg-white border rounded-xl shadow-xl p-4 ${toneBorder(t.tone)}`}
          >
            <span className={toneIconWrap(t.tone)}>{toneIcon(t.tone)}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900">{t.title}</p>
              {t.message && <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{t.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-700 transition-colors"
              aria-label="Fechar notificação"
            >
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function toneBorder(tone: string): string {
  switch (tone) {
    case "success":
      return "border-emerald-200";
    case "warning":
      return "border-amber-200";
    case "error":
      return "border-rose-200";
    default:
      return "border-slate-200";
  }
}

function toneIconWrap(tone: string): string {
  const base = "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0";
  switch (tone) {
    case "success":
      return `${base} bg-emerald-50 text-emerald-600`;
    case "warning":
      return `${base} bg-amber-50 text-amber-600`;
    case "error":
      return `${base} bg-rose-50 text-rose-600`;
    default:
      return `${base} bg-sky-50 text-sky-600`;
  }
}

function toneIcon(tone: string) {
  switch (tone) {
    case "success":
      return <CheckCircle2 size={16} />;
    case "warning":
      return <AlertTriangle size={16} />;
    case "error":
      return <AlertCircle size={16} />;
    default:
      return <Info size={16} />;
  }
}
