/**
 * DECISIUM — retorno ao usuário (§7, §22, §32, §34): Alert, Banner, Progress e
 * Toast.
 *
 * A distinção entre os três primeiros não é de estilo, é de escopo, e escolher
 * errado é o que faz uma interface parecer barulhenta:
 *
 *   Alert    pertence a um bloco. Fica ancorado ao conteúdo que ele qualifica —
 *            uma ressalva sobre esta minuta, um risco nesta cláusula.
 *   Banner   pertence à página ou ao sistema. Ocupa a largura toda e trata do
 *            ambiente: provedor de IA fora do ar, modo de demonstração.
 *   Toast    é efêmero e confirma uma ação que o usuário acabou de fazer.
 *            Nunca deve carregar informação que precise ser relida.
 *
 * Regra que atravessa os três, herdada do Status: **nunca comunicar só por
 * cor**. Toda criticidade tem ícone próprio e um rótulo em texto.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  OctagonAlert,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "../../lib/utils";
import { IconButton } from "./Button";
import { DURACAO } from "./_estilos";

/* ══════════════════════════════ Alert ══════════════════════════════ */

/**
 * Criticidade conforme §22 (revisão pré-assinatura).
 *
 * São quatro e não três porque a revisão precisa separar o que impede a
 * assinatura ("crítico") do que apenas exige leitura atenta ("alto"). Reduzir a
 * escala forçaria os dois para o mesmo vermelho e o usuário deixaria de
 * distinguir o que é bloqueio.
 */
export type Criticidade = "critico" | "alto" | "medio" | "informativo";

/** Tons usados fora da escala de risco: confirmação e neutro. */
export type AlertTone = Criticidade | "sucesso" | "neutro";

const ALERTAS: Record<
  AlertTone,
  { rotulo: string; icone: ReactNode; caixa: string; icone_cor: string; titulo: string }
> = {
  critico: {
    rotulo: "Crítico",
    icone: <OctagonAlert className="h-4 w-4" />,
    caixa: "border-danger-500/40 bg-danger-100 dark:bg-danger-600/12",
    icone_cor: "text-danger-600 dark:text-danger-500",
    titulo: "text-danger-600 dark:text-danger-500",
  },
  alto: {
    rotulo: "Alto",
    icone: <AlertTriangle className="h-4 w-4" />,
    caixa: "border-warning-500/40 bg-warning-100 dark:bg-warning-600/12",
    icone_cor: "text-warning-600 dark:text-warning-500",
    titulo: "text-warning-600 dark:text-warning-500",
  },
  medio: {
    rotulo: "Médio",
    icone: <AlertCircle className="h-4 w-4" />,
    caixa: "border-gold-500/40 bg-gold-100 dark:bg-gold-600/12",
    icone_cor: "text-gold-700 dark:text-gold-400",
    titulo: "text-gold-700 dark:text-gold-400",
  },
  informativo: {
    rotulo: "Informativo",
    icone: <Info className="h-4 w-4" />,
    caixa: "border-info-500/40 bg-info-100 dark:bg-info-600/12",
    icone_cor: "text-info-600 dark:text-info-500",
    titulo: "text-info-600 dark:text-info-500",
  },
  sucesso: {
    rotulo: "Concluído",
    icone: <CheckCircle2 className="h-4 w-4" />,
    caixa: "border-success-500/40 bg-success-100 dark:bg-success-600/12",
    icone_cor: "text-success-600 dark:text-success-500",
    titulo: "text-success-600 dark:text-success-500",
  },
  neutro: {
    rotulo: "Observação",
    icone: <Info className="h-4 w-4" />,
    caixa: "border-border-default bg-surface-sunken",
    icone_cor: "text-content-tertiary",
    titulo: "text-content-primary",
  },
};

