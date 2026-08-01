/**
 * DECISIUM — superfícies e contêineres (§7).
 *
 * Card, CardHeader, Section, EmptyState e Skeleton.
 *
 * A hierarquia visual é feita por **borda e fundo**, não por sombra pesada. É
 * o que separa uma interface institucional de um painel administrativo: o
 * conteúdo se organiza por alinhamento e espaço, não por profundidade.
 */

import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

/* ─────────────────────────── Card ─────────────────────────── */

export function Card({
  children,
  className,
  padded = true,
  interactive = false,
  selected = false,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  /** Reage ao ponteiro. Use apenas quando o cartão inteiro for clicável. */
  interactive?: boolean;
  selected?: boolean;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-surface transition-colors",
        selected
          ? "border-border-accent ring-1 ring-gold-500/30"
          : "border-border-subtle",
        interactive && "cursor-pointer hover:border-border-strong hover:bg-surface-hover",
        padded && "p-5",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  actions,
  icon,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && <span className="mt-0.5 shrink-0 text-content-tertiary">{icon}</span>}
        <div className="min-w-0">
          <h3 className="text-section font-semibold text-content-primary">{title}</h3>
          {description && (
            <p className="mt-1 text-aux text-content-secondary">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ─────────────────────────── Section ─────────────────────────── */

/** Bloco de uma página, com título opcional e espaçamento padronizado. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-4", className)}>
      {(title || actions) && (
        <div className="flex items-end justify-between gap-4">
          <div>
            {title && (
              <h2 className="text-page font-semibold tracking-tight text-content-primary">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 text-body text-content-secondary">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/* ─────────────────────────── EmptyState ─────────────────────────── */

/**
 * §32: estado vazio útil, nunca infantil.
 *
 * A regra do texto é dizer o que não há e qual é a próxima ação — sem pedir
 * desculpa, sem ilustração decorativa e sem exclamação.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed",
        "border-border-default bg-surface-sunken px-6 py-14 text-center",
        className,
      )}
    >
      {icon && <div className="mb-3 text-content-disabled">{icon}</div>}
      <p className="text-subtitle font-medium text-content-primary">{title}</p>
      {description && (
        <p className="mt-1.5 max-w-md text-body text-content-secondary">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ─────────────────────────── Skeleton ─────────────────────────── */

/**
 * §34: esqueleto em vez de giro indefinido.
 *
 * O esqueleto deve ter a forma do conteúdo que vai chegar — assim a página não
 * salta quando ele chega, e quem espera já entende o que vem.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-surface-active", className)}
      aria-hidden="true"
    />
  );
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn("h-3.5", i === lines - 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}
