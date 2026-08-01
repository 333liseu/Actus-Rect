/**
 * DECISIUM — navegação (§7): Tabs, Breadcrumb, Stepper e Accordion.
 *
 * O Stepper é o componente central do produto (§12, §19). O fluxo do DECISIUM é
 * uma esteira de etapas com aprovação humana entre elas, e o Stepper é o único
 * lugar onde o usuário vê, de uma vez, o que já rodou, o que está rodando e o
 * que travou. Ele carrega por isso um estado a mais do que o habitual:
 * **concluída com alerta** — a etapa terminou, mas produziu ressalva que alguém
 * precisa ler antes de assinar. Sem esse estado, um alerta de blindagem viraria
 * um "concluído" verde e passaria despercebido, que é exatamente o erro que o
 * produto existe para evitar.
 */

import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Loader2,
  MoreHorizontal,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "../../lib/utils";
import { ANEL_FOCO, ANEL_FOCO_INTERNO, DURACAO } from "./_estilos";

/* ════════════════════════════════ Tabs ════════════════════════════════ */

interface ContextoTabs {
  valor: string;
  definir: (valor: string) => void;
  base: string;
}

const CtxTabs = createContext<ContextoTabs | null>(null);

function useTabs(componente: string) {
  const ctx = useContext(CtxTabs);
  if (!ctx) throw new Error(`<${componente}> precisa estar dentro de <Tabs>.`);
  return ctx;
}

export interface TabItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  /** Contador ou marcador à direita do rótulo. */
  badge?: ReactNode;
  disabled?: boolean;
}

export type TabsVariant = "sublinhado" | "pilula";

export function Tabs({
  value,
  onValueChange,
  children,
  className,
}: {
  value: string;
  onValueChange: (valor: string) => void;
  children: ReactNode;
  className?: string;
}) {
  const base = useId();
  return (
    <CtxTabs.Provider value={{ valor: value, definir: onValueChange, base }}>
      <div className={className}>{children}</div>
    </CtxTabs.Provider>
  );
}

/**
 * Barra de abas com navegação por setas.
 *
 * Usa **ativação automática**: a seta move o foco e seleciona ao mesmo tempo.
 * É o padrão recomendado quando trocar de painel é barato — e aqui é, porque os
 * painéis já estão em memória. Se algum painel passar a disparar requisição na
 * montagem, o certo é migrar para ativação manual (seta move, Enter seleciona).
 *
 * O `tabIndex` é rotativo: só a aba selecionada entra na ordem de tabulação, de
 * modo que o Tab pula a barra inteira e vai direto ao conteúdo.
 */