export interface AlertProps {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  /** Ações no rodapé do alerta: "ver a peça", "ignorar ressalva". */
  actions?: ReactNode;
  onDismiss?: () => void;
  /**
   * Mostra o nome da criticidade em texto ao lado do título.
   * Ligue nas listas de revisão (§22), onde o usuário compara itens de
   * gravidades diferentes e a cor sozinha não ordena.
   */
  showLevel?: boolean;
  /**
   * O alerta surgiu em resposta a algo e precisa ser anunciado. Deixe desligado
   * em alerta estático: `role="alert"` em conteúdo já presente na carga da
   * página faz o leitor de tela interromper a leitura sem motivo.
   */
  live?: boolean;
  className?: string;
}

export function Alert({
  tone = "informativo",
  title,
  children,
  actions,
  onDismiss,
  showLevel = false,
  live = false,
  className,
}: AlertProps) {
  const cfg = ALERTAS[tone];
  const urgente = tone === "critico";

  return (
    <div
      role={live ? (urgente ? "alert" : "status") : undefined}
      aria-live={live ? (urgente ? "assertive" : "polite") : undefined}
      className={cn("flex gap-3 rounded-lg border p-3.5", cfg.caixa, className)}
    >
      <span className={cn("mt-px shrink-0", cfg.icone_cor)} aria-hidden="true">
        {cfg.icone}
      </span>

      <div className="min-w-0 flex-1">
        {title && (
          <p className={cn("flex flex-wrap items-center gap-2 text-body font-semibold", cfg.titulo)}>
            {title}
            {showLevel && (
              <span className="rounded-full border border-current px-1.5 py-px text-legend font-semibold uppercase tracking-[0.1em] opacity-75">
                {cfg.rotulo}
              </span>
            )}
          </p>
        )}
        {/* Sem título, a criticidade ainda precisa chegar a quem não vê a cor. */}
        {!title && <span className="sr-only">{cfg.rotulo}: </span>}
        {children && (
          <div className={cn("text-aux text-content-secondary", title && "mt-1")}>{children}</div>
        )}
        {actions && <div className="mt-3 flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {onDismiss && (
        <IconButton
          size="sm"
          icon={<X className="h-3.5 w-3.5" />}
          label="Dispensar aviso"
          onClick={onDismiss}
          className="-mr-1.5 -mt-1.5 h-7 w-7 shrink-0"
        />
      )}
    </div>
  );
}

/* ══════════════════════════════ Banner ══════════════════════════════ */

/**
 * Aviso de escopo de página ou de sistema.
 *
 * Fica no topo, largura total, sem raio nas laterais — o formato comunica que a
 * mensagem é do ambiente e não do bloco logo abaixo dela.
 */
export function Banner({
  tone = "informativo",
  children,
  action,
  onDismiss,
  sticky = false,
  className,
}: {
  tone?: AlertTone;
  children: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  /** Gruda no topo da área de rolagem. Use só para condição persistente. */
  sticky?: boolean;
  className?: string;
}) {
  const cfg = ALERTAS[tone];
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-3 border-b px-4 py-2.5 text-aux",
        cfg.caixa,
        sticky && "sticky top-0 z-30",
        className,
      )}
    >
      <span className={cn("shrink-0", cfg.icone_cor)} aria-hidden="true">
        {cfg.icone}
      </span>
      <span className="sr-only">{cfg.rotulo}: </span>
      <div className="min-w-0 flex-1 text-content-primary">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
      {onDismiss && (
        <IconButton
          size="sm"
          icon={<X className="h-3.5 w-3.5" />}
          label="Dispensar aviso"
          onClick={onDismiss}
          className="h-7 w-7 shrink-0"
        />
      )}
    </div>
  );
}

/* ══════════════════════════════ Progress ══════════════════════════════ */

export type ProgressTone = "neutro" | "sucesso" | "alerta" | "erro" | "destaque";

const CORES_PROGRESSO: Record<ProgressTone, string> = {
  neutro: "bg-navy-700 dark:bg-navy-500",
  sucesso: "bg-success-500",
  alerta: "bg-warning-500",
  erro: "bg-danger-600",
  destaque: "bg-gold-500",
};

export interface ProgressProps {
  /** 0 a 100. Ausente = indeterminado. */
  value?: number;
  label?: ReactNode;
  /** Texto à direita: "3 de 5 peças", tempo restante. */
  hint?: ReactNode;
  tone?: ProgressTone;
  size?: "sm" | "md";
  /** Nome acessível quando não há `label` visível. */
  ariaLabel?: string;
  className?: string;
}

