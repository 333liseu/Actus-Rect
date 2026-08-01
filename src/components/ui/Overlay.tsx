/**
 * DECISIUM — camadas sobrepostas (§7): Dialog, Drawer, Popover e Tooltip.
 *
 * Os quatro resolvem o mesmo problema — aparecer por cima da página — mas se
 * dividem em dois regimes, e a diferença é de acessibilidade, não de estilo:
 *
 *   MODAIS (Dialog, Drawer)    prendem o foco, bloqueiam a rolagem de fundo e
 *                              exigem uma decisão antes de continuar.
 *   NÃO-MODAIS (Popover,       não prendem o foco. Prender o foco num popover
 *   Tooltip)                   seria uma armadilha: a página atrás continua
 *                              operável e o usuário espera poder sair dela.
 *
 * Decisões deliberadas do regime modal:
 *
 * - **Retorno de foco.** Ao fechar, o foco volta ao elemento que abriu. Num
 *   fluxo de aprovação o usuário confirma um diálogo e precisa continuar de
 *   onde parou; sem isso o foco cai no `<body>` e a navegação por teclado
 *   recomeça do topo da página.
 * - **Escape resolvido por pilha, não por ouvinte solto.** Com dois modais
 *   empilhados, ouvintes independentes no documento fechariam os dois de uma
 *   vez (ou o de fora primeiro, que é pior). A pilha garante que só o de cima
 *   responde.
 * - **Trava de rolagem com compensação da barra.** Sem compensar, a página
 *   inteira salta lateralmente no instante em que o modal abre.
 */

import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button, IconButton } from "./Button";
import { DURACAO } from "./_estilos";

/* ══════════════════════ infraestrutura compartilhada ══════════════════════ */

const SELETOR_FOCAVEL = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/**
 * Elementos que podem receber foco AGORA. O teste por `getClientRects` elimina
 * o que está escondido por `display:none` ou dentro de um accordion fechado —
 * incluí-los faria o Tab parar em algo invisível.
 */
function focaveis(raiz: HTMLElement): HTMLElement[] {
  return Array.from(raiz.querySelectorAll<HTMLElement>(SELETOR_FOCAVEL)).filter(
    (el) => el.getClientRects().length > 0 && !el.hasAttribute("inert"),
  );
}

/* Pilha global de modais abertos. O topo é o único que responde ao Escape. */
type EntradaDaPilha = { fechar: () => void };
const pilhaDeModais: EntradaDaPilha[] = [];

function escapeGlobal(evento: KeyboardEvent) {
  if (evento.key !== "Escape") return;
  const topo = pilhaDeModais[pilhaDeModais.length - 1];
  if (!topo) return;
  evento.stopPropagation();
  topo.fechar();
}

function registrarNaPilha(entrada: EntradaDaPilha) {
  pilhaDeModais.push(entrada);
  if (pilhaDeModais.length === 1) {
    document.addEventListener("keydown", escapeGlobal);
  }
  return () => {
    const i = pilhaDeModais.indexOf(entrada);
    if (i >= 0) pilhaDeModais.splice(i, 1);
    if (pilhaDeModais.length === 0) {
      document.removeEventListener("keydown", escapeGlobal);
    }
  };
}

/**
 * Prende o Tab dentro do painel, registra o modal na pilha do Escape e devolve
 * o foco à origem ao fechar.
 *
 * O callback de fechamento vai para um ref porque, se entrasse nas dependências
 * do efeito, qualquer re-render do pai com função inline reexecutaria a trava e
 * roubaria o foco de volta para o primeiro elemento no meio da digitação.
 */