export function TabsList({
  items,
  variant = "sublinhado",
  label,
  className,
}: {
  items: TabItem[];
  variant?: TabsVariant;
  /** Nome da barra para leitores de tela. Ex.: "Fases do processo". */
  label: string;
  className?: string;
}) {
  const { valor, definir, base } = useTabs("TabsList");
  const refBarra = useRef<HTMLDivElement>(null);

  const habilitadas = items.filter((i) => !i.disabled);

  function mover(delta: number, atual: string) {
    if (habilitadas.length === 0) return;
    const i = habilitadas.findIndex((t) => t.value === atual);
    const proximo = habilitadas[(i + delta + habilitadas.length) % habilitadas.length];
    selecionar(proximo.value);
  }

  function selecionar(alvo: string) {
    definir(alvo);
    /* O foco precisa acompanhar a seleção, senão a próxima seta parte da aba
       antiga e a navegação "pula". */
    requestAnimationFrame(() => {
      refBarra.current
        ?.querySelector<HTMLButtonElement>(`[data-aba="${CSS.escape(alvo)}"]`)
        ?.focus();
    });
  }

  function aoTeclar(evento: ReactKeyboardEvent<HTMLDivElement>) {
    const { key } = evento;
    if (key === "ArrowRight" || key === "ArrowDown") {
      evento.preventDefault();
      mover(1, valor);
    } else if (key === "ArrowLeft" || key === "ArrowUp") {
      evento.preventDefault();
      mover(-1, valor);
    } else if (key === "Home") {
      evento.preventDefault();
      if (habilitadas[0]) selecionar(habilitadas[0].value);
    } else if (key === "End") {
      evento.preventDefault();
      const ultima = habilitadas[habilitadas.length - 1];
      if (ultima) selecionar(ultima.value);
    }
  }

  return (
    <div
      ref={refBarra}
      role="tablist"
      aria-label={label}
      onKeyDown={aoTeclar}
      className={cn(
        "flex items-center gap-1 overflow-x-auto",
        variant === "sublinhado" && "border-b border-border-subtle",
        variant === "pilula" && "rounded-lg bg-surface-sunken p-1",
        className,
      )}
    >
      {items.map((item) => {
        const ativa = item.value === valor;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={`${base}-aba-${item.value}`}
            data-aba={item.value}
            aria-selected={ativa}
            aria-controls={`${base}-painel-${item.value}`}
            tabIndex={ativa ? 0 : -1}
            disabled={item.disabled}
            onClick={() => definir(item.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-body font-medium",
              "transition-colors disabled:cursor-not-allowed disabled:opacity-45",
              ANEL_FOCO_INTERNO,
              variant === "sublinhado" && [
                "-mb-px border-b-2 px-3 py-2.5",
                ativa
                  ? "border-gold-500 text-content-primary"
                  : "border-transparent text-content-secondary hover:border-border-default hover:text-content-primary",
              ],
              variant === "pilula" && [
                "rounded-md px-3 py-1.5",
                ativa
                  ? "bg-surface text-content-primary shadow-xs"
                  : "text-content-secondary hover:text-content-primary",
              ],
            )}
          >
            {item.icon}
            {item.label}
            {item.badge != null && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-px text-legend font-semibold tabular-nums",
                  ativa
                    ? "bg-surface-active text-content-primary"
                    : "bg-surface-hover text-content-tertiary",
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TabsPanel({
  value,
  children,
  className,
}: {
  value: string;
  children: ReactNode;
  className?: string;
}) {
  const { valor, base } = useTabs("TabsPanel");
  if (value !== valor) return null;
  return (
    <div
      role="tabpanel"
      id={`${base}-painel-${value}`}
      aria-labelledby={`${base}-aba-${value}`}
      /* Painel focável: sem isso, o Tab depois da aba pularia para o rodapé
         quando o painel não tivesse nenhum controle próprio. */
      tabIndex={0}
      className={cn("pt-4", ANEL_FOCO, className)}
    >
      {children}
    </div>
  );
}

/* ═════════════════════════════ Breadcrumb ═════════════════════════════ */

export interface BreadcrumbItem {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
}

/**
 * Trilha de navegação.
 *
 * O último item nunca é link e recebe `aria-current="page"`: ele é onde o
 * usuário está, e transformá-lo em link é o erro clássico da trilha.
 *
 * Com muitos níveis, o meio colapsa num botão que expande — encurtar com
 * reticências fixas esconderia o caminho sem oferecer saída.
 */
export function Breadcrumb({
  items,
  maxItems = 4,
  className,
}: {
  items: BreadcrumbItem[];
  maxItems?: number;
  className?: string;
}) {
  const [expandido, setExpandido] = useState(false);
  const colapsar = !expandido && items.length > maxItems;

  const visiveis: Array<BreadcrumbItem | "reticencias"> = colapsar
    ? [items[0], "reticencias", ...items.slice(-2)]
    : items;

  return (
    <nav aria-label="Trilha de navegação" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-aux">
        {visiveis.map((item, indice) => {
          const ultimo = indice === visiveis.length - 1;
          return (
            <li key={indice} className="flex items-center gap-1">
              {indice > 0 && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-content-tertiary" aria-hidden="true" />
              )}

              {item === "reticencias" ? (
                <button
                  type="button"
                  onClick={() => setExpandido(true)}
                  aria-label="Mostrar os níveis intermediários"
                  className={cn(
                    "rounded-xs px-1 text-content-tertiary transition-colors hover:text-content-primary",
                    ANEL_FOCO,
                  )}
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : ultimo ? (
                <span aria-current="page" className="font-medium text-content-primary">
                  {item.label}
                </span>
              ) : (
                <a
                  href={item.href ?? "#"}
                  onClick={
                    item.onClick
                      ? (evento) => {
                          evento.preventDefault();
                          item.onClick?.();
                        }
                      : undefined
                  }
                  className={cn(
                    "rounded-xs px-0.5 text-content-secondary transition-colors",
                    "hover:text-content-primary hover:underline underline-offset-2",
                    ANEL_FOCO,
                  )}
                >
                  {item.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ══════════════════════════════ Stepper ══════════════════════════════ */

/** Estados de uma etapa da esteira (§12, §19). */
export type StepStatus =
  | "aguardando"
  | "executando"
  | "concluida"
  | "concluida-com-alerta"
  | "falhou";

export interface StepItem {
  id: string;
  label: string;
  description?: ReactNode;
  status: StepStatus;
  /** Bloqueia a navegação para esta etapa mesmo quando o Stepper é clicável. */
  disabled?: boolean;
}

/**
 * Cada estado carrega ícone + rótulo textual, nunca só cor.
 *
 * O rótulo vai para leitor de tela em todos os casos, e "concluída com alerta"
 * usa âmbar com triângulo em vez de verde com check — a diferença precisa ser
 * perceptível de relance, e ainda assim sobreviver a uma impressão em cinza.
 */
const ESTADOS_ETAPA: Record<
  StepStatus,
  { rotulo: string; icone: ReactNode; marcador: string; texto: string; conector: string }
> = {
  aguardando: {
    rotulo: "Aguardando",
    icone: <Circle className="h-3.5 w-3.5" />,
    marcador: "border-border-default bg-surface text-content-tertiary",
    texto: "text-content-tertiary",
    conector: "bg-border-subtle",
  },
  executando: {
    rotulo: "Em execução",
    icone: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
    marcador: "border-info-500 bg-info-100 text-info-600 dark:bg-info-600/20 dark:text-info-500",
    texto: "text-content-primary font-medium",
    conector: "bg-border-subtle",
  },
  concluida: {
    rotulo: "Concluída",
    icone: <Check className="h-3.5 w-3.5" />,
    marcador: "border-success-500 bg-success-500 text-white",
    texto: "text-content-secondary",
    conector: "bg-success-500",
  },
  "concluida-com-alerta": {
    rotulo: "Concluída com alerta",
    icone: <AlertTriangle className="h-3.5 w-3.5" />,
    marcador: "border-warning-500 bg-warning-500 text-white",
    texto: "text-content-secondary",
    conector: "bg-warning-500",
  },
  falhou: {
    rotulo: "Falhou",
    icone: <X className="h-3.5 w-3.5" />,
    marcador: "border-danger-600 bg-danger-600 text-white",
    texto: "text-danger-600 font-medium",
    conector: "bg-border-subtle",
  },
};

export function Stepper({
  steps,
  orientation = "horizontal",
  currentId,
  onStepClick,
  label = "Etapas do processo",
  className,
}: {
  steps: StepItem[];
  orientation?: "horizontal" | "vertical";
  /** Etapa em foco do usuário. Recebe `aria-current="step"`. */
  currentId?: string;
  /** Quando definido, cada etapa vira botão navegável. */
  onStepClick?: (id: string) => void;
  label?: string;
  className?: string;
}) {
  const vertical = orientation === "vertical";

  return (
    <nav aria-label={label} className={className}>
      <ol className={cn("flex", vertical ? "flex-col" : "items-start")}>
        {steps.map((etapa, indice) => {
          const cfg = ESTADOS_ETAPA[etapa.status];
          const ultimo = indice === steps.length - 1;
          const atual = etapa.id === currentId;
          const clicavel = Boolean(onStepClick) && !etapa.disabled;

          const conteudo = (
            <>
              <span
                className={cn(
                  "grid shrink-0 place-items-center rounded-full border-2 transition-colors",
                  "h-7 w-7",
                  cfg.marcador,
                  atual && "ring-2 ring-gold-500/40 ring-offset-2 ring-offset-surface",
                )}
                aria-hidden="true"
              >
                {cfg.icone}
              </span>
              <span className={cn("min-w-0", vertical ? "pb-6" : "mt-2")}>
                <span className={cn("block text-body leading-snug", cfg.texto)}>{etapa.label}</span>
                {/* O estado em texto acompanha o rótulo: cor e ícone sozinhos
                    não bastam, e é este texto que o leitor de tela anuncia. */}
                <span className="mt-0.5 block text-legend text-content-tertiary">
                  {cfg.rotulo}
                </span>
                {etapa.description && (
                  <span className="mt-1 block text-legend text-content-tertiary">
                    {etapa.description}
                  </span>
                )}
              </span>
            </>
          );

          return (
            <li
              key={etapa.id}
              aria-current={atual ? "step" : undefined}
              className={cn(
                "relative",
                vertical ? "flex" : "flex flex-1 flex-col items-center text-center",
                !vertical && !ultimo && "min-w-0",
              )}
            >
              {/* Conector desenhado como elemento próprio para poder colorir o
                  trecho já percorrido sem depender de pseudo-elemento. */}
              {!ultimo && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute transition-colors",
                    cfg.conector,
                    /* O marcador tem 28px: metade (0.875rem) mais uma folga de
                       0.25rem põe o conector encostando nele sem tocá-lo, e o
                       `right` negativo o estende até o centro do item seguinte. */
                    vertical
                      ? "left-[13px] top-8 bottom-0 w-0.5"
                      : "left-[calc(50%+1.125rem)] right-[calc(-50%+1.125rem)] top-[13px] h-0.5",
                  )}
                />
              )}

              {clicavel ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(etapa.id)}
                  className={cn(
                    "relative z-10 flex rounded-md transition-colors",
                    vertical ? "items-start gap-3 text-left" : "flex-col items-center px-2",
                    "hover:bg-surface-hover",
                    ANEL_FOCO,
                  )}
                >
                  {conteudo}
                </button>
              ) : (
                <span
                  className={cn(
                    "relative z-10 flex",
                    vertical ? "items-start gap-3 text-left" : "flex-col items-center px-2",
                    etapa.disabled && "opacity-55",
                  )}
                >
                  {conteudo}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ═════════════════════════════ Accordion ═════════════════════════════ */

export interface AccordionItem {
  id: string;
  title: ReactNode;
  /** Marcador à direita do título: contador, badge de alerta. */
  meta?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

/**
 * Sanfona.
 *
 * O conteúdo fechado é **desmontado**, não apenas escondido por CSS. Escondido
 * por CSS ele continuaria na ordem de tabulação e seria lido por leitor de
 * tela, produzindo foco em algo invisível — falha recorrente em implementações
 * caseiras.
 */
export function Accordion({
  items,
  /** `multiplo` deixa vários painéis abertos; o padrão fecha o anterior. */
  multiplo = false,
  defaultOpenIds = [],
  className,
}: {
  items: AccordionItem[];
  multiplo?: boolean;
  defaultOpenIds?: string[];
  className?: string;
}) {
  const [abertos, setAbertos] = useState<string[]>(defaultOpenIds);
  const base = useId();
  const semMovimento = useReducedMotion();

  function alternar(id: string) {
    setAbertos((atuais) => {
      if (atuais.includes(id)) return atuais.filter((x) => x !== id);
      return multiplo ? [...atuais, id] : [id];
    });
  }

  return (
    <div className={cn("divide-y divide-border-subtle rounded-lg border border-border-subtle", className)}>
      {items.map((item) => {
        const aberto = abertos.includes(item.id);
        const idBotao = `${base}-cabecalho-${item.id}`;
        const idPainel = `${base}-painel-${item.id}`;
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                id={idBotao}
                aria-expanded={aberto}
                aria-controls={idPainel}
                disabled={item.disabled}
                onClick={() => alternar(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
                  "text-body font-medium text-content-primary",
                  "hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-55",
                  aberto && "bg-surface-hover",
                  ANEL_FOCO_INTERNO,
                )}
              >
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-content-tertiary transition-transform duration-150",
                    aberto && "rotate-180",
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">{item.title}</span>
                {item.meta && <span className="shrink-0">{item.meta}</span>}
              </button>
            </h3>

            <AnimatePresence initial={false}>
              {aberto && (
                <motion.div
                  key="conteudo"
                  id={idPainel}
                  role="region"
                  aria-labelledby={idBotao}
                  initial={semMovimento ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={semMovimento ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: DURACAO, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-1 text-body text-content-secondary">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
