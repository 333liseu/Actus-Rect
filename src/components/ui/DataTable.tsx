/**
 * DECISIUM — tabela de alta densidade (§7).
 *
 * Envolve `@tanstack/react-table` numa casca que já resolve o que toda tabela
 * do produto precisa: ordenação, seleção, cabeçalho fixo, esqueleto de carga e
 * estado vazio.
 *
 * Duas decisões estruturais:
 *
 * - **Estado controlável, com queda para interno.** Passar `sorting` /
 *   `rowSelection` põe o pai no comando (o que é necessário para ordenação no
 *   servidor e para seleção que sobrevive à navegação); não passar deixa a
 *   tabela cuidar de si. Sem o segundo modo, todo uso trivial precisaria de
 *   dois `useState` só para listar dados.
 * - **A rolagem mora num contêiner próprio**, com altura máxima explícita, e as
 *   linhas saem de um array intermediário. Não há virtualização hoje e não é
 *   necessária; a estrutura fica pronta para receber um virtualizador sem
 *   mexer no cabeçalho, no rodapé ou na seleção.
 *
 * Acessibilidade: `aria-sort` no cabeçalho ordenável, `aria-selected` na linha,
 * `<caption>` obrigatório (pode ser oculto) e checkbox com rótulo por linha —
 * "selecionar" sem dizer o quê é inútil em leitor de tela.
 */

import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type OnChangeFn,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown, Inbox } from "lucide-react";
import { cn } from "../../lib/utils";
import { EmptyState, Skeleton } from "./Surface";
import { ANEL_FOCO_INTERNO } from "./_estilos";

/* ═══════════════════════════ Checkbox interno ═══════════════════════════ */

/**
 * Caixa de seleção da tabela.
 *
 * Interna ao módulo: o `indeterminate` só existe via propriedade do DOM, não
 * como atributo, e por isso precisa de um ref — detalhe que não vale expor no
 * design system enquanto só a tabela usar.
 */
function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (marcado: boolean) => void;
  /** Nome acessível. Sempre específico: "Selecionar processo 1234-56". */
  label: string;
  disabled?: boolean;
}) {
  return (
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      aria-checked={indeterminate ? "mixed" : checked}
      ref={(el) => {
        if (el) el.indeterminate = indeterminate;
      }}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "h-4 w-4 shrink-0 cursor-pointer rounded-xs border-border-strong accent-navy-700",
        "disabled:cursor-not-allowed disabled:opacity-50 dark:accent-navy-500",
        ANEL_FOCO_INTERNO,
      )}
    />
  );
}

/**
 * Coluna de seleção pronta.
 *
 * Existe para que nenhuma tela precise reimplementar o checkbox do cabeçalho
 * com estado misto — que é onde a acessibilidade costuma quebrar.
 *
 * `descrever` gera o rótulo de cada linha; sem ele todas as caixas se chamariam
 * "Selecionar linha", e um leitor de tela anunciaria trinta vezes a mesma coisa.
 */
export function colunaDeSelecao<T>(descrever: (linha: T) => string): ColumnDef<T> {
  return {
    id: "__selecao",
    size: 40,
    enableSorting: false,
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllRowsSelected()}
        indeterminate={table.getIsSomeRowsSelected()}
        onChange={(marcado) => table.toggleAllRowsSelected(marcado)}
        label="Selecionar todas as linhas"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onChange={(marcado) => row.toggleSelected(marcado)}
        label={descrever(row.original)}
      />
    ),
  };
}

/* ═══════════════════════════════ DataTable ═══════════════════════════════ */

export type TableDensity = "compacta" | "confortavel";