function useTravaDeFoco(
  aberto: boolean,
  refPainel: RefObject<HTMLElement | null>,
  aoFechar: () => void,
) {
  const refFechar = useRef(aoFechar);
  refFechar.current = aoFechar;

  useEffect(() => {
    if (!aberto) return;

    const origem = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const desregistrar = registrarNaPilha({ fechar: () => refFechar.current() });

    /* O painel pode estar entrando com animação e ainda não ter dimensão; sem o
       quadro de espera, `focaveis` devolveria lista vazia. */
    const quadro = requestAnimationFrame(() => {
      const painel = refPainel.current;
      if (!painel) return;
      (focaveis(painel)[0] ?? painel).focus();
    });

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== "Tab") return;
      const painel = refPainel.current;
      if (!painel) return;

      const lista = focaveis(painel);
      if (lista.length === 0) {
        evento.preventDefault();
        painel.focus();
        return;
      }
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      const ativo = document.activeElement;

      /* Foco fora do painel (clique no fundo, por exemplo) volta para dentro. */
      if (!(ativo instanceof HTMLElement) || !painel.contains(ativo)) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primeiro).focus();
        return;
      }
      if (evento.shiftKey && ativo === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && ativo === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    }

    document.addEventListener("keydown", aoTeclar);
    return () => {
      cancelAnimationFrame(quadro);
      document.removeEventListener("keydown", aoTeclar);
      desregistrar();
      /* `isConnected` evita tentar focar um botão que saiu da árvore junto com
         a linha que o continha. */
      if (origem?.isConnected) origem.focus();
    };
  }, [aberto, refPainel]);
}

function useBloqueioDeRolagem(ativo: boolean) {
  useLayoutEffect(() => {
    if (!ativo) return;
    const overflowAnterior = document.body.style.overflow;
    const paddingAnterior = document.body.style.paddingRight;
    const barra = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (barra > 0) document.body.style.paddingRight = `${barra}px`;

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.body.style.paddingRight = paddingAnterior;
    };
  }, [ativo]);
}

/** Fecha ao clicar fora do elemento ancorado. Usado pelos não-modais. */
function useCliqueFora(
  ativo: boolean,
  refAncora: RefObject<HTMLElement | null>,
  aoFechar: () => void,
) {
  const refFechar = useRef(aoFechar);
  refFechar.current = aoFechar;

  useEffect(() => {
    if (!ativo) return;
    function aoApontar(evento: PointerEvent) {
      const ancora = refAncora.current;
      if (!ancora) return;
      if (evento.target instanceof Node && ancora.contains(evento.target)) return;
      refFechar.current();
    }
    /* `pointerdown` e não `click`: se o alvo do clique for removido da árvore
       pela própria ação, o `click` nunca chega ao documento. */
    document.addEventListener("pointerdown", aoApontar);
    return () => document.removeEventListener("pointerdown", aoApontar);
  }, [ativo, refAncora]);
}

function Portal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}

/* ═══════════════════════════════ Dialog ═══════════════════════════════ */

export type DialogSize = "sm" | "md" | "lg" | "xl";

