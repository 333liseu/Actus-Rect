/**
 * DECISIUM — linha do tempo processual (§13.1, §15.1).
 *
 * Ordena os fatos do processo no eixo do tempo. É o componente que sustenta o
 * mapa de fatos e a leitura cronológica das peças.
 *
 * Três decisões que vêm do domínio, não da estética:
 *
 * - **Rastreabilidade é parte do item, não um detalhe.** Todo fato exibido
 *   carrega de onde veio (peça e páginas). Um fato sem origem, num sistema que
 *   redige minuta, é uma afirmação que ninguém consegue conferir — e conferir é
 *   a razão de o produto existir.
 * - **Fato controvertido tem marca própria.** Quando as partes divergem, a
 *   linha do tempo precisa mostrar a divergência em vez de escolher uma versão.
 *   Daí o tom `controvertido` com ícone de bifurcação e rótulo em texto.
 * - **A data é `<time>` com `dateTime`.** Permite ordenação e leitura por
 *   agente automático, e é o que distingue "12/03" de um número solto.
 */

import { type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  Circle,
  FileText,
  GitBranch,
  Info,
  Loader2,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { ANEL_FOCO } from "./_estilos";
import { EmptyState } from "./Surface";

export type TimelineTone =
  | "neutro"
  | "info"
  | "sucesso"
  | "alerta"
  | "erro"
  | "destaque"
  | "controvertido"
  | "pendente";

const TONS: Record<
  TimelineTone,
  { rotulo: string; icone: ReactNode; marcador: string; trilho: string; tracejado?: boolean }
> = {
  neutro: {
    rotulo: "Registro",
    icone: <Circle className="h-3 w-3" />,
    marcador: "border-border-default bg-surface text-content-tertiary",
    trilho: "bg-border-subtle",
  },
  info: {
    rotulo: "Informação",
    icone: <Info className="h-3 w-3" />,
    marcador: "border-info-500 bg-info-100 text-info-600 dark:bg-info-600/20 dark:text-info-500",
    trilho: "bg-border-subtle",
  },
  sucesso: {
    rotulo: "Fato incontroverso",
    icone: <Check className="h-3 w-3" />,
    marcador: "border-success-500 bg-success-500 text-white",
    trilho: "bg-border-subtle",
  },
  alerta: {
    rotulo: "Ressalva",
    icone: <AlertTriangle className="h-3 w-3" />,
    marcador: "border-warning-500 bg-warning-500 text-white",
    trilho: "bg-border-subtle",
  },
  erro: {
    rotulo: "Inconsistência",
    icone: <X className="h-3 w-3" />,
    marcador: "border-danger-600 bg-danger-600 text-white",
    trilho: "bg-border-subtle",
  },
  destaque: {
    rotulo: "Marco",
    icone: <Circle className="h-3 w-3 fill-current" />,
    marcador: "border-gold-500 bg-gold-500 text-white",
    trilho: "bg-border-subtle",
  },
  controvertido: {
    rotulo: "Fato controvertido",
    icone: <GitBranch className="h-3 w-3" />,
    marcador: "border-warning-500 bg-warning-100 text-warning-600 dark:bg-warning-600/20 dark:text-warning-500",
    trilho: "bg-border-subtle",
  },
  pendente: {
    rotulo: "Em apuração",
    icone: <Loader2 className="h-3 w-3 animate-spin" />,
    marcador: "border-border-default bg-surface text-content-tertiary",
    /* Trilho tracejado marca o trecho ainda não apurado: o futuro da linha do
       tempo não deve parecer tão firme quanto o passado. */
    trilho: "",
    tracejado: true,
  },
};

/* Gradiente em estilo inline e não em classe: a sintaxe de valor arbitrário do
   Tailwind para `repeating-linear-gradient` com variável CSS é frágil o
   bastante para quebrar em silêncio numa atualização. */
const TRILHO_TRACEJADO = {
  backgroundImage:
    "repeating-linear-gradient(to bottom, var(--border-default) 0 4px, transparent 4px 8px)",
} as const;

/** Origem do fato: qual peça e em que páginas (§13.1). */
export interface TimelineSource {
  label: string;
  pages?: string;
  onClick?: () => void;
}

export interface TimelineEntry {
  id: string;
  /** `Date` é formatado em pt-BR; `string` é exibida como veio. */
  date: Date | string;
  /** Valor de `datetime` quando `date` for texto livre. */
  dateTime?: string;
  title: ReactNode;
  description?: ReactNode;
  tone?: TimelineTone;
  /** Substitui o ícone do tom. Use com parcimônia. */
  icon?: ReactNode;
  /** Autoria do registro: parte, perito, juízo. */
  actor?: ReactNode;
  source?: TimelineSource;
  /** Chips à direita do título: badges, indicador de confiança. */
  meta?: ReactNode;
  actions?: ReactNode;
}

const FORMATO_DATA = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatarData(valor: Date | string): { texto: string; iso?: string } {
  if (valor instanceof Date) {
    return { texto: FORMATO_DATA.format(valor), iso: valor.toISOString().slice(0, 10) };
  }
  return { texto: valor };
}

export interface TimelineProps {
  entries: TimelineEntry[];
  /** Reduz o espaçamento vertical. Para painéis laterais estreitos. */
  dense?: boolean;
  /** Torna cada item selecionável — usado para ancorar a leitura na peça. */
  onSelect?: (id: string) => void;
  selectedId?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function Timeline({
  entries,
  dense = false,
  onSelect,
  selectedId,
  emptyTitle = "Nenhum fato registrado",
  emptyDescription = "Os fatos aparecem aqui depois que as peças forem analisadas.",
  className,
}: TimelineProps) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="h-8 w-8" aria-hidden="true" />}
        title={emptyTitle}
        description={emptyDescription}
        className={className}
      />
    );
  }

  return (
    /* `<ol>` e não `<div>`: a ordem é a informação. Um leitor de tela anuncia
       "item 3 de 12", que é exatamente o que se quer numa cronologia. */
    <ol className={cn("relative", className)}>
      {entries.map((entrada, indice) => {
        const cfg = TONS[entrada.tone ?? "neutro"];
        const ultimo = indice === entries.length - 1;
        const selecionado = entrada.id === selectedId;
        const { texto, iso } = formatarData(entrada.date);

        return (
          <li key={entrada.id} className="group relative flex gap-3">
            {/* Trilho vertical entre marcadores. Só existe entre itens: depois
                do último ele apontaria para um vazio. */}
            {!ultimo && (
              <span
                aria-hidden="true"
                style={cfg.tracejado ? TRILHO_TRACEJADO : undefined}
                className={cn("absolute left-[11px] top-6 w-0.5", cfg.trilho, dense ? "bottom-1" : "bottom-0")}
              />
            )}

            <span
              className={cn(
                "relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2",
                cfg.marcador,
                selecionado && "ring-2 ring-gold-500/40 ring-offset-2 ring-offset-surface",
              )}
              aria-hidden="true"
            >
              {entrada.icon ?? cfg.icone}
            </span>

            <div
              className={cn(
                /* `relative` limita o alvo estendido do título a este bloco; sem
                   ele o alvo se ancoraria no `li` e engoliria o espaço vazio
                   até a entrada seguinte. */
                "relative min-w-0 flex-1 rounded-md px-2 py-1 -mx-2 transition-colors",
                dense ? "mb-3" : "mb-5",
                onSelect && "group-hover:bg-surface-hover",
                selecionado && "bg-surface-hover",
              )}
            >
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <time
                  dateTime={entrada.dateTime ?? iso}
                  className="text-legend font-semibold uppercase tracking-[0.08em] text-content-tertiary tabular-nums"
                >
                  {texto}
                </time>
                {entrada.actor && (
                  <span className="text-legend text-content-tertiary">· {entrada.actor}</span>
                )}
              </div>

              <div className="mt-0.5 flex flex-wrap items-start gap-x-2 gap-y-1">
                <p className="text-body font-medium leading-snug text-content-primary">
                  {/* O tom precisa chegar a quem não vê a cor do marcador. */}
                  <span className="sr-only">{cfg.rotulo}: </span>
                  {/* Alvo estendido: o botão está no título, mas o pseudo-elemento
                      cobre o item inteiro. É o que permite clicar em qualquer
                      ponto da entrada sem aninhar um botão dentro do outro —
                      aninhamento que é HTML inválido e que quebra o Enter em
                      leitor de tela. O botão de origem sobe de camada com
                      `z-10` para continuar clicável. */}
                  {onSelect ? (
                    <button
                      type="button"
                      onClick={() => onSelect(entrada.id)}
                      aria-current={selecionado ? "true" : undefined}
                      className={cn(
                        "rounded-xs text-left after:absolute after:inset-0 after:content-['']",
                        ANEL_FOCO,
                      )}
                    >
                      {entrada.title}
                    </button>
                  ) : (
                    entrada.title
                  )}
                </p>
                {entrada.meta && <span className="relative z-10">{entrada.meta}</span>}
              </div>

              {entrada.description && (
                <p className="mt-1 text-aux leading-relaxed text-content-secondary">
                  {entrada.description}
                </p>
              )}

              {entrada.source && <Origem source={entrada.source} />}

              {entrada.actions && (
                <div className="relative z-10 mt-2 flex flex-wrap items-center gap-2">
                  {entrada.actions}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Referência à peça de origem.
 *
 * Vira botão quando há para onde ir, e texto quando não há — mas o rótulo é o
 * mesmo nos dois casos, para que a ausência do link não pareça ausência de
 * fonte.
 */
function Origem({ source }: { source: TimelineSource }) {
  const conteudo = (
    <>
      <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="truncate">{source.label}</span>
      {source.pages && <span className="shrink-0 tabular-nums opacity-80">p. {source.pages}</span>}
    </>
  );

  /* `relative z-10` tira a origem de baixo do alvo estendido do item; sem isso
     ela ficaria coberta e o clique iria para a seleção da entrada. */
  const classes = cn(
    "relative z-10 mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full",
    "border border-border-subtle bg-surface-sunken px-2 py-0.5 text-legend text-content-secondary",
  );

  if (!source.onClick) {
    return (
      <span className={classes}>
        <span className="sr-only">Origem: </span>
        {conteudo}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={source.onClick}
      className={cn(classes, "transition-colors hover:border-border-strong hover:text-content-primary", ANEL_FOCO)}
    >
      <span className="sr-only">Abrir a origem: </span>
      {conteudo}
    </button>
  );
}