/**
 * Barra de progresso, determinada e indeterminada.
 *
 * A indeterminada omite `aria-valuenow` de propósito: informar um número que
 * não existe faz o leitor de tela anunciar "0 por cento" indefinidamente. Sem o
 * atributo, a barra é anunciada apenas como "ocupado", que é a verdade.
 *
 * A determinada mostra a porcentagem em texto ao lado — a largura da barra é
 * uma aproximação visual, e em fila de processamento as pessoas querem o número.
 */
export function Progress({
  value,
  label,
  hint,
  tone = "neutro",
  size = "md",
  ariaLabel,
  className,
}: ProgressProps) {
  const indeterminado = value === undefined;
  const v = indeterminado ? 0 : Math.max(0, Math.min(100, value));
  const altura = size === "sm" ? "h-1" : "h-2";
  const idRotulo = useId();

  return (
    <div className={cn("w-full", className)}>
      {(label || hint || !indeterminado) && (
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          {label && (
            <span id={idRotulo} className="text-label font-medium text-content-secondary">
              {label}
            </span>
          )}
          <span className="text-legend tabular-nums text-content-tertiary">
            {hint ?? (indeterminado ? null : `${Math.round(v)}%`)}
          </span>
        </div>
      )}

      <div
        role="progressbar"
        /* O rótulo visível é a fonte preferida do nome acessível: repeti-lo em
           `aria-label` faria o leitor de tela anunciar a mesma coisa duas vezes
           e desalinharia os dois textos na primeira edição. */
        aria-labelledby={label && !ariaLabel ? idRotulo : undefined}
        aria-label={ariaLabel ?? (label ? undefined : "Progresso")}
        aria-valuemin={indeterminado ? undefined : 0}
        aria-valuemax={indeterminado ? undefined : 100}
        aria-valuenow={indeterminado ? undefined : Math.round(v)}
        aria-busy={indeterminado || undefined}
        className={cn("w-full overflow-hidden rounded-full bg-surface-active", altura)}
      >
        {indeterminado ? (
          /* Faixa curta percorrendo a trilha. Movimento contínuo e discreto:
             não indica quanto falta, apenas que algo está acontecendo (§31). */
          <div
            className={cn(
              "h-full w-1/3 rounded-full",
              "motion-safe:animate-[decisium-indet_1.4s_ease-in-out_infinite]",
              CORES_PROGRESSO[tone],
            )}
          />
        ) : (
          <div
            className={cn("h-full rounded-full transition-[width] duration-300 ease-out", CORES_PROGRESSO[tone])}
            style={{ width: `${v}%` }}
          />
        )}
      </div>

      {/* A regra vive aqui, e não nos tokens, porque só este componente a usa.
          `href` + `precedence` é o mecanismo do React 19 para içar a folha até o
          <head> uma única vez, mesmo com dez barras na tela. `motion-safe` já
          desliga a animação para quem pediu menos movimento. */}
      {indeterminado && (
        <style href="decisium-progresso-indeterminado" precedence="medium">
          {"@keyframes decisium-indet{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}"}
        </style>
      )}
    </div>
  );
}

/* ═══════════════════════════════ Toast ═══════════════════════════════ */

export type ToastTone = "info" | "success" | "warning" | "error";

export interface ToastData {
  id: string;
  tone: ToastTone;
  title: string;
  message?: string;
  /** Ação de desfazer ou de navegação. Opcional e sempre secundária. */
  action?: { label: string; onClick: () => void };
}