const LARGURAS_DIALOG: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Some visualmente mas continua ligado ao diálogo por `aria-labelledby`. */
  titleHidden?: boolean;
  description?: ReactNode;
  children?: ReactNode;
  /** Barra de ações. Fica fixa no rodapé quando o corpo rola. */
  footer?: ReactNode;
  size?: DialogSize;
  /**
   * Clique no fundo fecha. Desligue em diálogos destrutivos ou com formulário
   * preenchido — fechar por clique acidental custa o trabalho já feito.
   */
  dismissOnOverlay?: boolean;
  /** Esconde o "×". A saída passa a depender exclusivamente do rodapé. */
  hideCloseButton?: boolean;
  className?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  titleHidden = false,
  description,
  children,
  footer,
  size = "md",
  dismissOnOverlay = true,
  hideCloseButton = false,
  className,
}: DialogProps) {
  const refPainel = useRef<HTMLDivElement>(null);
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idDescricao = `${idBase}-descricao`;
  const semMovimento = useReducedMotion();

  useTravaDeFoco(open, refPainel, onClose);
  useBloqueioDeRolagem(open);

  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div
              className="absolute inset-0 bg-[var(--overlay)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURACAO }}
              onClick={dismissOnOverlay ? onClose : undefined}
              aria-hidden="true"
            />
            <motion.div
              ref={refPainel}
              role="dialog"
              aria-modal="true"
              aria-labelledby={idTitulo}
              aria-describedby={description ? idDescricao : undefined}
              tabIndex={-1}
              initial={semMovimento ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={semMovimento ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: DURACAO }}
              className={cn(
                "relative flex max-h-[calc(100dvh-3rem)] w-full flex-col overflow-hidden",
                "rounded-xl border border-border-subtle bg-surface-raised shadow-xl outline-none",
                LARGURAS_DIALOG[size],
                className,
              )}
            >
              <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
                <div className={cn("min-w-0", titleHidden && "sr-only")}>
                  <h2 id={idTitulo} className="text-section font-semibold text-content-primary">
                    {title}
                  </h2>
                  {description && (
                    <p id={idDescricao} className="mt-1 text-aux text-content-secondary">
                      {description}
                    </p>
                  )}
                </div>
                {!hideCloseButton && (
                  <IconButton
                    size="sm"
                    icon={<X className="h-4 w-4" />}
                    label="Fechar"
                    onClick={onClose}
                    className="-mr-2 -mt-1 shrink-0"
                  />
                )}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 text-body text-content-primary">
                {children}
              </div>

              {footer && (
                <div className="flex items-center justify-end gap-2 border-t border-border-subtle bg-surface px-6 py-4">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

/* ═══════════════════════════════ Drawer ═══════════════════════════════ */

export type DrawerSide = "direita" | "esquerda";
export type DrawerSize = "sm" | "md" | "lg";

const LARGURAS_DRAWER: Record<DrawerSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
};

export interface DrawerProps extends Omit<DialogProps, "size"> {
  side?: DrawerSide;
  size?: DrawerSize;
}

/**
 * Painel lateral. Mesmo contrato de acessibilidade do Dialog — muda a
 * geometria, não o comportamento.
 *
 * Serve ao caso em que o conteúdo de fundo precisa continuar visível como
 * referência: inspecionar uma peça sem perder de vista a lista de peças.
 */
export function Drawer({
  open,
  onClose,
  title,
  titleHidden = false,
  description,
  children,
  footer,
  side = "direita",
  size = "md",
  dismissOnOverlay = true,
  hideCloseButton = false,
  className,
}: DrawerProps) {
  const refPainel = useRef<HTMLDivElement>(null);
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idDescricao = `${idBase}-descricao`;
  const semMovimento = useReducedMotion();
  const deslocamento = side === "direita" ? 24 : -24;

  useTravaDeFoco(open, refPainel, onClose);
  useBloqueioDeRolagem(open);

  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50">
            <motion.div
              className="absolute inset-0 bg-[var(--overlay)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURACAO }}
              onClick={dismissOnOverlay ? onClose : undefined}
              aria-hidden="true"
            />
            <motion.div
              ref={refPainel}
              role="dialog"
              aria-modal="true"
              aria-labelledby={idTitulo}
              aria-describedby={description ? idDescricao : undefined}
              tabIndex={-1}
              initial={semMovimento ? { opacity: 0 } : { opacity: 0, x: deslocamento }}
              animate={{ opacity: 1, x: 0 }}
              exit={semMovimento ? { opacity: 0 } : { opacity: 0, x: deslocamento }}
              transition={{ duration: DURACAO, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "absolute inset-y-0 flex w-full flex-col bg-surface-raised shadow-xl outline-none",
                side === "direita"
                  ? "right-0 border-l border-border-subtle"
                  : "left-0 border-r border-border-subtle",
                LARGURAS_DRAWER[size],
                className,
              )}
            >
              <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
                <div className={cn("min-w-0", titleHidden && "sr-only")}>
                  <h2 id={idTitulo} className="text-subtitle font-semibold text-content-primary">
                    {title}
                  </h2>
                  {description && (
                    <p id={idDescricao} className="mt-0.5 text-aux text-content-secondary">
                      {description}
                    </p>
                  )}
                </div>
                {!hideCloseButton && (
                  <IconButton
                    size="sm"
                    icon={<X className="h-4 w-4" />}
                    label="Fechar"
                    onClick={onClose}
                    className="-mr-2 shrink-0"
                  />
                )}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-body text-content-primary">
                {children}
              </div>

              {footer && (
                <div className="flex items-center justify-end gap-2 border-t border-border-subtle bg-surface px-5 py-4">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

/* ═══════════════════════════════ Popover ═══════════════════════════════ */

export type PopoverPlacement =
  | "abaixo-inicio"
  | "abaixo-fim"
  | "acima-inicio"
  | "acima-fim"
  | "direita"
  | "esquerda";

const POSICOES: Record<PopoverPlacement, string> = {
  "abaixo-inicio": "top-full left-0 mt-2",
  "abaixo-fim": "top-full right-0 mt-2",
  "acima-inicio": "bottom-full left-0 mb-2",
  "acima-fim": "bottom-full right-0 mb-2",
  direita: "left-full top-0 ml-2",
  esquerda: "right-full top-0 mr-2",
};

/** Props que o Popover injeta no gatilho. Tipar evita `cloneElement` com `any`. */
interface PropsDoGatilho {
  onClick?: (evento: ReactMouseEvent) => void;
  "aria-expanded"?: boolean;
  "aria-haspopup"?: "dialog";
}

export interface PopoverProps {
  /** Elemento clicável. Recebe `aria-expanded` e `aria-haspopup` por clonagem. */
  trigger: ReactNode;
  children: ReactNode;
  /** Nome acessível do painel. Obrigatório: o painel é um `dialog` sem título visível. */
  label: string;
  placement?: PopoverPlacement;
  open?: boolean;
  onOpenChange?: (aberto: boolean) => void;
  className?: string;
}

/**
 * Painel ancorado e não-modal — filtros, menu de ações, seletor de coluna.
 *
 * Posicionado por CSS relativo à âncora, sem biblioteca de colisão. É suficiente
 * porque os usos previstos ficam em barras de ferramentas com folga em volta;
 * se um dia um popover precisar virar de lado sozinho, aí sim entra um
 * posicionador de verdade.
 *
 * Não prende o foco de propósito (é não-modal), mas fecha com Escape e com
 * clique fora, e devolve o foco ao gatilho — senão o Tab recomeçaria do topo.
 */
export function Popover({
  trigger,
  children,
  label,
  placement = "abaixo-inicio",
  open: abertoControlado,
  onOpenChange,
  className,
}: PopoverProps) {
  const [abertoInterno, setAbertoInterno] = useState(false);
  const aberto = abertoControlado ?? abertoInterno;
  const refAncora = useRef<HTMLSpanElement>(null);
  const refPainel = useRef<HTMLDivElement>(null);

  const definir = useCallback(
    (valor: boolean) => {
      if (abertoControlado === undefined) setAbertoInterno(valor);
      onOpenChange?.(valor);
    },
    [abertoControlado, onOpenChange],
  );

  const fechar = useCallback(() => {
    definir(false);
    const gatilho = refAncora.current?.querySelector<HTMLElement>(SELETOR_FOCAVEL);
    gatilho?.focus();
  }, [definir]);

  useCliqueFora(aberto, refAncora, () => definir(false));

  /* Escape aqui é local: um popover aberto sobre um diálogo não deve fechar o
     diálogo, e por isso ele não entra na pilha modal. */
  useEffect(() => {
    if (!aberto) return;
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return;
      evento.stopPropagation();
      fechar();
    }
    const ancora = refAncora.current;
    ancora?.addEventListener("keydown", aoTeclar);
    return () => ancora?.removeEventListener("keydown", aoTeclar);
  }, [aberto, fechar]);

  useEffect(() => {
    if (!aberto) return;
    const quadro = requestAnimationFrame(() => {
      const painel = refPainel.current;
      if (!painel) return;
      (focaveis(painel)[0] ?? painel).focus();
    });
    return () => cancelAnimationFrame(quadro);
  }, [aberto]);

  const gatilho = isValidElement<PropsDoGatilho>(trigger)
    ? cloneElement(trigger, {
        onClick: (evento: ReactMouseEvent) => {
          trigger.props.onClick?.(evento);
          definir(!aberto);
        },
        "aria-expanded": aberto,
        "aria-haspopup": "dialog",
      })
    : trigger;

  return (
    <span ref={refAncora} className="relative inline-flex">
      {gatilho}
      <AnimatePresence>
        {aberto && (
          <motion.div
            ref={refPainel}
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: DURACAO }}
            className={cn(
              "absolute z-40 min-w-56 rounded-lg border border-border-subtle",
              "bg-surface-raised p-3 text-body text-content-primary shadow-lg outline-none",
              POSICOES[placement],
              className,
            )}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ═══════════════════════════════ Tooltip ═══════════════════════════════ */

export type TooltipPlacement = "acima" | "abaixo" | "direita" | "esquerda";

const POSICOES_TOOLTIP: Record<TooltipPlacement, string> = {
  acima: "bottom-full left-1/2 -translate-x-1/2 mb-1.5",
  abaixo: "top-full left-1/2 -translate-x-1/2 mt-1.5",
  direita: "left-full top-1/2 -translate-y-1/2 ml-1.5",
  esquerda: "right-full top-1/2 -translate-y-1/2 mr-1.5",
};

interface PropsDescritas {
  "aria-describedby"?: string;
}

/**
 * Dica curta ancorada a um controle.
 *
 * Duas regras de uso, e as duas são de acessibilidade:
 *
 * - O tooltip **descreve**, nunca **nomeia**. O nome acessível vem do rótulo do
 *   próprio controle (§30) — um botão de ícone usa `IconButton.label`, não isto.
 *   Conteúdo que só existe no tooltip é conteúdo perdido para quem usa toque.
 * - Abre no foco, não só no ponteiro, e fecha no Escape (WCAG 2.2, 1.4.13).
 */
export function Tooltip({
  content,
  children,
  placement = "acima",
  delay = 350,
  className,
}: {
  content: ReactNode;
  children: ReactNode;
  placement?: TooltipPlacement;
  /** Atraso em ms antes de aparecer. Evita piscar ao atravessar uma barra. */
  delay?: number;
  className?: string;
}) {
  const [visivel, setVisivel] = useState(false);
  const id = useId();
  const refTemporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelar = useCallback(() => {
    if (refTemporizador.current) clearTimeout(refTemporizador.current);
    refTemporizador.current = null;
  }, []);

  const mostrar = useCallback(
    (imediato: boolean) => {
      cancelar();
      if (imediato) setVisivel(true);
      else refTemporizador.current = setTimeout(() => setVisivel(true), delay);
    },
    [cancelar, delay],
  );

  const esconder = useCallback(() => {
    cancelar();
    setVisivel(false);
  }, [cancelar]);

  useEffect(() => cancelar, [cancelar]);

  const alvo = isValidElement<PropsDescritas>(children)
    ? cloneElement(children, { "aria-describedby": visivel ? id : undefined })
    : children;

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => mostrar(false)}
      onMouseLeave={esconder}
      /* Foco não tem atraso: quem chega por teclado já pediu a informação. */
      onFocusCapture={() => mostrar(true)}
      onBlurCapture={esconder}
      onKeyDown={(evento) => {
        if (evento.key === "Escape") esconder();
      }}
    >
      {alvo}
      <AnimatePresence>
        {visivel && (
          <motion.span
            role="tooltip"
            id={id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className={cn(
              "pointer-events-none absolute z-50 max-w-64 rounded-md bg-navy-900 px-2 py-1",
              "text-legend font-medium text-white shadow-md dark:bg-navy-700",
              "whitespace-normal text-center",
              POSICOES_TOOLTIP[placement],
              className,
            )}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ══════════════════════════ ConfirmDialog ══════════════════════════ */

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Ação irreversível: o botão de confirmação vira `danger`. */
  destructive?: boolean;
  loading?: boolean;
}

/**
 * Confirmação de ação, com o fundo NÃO dispensável quando destrutiva.
 *
 * Descartar por clique fora é aceitável para consultar; não é para apagar um
 * processo. A assimetria é intencional.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  destructive = false,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      dismissOnOverlay={!destructive}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "danger" : "primary"}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