const ALTURAS: Record<TableDensity, string> = {
  compacta: "px-3 py-1.5",
  confortavel: "px-3 py-2.5",
};

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  /** Legenda da tabela. Obrigatória; use `captionHidden` para escondê-la. */
  caption: string;
  captionHidden?: boolean;

  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  /** Ordenação resolvida no servidor: a tabela deixa de reordenar localmente. */
  manualSorting?: boolean;

  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  /** Chave estável da linha. Sem ela a seleção se perde a cada reordenação. */
  getRowId?: (linha: T, indice: number) => string;

  loading?: boolean;
  skeletonRows?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;

  onRowClick?: (linha: T) => void;
  /** Destaca a linha em foco de leitura, independente da seleção por caixa. */
  activeRowId?: string;

  density?: TableDensity;
  stickyHeader?: boolean;
  /** Altura máxima da área rolável. Ex.: "60vh". Sem valor, a página rola. */
  maxHeight?: string;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  caption,
  captionHidden = true,
  sorting: sortingProp,
  onSortingChange,
  manualSorting = false,
  rowSelection: selecaoProp,
  onRowSelectionChange,
  getRowId,
  loading = false,
  skeletonRows = 6,
  emptyTitle = "Nenhum registro",
  emptyDescription,
  emptyAction,
  onRowClick,
  activeRowId,
  density = "confortavel",
  stickyHeader = true,
  maxHeight,
  className,
}: DataTableProps<T>) {
  const [sortingInterno, setSortingInterno] = useState<SortingState>([]);
  const [selecaoInterna, setSelecaoInterna] = useState<RowSelectionState>({});

  const sorting = sortingProp ?? sortingInterno;
  const rowSelection = selecaoProp ?? selecaoInterna;

  /* O padrão do react-table entrega um updater que pode ser função; aplicá-lo
     ao valor corrente aqui é o que permite os dois modos (controlado e interno)
     conviverem sem que o consumidor precise saber disso. */
  const aplicarOrdenacao: OnChangeFn<SortingState> = (atualizador: Updater<SortingState>) => {
    const proximo =
      typeof atualizador === "function" ? atualizador(sorting) : atualizador;
    if (sortingProp === undefined) setSortingInterno(proximo);
    onSortingChange?.(proximo);
  };

  const aplicarSelecao: OnChangeFn<RowSelectionState> = (atualizador: Updater<RowSelectionState>) => {
    const proximo =
      typeof atualizador === "function" ? atualizador(rowSelection) : atualizador;
    if (selecaoProp === undefined) setSelecaoInterna(proximo);
    onRowSelectionChange?.(proximo);
  };

  const table = useReactTable<T>({
    data,
    columns,
    state: { sorting, rowSelection },
    onSortingChange: aplicarOrdenacao,
    onRowSelectionChange: aplicarSelecao,
    manualSorting,
    getRowId,
    enableRowSelection: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: manualSorting ? undefined : getSortedRowModel(),
  });

  /* Ponto de entrada da virtualização: hoje é a lista inteira; amanhã, a fatia
     visível calculada a partir do scroll de `refRolagem`. Nada além desta linha
     precisaria mudar. */
  const linhas: Row<T>[] = table.getRowModel().rows;
  const refRolagem = useRef<HTMLDivElement>(null);

  const colunasVisiveis = table.getVisibleFlatColumns().length;
  const esqueleto = useMemo(
    () => Array.from({ length: skeletonRows }, (_, i) => i),
    [skeletonRows],
  );

  const vazio = !loading && linhas.length === 0;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border-subtle bg-surface",
        className,
      )}
    >
      <div
        ref={refRolagem}
        className="overflow-auto"
        style={maxHeight ? { maxHeight } : undefined}
      >
        <table className="w-full border-collapse text-body">
          <caption className={cn("text-left", captionHidden ? "sr-only" : "px-3 py-2 text-aux text-content-secondary")}>
            {caption}
          </caption>

          <thead
            className={cn(
              "bg-surface-sunken",
              /* z-index resolve a sobreposição com as linhas ao rolar; a borda
                 vai no `th` porque `border` em `thead` fixo não acompanha. */
              stickyHeader && "sticky top-0 z-10",
            )}
          >
            {table.getHeaderGroups().map((grupo) => (
              <tr key={grupo.id}>
                {grupo.headers.map((header) => {
                  const ordenavel = header.column.getCanSort();
                  const direcao = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        !ordenavel
                          ? undefined
                          : direcao === "asc"
                            ? "ascending"
                            : direcao === "desc"
                              ? "descending"
                              : "none"
                      }
                      style={header.column.columnDef.size ? { width: header.column.columnDef.size } : undefined}
                      className={cn(
                        "border-b border-border-subtle text-left align-middle",
                        "text-label font-semibold uppercase tracking-[0.06em] text-content-tertiary",
                        ALTURAS[density],
                        "whitespace-nowrap",
                      )}
                    >
                      {header.isPlaceholder ? null : ordenavel ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            "-mx-1 inline-flex items-center gap-1.5 rounded-xs px-1 py-0.5",
                            "transition-colors hover:text-content-primary",
                            direcao && "text-content-primary",
                            ANEL_FOCO_INTERNO,
                          )}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {direcao === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : direcao === "desc" ? (
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronsUpDown className="h-3.5 w-3.5 opacity-45" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody aria-busy={loading || undefined}>
            {loading &&
              esqueleto.map((i) => (
                <tr key={`esqueleto-${i}`} className="border-b border-border-subtle last:border-0">
                  {Array.from({ length: colunasVisiveis }, (_, c) => (
                    <td key={c} className={ALTURAS[density]}>
                      {/* Larguras alternadas: um bloco uniforme não parece
                          conteúdo, parece um erro de carregamento (§34). */}
                      <Skeleton className={cn("h-4", c === 0 ? "w-2/3" : "w-4/5")} />
                    </td>
                  ))}
                </tr>
              ))}

            {!loading &&
              linhas.map((linha) => {
                const selecionada = linha.getIsSelected();
                const ativa = activeRowId !== undefined && linha.id === activeRowId;
                return (
                  <tr
                    key={linha.id}
                    /* Sem `aria-selected`: só é válido em `role="grid"`, e
                       adotar grid obrigaria ao modelo de navegação por células.
                       Quem carrega o estado de seleção para a tecnologia
                       assistiva é a caixa da linha, que já tem rótulo próprio. */
                    data-selecionada={selecionada || undefined}
                    data-ativa={ativa || undefined}
                    onClick={onRowClick ? () => onRowClick(linha.original) : undefined}
                    /* Linha clicável precisa ser alcançável por teclado. Sem o
                       tabIndex, a única forma de abrir o registro seria o mouse. */
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (evento) => {
                            if (evento.key !== "Enter" && evento.key !== " ") return;
                            evento.preventDefault();
                            onRowClick(linha.original);
                          }
                        : undefined
                    }
                    className={cn(
                      "border-b border-border-subtle transition-colors last:border-0",
                      onRowClick && "cursor-pointer",
                      selecionada
                        ? "bg-gold-100/60 dark:bg-gold-600/10"
                        : "hover:bg-surface-hover",
                      ativa && "bg-surface-active",
                      ANEL_FOCO_INTERNO,
                    )}
                  >
                    {linha.getVisibleCells().map((celula) => (
                      <td
                        key={celula.id}
                        className={cn("align-middle text-content-primary", ALTURAS[density])}
                      >
                        {flexRender(celula.column.columnDef.cell, celula.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })}
          </tbody>
        </table>

        {vazio && (
          <EmptyState
            icon={<Inbox className="h-8 w-8" aria-hidden="true" />}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
            className="border-0 bg-transparent"
          />
        )}
      </div>
    </div>
  );
}

/** Resumo da seleção, para a barra de ações em massa acima da tabela. */
export function SelectionSummary({
  count,
  total,
  onClear,
  children,
  className,
}: {
  count: number;
  total: number;
  onClear: () => void;
  /** Ações em massa. */
  children?: ReactNode;
  className?: string;
}) {
  if (count === 0) return null;
  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-lg border border-border-accent",
        "bg-gold-100 px-4 py-2.5 text-aux dark:bg-gold-600/12",
        className,
      )}
    >
      <span className="font-medium text-content-primary">
        {count} de {total} {count === 1 ? "selecionado" : "selecionados"}
      </span>
      <button
        type="button"
        onClick={onClear}
        className={cn(
          "rounded-xs text-content-secondary underline underline-offset-2 hover:text-content-primary",
          ANEL_FOCO_INTERNO,
        )}
      >
        Limpar seleção
      </button>
      {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
    </div>
  );
}