const TONS_TOAST: Record<ToastTone, { icone: ReactNode; caixa: string; rotulo: string }> = {
  info: {
    icone: <Info className="h-4 w-4" />,
    caixa: "text-info-600 bg-info-100 dark:bg-info-600/20 dark:text-info-500",
    rotulo: "Informação",
  },
  success: {
    icone: <CheckCircle2 className="h-4 w-4" />,
    caixa: "text-success-600 bg-success-100 dark:bg-success-600/20 dark:text-success-500",
    rotulo: "Sucesso",
  },
  warning: {
    icone: <AlertTriangle className="h-4 w-4" />,
    caixa: "text-warning-600 bg-warning-100 dark:bg-warning-600/20 dark:text-warning-500",
    rotulo: "Atenção",
  },
  error: {
    icone: <AlertCircle className="h-4 w-4" />,
    caixa: "text-danger-600 bg-danger-100 dark:bg-danger-600/20 dark:text-danger-500",
    rotulo: "Erro",
  },
};

/**
 * Notificação individual.
 *
 * `duration` liga um autofechamento próprio. Fica desligado por padrão porque a
 * fila do produto já expira os toasts na store — dois temporizadores sobre o
 * mesmo item removeriam o toast duas vezes.
 *
 * O temporizador pausa com o ponteiro em cima e com o foco dentro. WCAG 2.2
 * (2.2.1) exige poder estender o tempo, e quem está lendo a mensagem ou
 * tabulando até o botão de desfazer não pode vê-la sumir no meio.
 */
export function Toast({
  toast,
  onDismiss,
  duration,
  className,
}: {
  toast: ToastData;
  onDismiss: (id: string) => void;
  duration?: number;
  className?: string;
}) {
  const cfg = TONS_TOAST[toast.tone];
  const [pausado, setPausado] = useState(false);
  const refDispensar = useRef(onDismiss);
  refDispensar.current = onDismiss;

  useEffect(() => {
    if (!duration || pausado) return;
    const t = setTimeout(() => refDispensar.current(toast.id), duration);
    return () => clearTimeout(t);
  }, [duration, pausado, toast.id]);

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      aria-live={toast.tone === "error" ? "assertive" : "polite"}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocusCapture={() => setPausado(true)}
      onBlurCapture={() => setPausado(false)}
      className={cn(
        "pointer-events-auto flex items-start gap-3 rounded-xl border border-border-subtle",
        "bg-surface-raised p-3.5 shadow-lg",
        className,
      )}
    >
      <span
        className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", cfg.caixa)}
        aria-hidden="true"
      >
        {cfg.icone}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold text-content-primary">
          <span className="sr-only">{cfg.rotulo}: </span>
          {toast.title}
        </p>
        {toast.message && (
          <p className="mt-0.5 text-aux leading-relaxed text-content-secondary">{toast.message}</p>
        )}
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.onClick();
              onDismiss(toast.id);
            }}
            className="mt-2 rounded-xs text-label font-semibold text-content-accent underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {toast.action.label}
          </button>
        )}
      </div>

      <IconButton
        size="sm"
        icon={<X className="h-3.5 w-3.5" />}
        label="Fechar notificação"
        onClick={() => onDismiss(toast.id)}
        className="-mr-1.5 -mt-1.5 h-7 w-7 shrink-0"
      />
    </div>
  );
}

/**
 * Pilha de notificações no canto inferior direito.
 *
 * Puro de propósito: recebe a lista e o dispensador por props em vez de ler a
 * store. Assim o design system não passa a depender do estado da aplicação — a
 * ligação com a store é feita uma vez, no shell.
 *
 * O contêiner não captura ponteiro (`pointer-events-none`); só os toasts
 * capturam. Sem isso, a coluna invisível de 360px bloquearia cliques no canto
 * da página mesmo sem nenhuma notificação na tela.
 */
export function ToastViewport({
  toasts,
  onDismiss,
  duration,
  className,
}: {
  toasts: ToastData[];
  onDismiss: (id: string) => void;
  duration?: number;
  className?: string;
}) {
  const semMovimento = useReducedMotion();
  return (
    <div
      role="region"
      aria-label="Notificações"
      className={cn(
        "pointer-events-none fixed bottom-6 right-6 z-[100] flex w-[360px] max-w-[calc(100vw-3rem)]",
        "flex-col gap-3",
        className,
      )}
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout={!semMovimento}
            initial={semMovimento ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={semMovimento ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: DURACAO }}
          >
            <Toast toast={t} onDismiss={onDismiss} duration={duration} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
