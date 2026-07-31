/**
 * Actus Rect - Phase metadata (labels, colors, routes).
 */

export interface PhaseMeta {
  number: number;
  label: string;
  subtitle: string;
  tagline: string;
  tone: "emerald" | "blue" | "gold" | "ink" | "violet";
  routeSegment: "" | "matrix" | "draft" | "shield" | "export";
}

export const PHASES: PhaseMeta[] = [
  {
    number: 1,
    label: "Auditoria Probatória",
    subtitle: "Fase 1",
    tagline: "Extração e ancoragem documental",
    tone: "emerald",
    routeSegment: "",
  },
  {
    number: 2,
    label: "Matriz da Decisão",
    subtitle: "Fase 2",
    tagline: "Estruturação lógica do mérito",
    tone: "blue",
    routeSegment: "matrix",
  },
  {
    number: 3,
    label: "Redação da Minuta",
    subtitle: "Fase 3",
    tagline: "Sentença base com DNA institucional",
    tone: "gold",
    routeSegment: "draft",
  },
  {
    number: 4,
    label: "Blindagem Técnica",
    subtitle: "Fase 4",
    tagline: "Omissões, contradições e risco recursal",
    tone: "ink",
    routeSegment: "shield",
  },
  {
    number: 5,
    label: "Publicação",
    subtitle: "Fase 5",
    tagline: "Exportação e ritos finais",
    tone: "violet",
    routeSegment: "export",
  },
];

export function phasePath(caseId: string, phase: number): string {
  const meta = PHASES.find((p) => p.number === phase);
  if (!meta) return `/case/${caseId}`;
  return meta.routeSegment ? `/case/${caseId}/${meta.routeSegment}` : `/case/${caseId}`;
}

export function toneClasses(tone: PhaseMeta["tone"]): { chip: string; dot: string; icon: string; border: string } {
  switch (tone) {
    case "emerald":
      return { chip: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500", icon: "text-emerald-600", border: "border-emerald-200" };
    case "blue":
      return { chip: "bg-sky-50 text-sky-700 border-sky-200", dot: "bg-sky-500", icon: "text-sky-600", border: "border-sky-200" };
    case "gold":
      return { chip: "bg-amber-50 text-amber-800 border-amber-200", dot: "bg-amber-500", icon: "text-amber-700", border: "border-amber-200" };
    case "ink":
      return { chip: "bg-slate-100 text-slate-700 border-slate-200", dot: "bg-slate-600", icon: "text-slate-700", border: "border-slate-200" };
    case "violet":
      return { chip: "bg-violet-50 text-violet-700 border-violet-200", dot: "bg-violet-500", icon: "text-violet-600", border: "border-violet-200" };
  }
}

export const FACT_TYPE_META: Record<
  "alegacao" | "prova" | "inferencia" | "lacuna",
  { label: string; chip: string; short: string }
> = {
  alegacao: { label: "Alegação", chip: "ar-chip-alegacao", short: "AL" },
  prova: { label: "Prova", chip: "ar-chip-prova", short: "PR" },
  inferencia: { label: "Inferência", chip: "ar-chip-inferencia", short: "IN" },
  lacuna: { label: "Lacuna", chip: "ar-chip-lacuna", short: "LA" },
};

export function statusMeta(status: string): { label: string; chip: string } {
  switch (status) {
    case "PROVADO":
      return { label: "Provado", chip: "bg-emerald-100 text-emerald-800 border-emerald-200" };
    case "PARCIAL":
      return { label: "Parcial", chip: "bg-amber-100 text-amber-800 border-amber-200" };
    case "CONTROVERSO":
      return { label: "Controverso", chip: "bg-sky-100 text-sky-800 border-sky-200" };
    case "NAO_LOCALIZADO":
    case "NÃO LOCALIZADO":
      return { label: "Não localizado", chip: "bg-rose-100 text-rose-800 border-rose-200" };
    default:
      return { label: status, chip: "bg-slate-100 text-slate-700 border-slate-200" };
  }
}
