/**
 * DECISIUM — Button (§7).
 *
 * Todos os estados exigidos: default, hover, focus, active, disabled, loading.
 *
 * Duas decisões deliberadas:
 *
 * - `loading` mantém o rótulo no lugar e sobrepõe o indicador, em vez de trocar
 *   o texto por "Carregando...". O botão não muda de largura, a interface não
 *   salta, e quem usa continua sabendo o que apertou.
 * - `disabled` fica verdadeiramente desabilitado durante o carregamento, para
 *   que um duplo clique não dispare duas aprovações. Em fluxo judicial, ação
 *   repetida é problema real.
 */

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "accent" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  /** Ocupa toda a largura do contêiner. */
  block?: boolean;
}

const VARIANTES: Record<ButtonVariant, string> = {
  primary:
    "bg-navy-900 text-white shadow-sm hover:bg-navy-800 active:bg-navy-950 " +
    "dark:bg-navy-700 dark:hover:bg-navy-600",
  secondary:
    "bg-surface text-content-primary border border-border-default shadow-xs " +
    "hover:bg-surface-hover hover:border-border-strong active:bg-surface-active",
  ghost:
    "text-content-secondary hover:text-content-primary hover:bg-surface-hover " +
    "active:bg-surface-active",
  /* Dourado marca aprovação e identidade. §5 proíbe usá-lo em bloco grande —
     por isso existe só como ação pontual, nunca como botão padrão. */
  accent: "bg-gold-600 text-white shadow-sm hover:bg-gold-700 active:bg-gold-700",
  danger: "bg-danger-600 text-white shadow-sm hover:bg-danger-500 active:bg-danger-600",
};

const TAMANHOS: Record<ButtonSize, string> = {
  sm: "h-8 px-3 gap-1.5 text-label rounded-sm",
  md: "h-10 px-4 gap-2 text-body rounded-md",
  lg: "h-12 px-6 gap-2.5 text-subtitle rounded-md",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "secondary",
    size = "md",
    loading = false,
    iconLeft,
    iconRight,
    block = false,
    disabled,
    className,
    children,
    ...rest
  },
  ref,
) {
  const inativo = disabled || loading;
  return (
    <button
      ref={ref}
      disabled={inativo}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex items-center justify-center font-semibold whitespace-nowrap",
        "transition-colors duration-150 select-none",
        "disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none",
        VARIANTES[variant],
        TAMANHOS[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {/* O conteúdo desaparece mas ocupa o mesmo espaço: sem salto de layout. */}
      <span className={cn("inline-flex items-center gap-inherit", loading && "invisible")}>
        {iconLeft}
        {children}
        {iconRight}
      </span>
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span className="sr-only">Processando</span>
        </span>
      )}
    </button>
  );
});

/** Botão só de ícone. `label` é obrigatório — vira o nome acessível (§30). */
export interface IconButtonProps extends Omit<ButtonProps, "children" | "iconLeft" | "iconRight" | "block"> {
  icon: ReactNode;
  label: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, label, size = "md", variant = "ghost", className, ...rest },
  ref,
) {
  const quadrado = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  return (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      aria-label={label}
      title={label}
      className={cn("px-0", quadrado, className)}
      {...rest}
    >
      {icon}
    </Button>
  );
});
