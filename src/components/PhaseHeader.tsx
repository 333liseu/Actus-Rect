import { type ReactNode } from "react";
import { type PhaseMeta, toneClasses } from "../lib/domain/phases";

export function PhaseHeader({
  meta,
  icon,
  actions,
  subtitle,
}: {
  meta: PhaseMeta;
  icon: ReactNode;
  actions?: ReactNode;
  subtitle?: string;
}) {
  const tone = toneClasses(meta.tone);
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-2xl border ${tone.border} bg-white flex items-center justify-center ${tone.icon}`}>
          {icon}
        </div>
        <div>
          <p className="ar-kicker">{meta.subtitle}</p>
          <h2 className="text-2xl md:text-3xl font-serif font-black text-slate-900 tracking-tight">{meta.label}</h2>
          <p className="text-sm text-slate-500 mt-1">{subtitle ?? meta.tagline}</p>
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
