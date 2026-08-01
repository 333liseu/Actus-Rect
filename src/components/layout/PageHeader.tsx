/**
 * DECISIUM — cabeçalho contextual (§8.3).
 *
 * Cinco informações em duas linhas: onde estou (trilha), o que é esta tela
 * (nome), sobre o quê (contexto), em que pé está (situação) e o que posso fazer
 * (ações).
 *
 * O cabeçalho é deliberadamente baixo. Um cabeçalho alto rouba a altura útil de
 * telas que são feitas para leitura longa de autos, e o nome da página não é a
 * informação mais importante da tela — o conteúdo é. Daí o título em 24px e não
 * em display, e a trilha em 11px acima dele.
 *
 * Fica grudado no topo do contêiner de rolagem: em página longa, as ações
 * principais continuam ao alcance sem voltar ao começo.
 */

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";

export interface EloTrilha {
  rotulo: string;
  /** Sem `para`, o elo é apenas texto — é o caso do último. */
  para?: string;
}

export interface PageHeaderProps {
  trilha?: EloTrilha[];
  titulo: string;
  /** Ex.: número do processo, partes, classe. Fica ao lado do título. */
  contexto?: ReactNode;
  /** Situação da tela: StatusPill, Badge, indicador de confiança. */
  status?: ReactNode;
  /** Ações principais. Máximo de duas em destaque — o resto vai para um menu. */
  acoes?: ReactNode;
  className?: string;
}

export function Breadcrumb({ elos }: { elos: EloTrilha[] }) {
  return (
    <nav aria-label="Trilha de navegação">
      <ol className="flex flex-wrap items-center gap-1 text-legend text-content-tertiary">
        {elos.map((elo, i) => {
          const ultimo = i === elos.length - 1;
          return (
            <li key={`${elo.rotulo}-${i}`} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />}
              {elo.para && !ultimo ? (
                <Link
                  to={elo.para}
                  className="rounded-xs transition-colors hover:text-content-secondary hover:underline"
                >
                  {elo.rotulo}
                </Link>
              ) : (
                <span aria-current={ultimo ? "page" : undefined} className={cn(ultimo && "text-content-secondary")}>
                  {elo.rotulo}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PageHeader({ trilha, titulo, contexto, status, acoes, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 border-b border-border-subtle bg-surface/95 backdrop-blur-sm",
        "px-5 py-3 sm:px-7",
        className,
      )}
    >
      {trilha && trilha.length > 0 && <Breadcrumb elos={trilha} />}

      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="truncate text-page font-semibold tracking-tight text-content-primary">
            {titulo}
          </h1>
          {contexto && (
            <span className="min-w-0 truncate text-aux text-content-secondary">{contexto}</span>
          )}
          {status && <span className="shrink-0">{status}</span>}
        </div>

        {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
      </div>
    </header>
  );
}
