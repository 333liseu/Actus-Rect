import { Loader2 } from "lucide-react";

export function Spinner({ size = 16, className = "" }: { size?: number; className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} size={size} />;
}

export function LoadingBlock({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
      <Spinner size={24} />
      <span className="text-xs uppercase tracking-[0.25em] font-semibold">{label ?? "Processando"}</span>
    </div>
  );
}
