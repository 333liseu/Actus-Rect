/**
 * DECISIUM — indicadores de estado (§5, §7).
 *
 * Reúne os componentes que comunicam situação: Badge, StatusPill e
 * ConfidenceIndicator.
 *
 * Regra que atravessa os três: **nunca comunicar só por cor**. Todo estado
 * carrega rótulo em texto, e os de maior gravidade carregam também um ícone.
 * É requisito de acessibilidade (§30), e é o que torna a interface legível
 * numa impressão em preto e branco — coisa que acontece em gabinete.
 */

import type { ReactNode } from "react";
import { AlertTriangle, Check, CircleDashed, Clock, Loader2, Lock, X } from "lucide-react";
import { cn } from "../../lib/utils";

/* ─────────────────────────── Badge ─────────────────────────── */

export type BadgeTone =
  | "neutro"
  | "info"
  | "sucesso"
  | "alerta"
  | "erro"
  | "destaque";

const TONS: Record<BadgeTone, string> = {
  neutro: "bg-surface-hover text-content-secondary border-border-default",
  info: "bg-info-100 text-info-600 border-info-500/30 dark:bg-info-600/15 dark:text-info-500",
  sucesso: "bg-success-100 text-success-600 border-success-500/30 dark:bg-success-600/15 dark:text-success-500",
  alerta: "bg-warning-100 text-warning-600 border-warning-500/30 dark:bg-warning-600/15 dark:text-warning-500",
  erro: "bg-danger-100 text-danger-600 border-danger-500/30 dark:bg-danger-600/15 dark:text-danger-500",
  destaque: "bg-gold-100 text-gold-700 border-gold-500/40 dark:bg-gold-600/15 dark:text-gold-400",
};

export function Badge({
  tone = "neutro",
  icon,
  children,
  className,
}: {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5",
        "text-legend font-semibold uppercase tracking-[0.12em] whitespace-nowrap",
        TONS[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/* ─────────────────────────── StatusPill ─────────────────────────── */

/** Estados do ciclo de vida de um processo (§25). */
export type ProcessStatus =
  | "recebido"
  | "processando"
  | "analise-pronta"
  | "analise-aprovada"
  | "buscando-modelo"
  | "modelo-aprovado"
  | "minuta-pronta"
  | "em-revisao"
  | "concluido"
  | "erro"
  | "bloqueado";

const STATUS: Record<ProcessStatus, { rotulo: string; tone: BadgeTone; icone: ReactNode }> = {
  recebido: { rotulo: "Recebido", tone: "neutro", icone: <CircleDashed className="h-3 w-3" /> },
  processando: { rotulo: "Processando", tone: "info", icone: <Loader2 className="h-3 w-3 animate-spin" /> },
  "analise-pronta": { rotulo: "Análise pronta", tone: "info", icone: <Clock className="h-3 w-3" /> },
  "analise-aprovada": { rotulo: "Análise aprovada", tone: "sucesso", icone: <Check className="h-3 w-3" /> },
  "buscando-modelo": { rotulo: "Buscando modelos", tone: "info", icone: <Loader2 className="h-3 w-3 animate-spin" /> },
  "modelo-aprovado": { rotulo: "Modelo aprovado", tone: "sucesso", icone: <Check className="h-3 w-3" /> },
  "minuta-pronta": { rotulo: "Minuta pronta", tone: "destaque", icone: <Check className="h-3 w-3" /> },
  "em-revisao": { rotulo: "Em revisão", tone: "alerta", icone: <Clock className="h-3 w-3" /> },
  concluido: { rotulo: "Concluído", tone: "sucesso", icone: <Check className="h-3 w-3" /> },
  erro: { rotulo: "Erro", tone: "erro", icone: <X className="h-3 w-3" /> },
  bloqueado: { rotulo: "Bloqueado", tone: "erro", icone: <Lock className="h-3 w-3" /> },
};

export function StatusPill({ status, className }: { status: ProcessStatus; className?: string }) {
  const s = STATUS[status];
  return (
    <Badge tone={s.tone} icon={s.icone} className={className}>
      {s.rotulo}
    </Badge>
  );
}

/* ─────────────────────── ConfidenceIndicator ─────────────────────── */

/**
 * Confiança de uma extração ou de um modelo, de 0 a 1.
 *
 * A faixa é mostrada em três níveis, e não como porcentagem isolada, porque o
 * número sozinho sugere precisão que a medida não tem. O valor exato aparece ao
 * lado, para quem precisa comparar dois itens próximos.
 *
 * Confiança baixa recebe ícone de atenção: é o caso em que alguém precisa
 * conferir a fonte antes de aprovar.
 */
export function ConfidenceIndicator({
  value,
  showValue = true,
  className,
}: {
  value: number;
  showValue?: boolean;
  className?: string;
}) {
  const v = Math.max(0, Math.min(1, value));
  const nivel = v >= 0.8 ? "alta" : v >= 0.5 ? "media" : "baixa";
  const cfg = {
    alta: { rotulo: "Alta confiança", cor: "bg-success-500", tone: "sucesso" as BadgeTone },
    media: { rotulo: "Confiança média", cor: "bg-warning-500", tone: "alerta" as BadgeTone },
    baixa: { rotulo: "Baixa confiança", cor: "bg-danger-500", tone: "erro" as BadgeTone },
  }[nivel];

  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      title={`${cfg.rotulo} — ${(v * 100).toFixed(0)}%`}
    >
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {[0.34, 0.67, 1].map((limite, i) => (
          <span
            key={i}
            className={cn(
              "h-3 w-1 rounded-full transition-colors",
              v >= limite - 0.33 ? cfg.cor : "bg-border-default",
            )}
          />
        ))}
      </span>
      <span className="text-legend font-medium text-content-tertiary">
        {nivel === "baixa" && <AlertTriangle className="mr-1 inline h-3 w-3 text-danger-500" aria-hidden="true" />}
        {cfg.rotulo}
        {showValue && ` · ${(v * 100).toFixed(0)}%`}
      </span>
    </span>
  );
}
