/**
 * DECISIUM — campos de formulário (§7, §30, §33).
 *
 * Field embrulha qualquer controle e cuida do que costuma ser esquecido:
 * associação entre label e campo, texto de apoio, mensagem de erro anunciada
 * por leitor de tela, e marcação de obrigatoriedade que não dependa só do
 * asterisco.
 *
 * O erro fica **abaixo** do campo e com ícone, nunca só com borda vermelha —
 * borda colorida sozinha não é percebida por quem não distingue as cores, e
 * some na impressão.
 */

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "../../lib/utils";

const BASE_CONTROLE =
  "w-full rounded-md border bg-surface text-body text-content-primary " +
  "placeholder:text-content-tertiary transition-colors outline-none " +
  "disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-surface-hover";

const NORMAL =
  "border-border-default focus:border-border-accent focus:ring-3 focus:ring-gold-500/18";
const COM_ERRO =
  "border-danger-500 focus:border-danger-600 focus:ring-3 focus:ring-danger-500/18";

export interface FieldProps {
  label: string;
  /** Esconde o rótulo visualmente, mantendo-o para leitores de tela. */
  labelOculto?: boolean;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}

export function Field({
  label,
  labelOculto = false,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  const id = useId();
  const idHint = hint ? `${id}-hint` : undefined;
  const idErro = error ? `${id}-erro` : undefined;
  const describedBy = [idHint, idErro].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={id}
        className={cn(
          "block text-label font-medium text-content-secondary",
          labelOculto && "sr-only",
        )}
      >
        {label}
        {required && (
          <span className="ml-1 text-danger-500" aria-hidden="true">
            *
          </span>
        )}
        {required && <span className="sr-only"> (obrigatório)</span>}
      </label>

      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}

      {hint && !error && (
        <p id={idHint} className="text-legend text-content-tertiary">
          {hint}
        </p>
      )}
      {error && (
        <p id={idErro} role="alert" className="flex items-start gap-1.5 text-legend text-danger-600">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={cn(BASE_CONTROLE, "h-10 px-3", invalid ? COM_ERRO : NORMAL, className)}
        {...rest}
      />
    );
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, rows = 4, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(BASE_CONTROLE, "resize-y px-3 py-2.5", invalid ? COM_ERRO : NORMAL, className)}
      {...rest}
    />
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }
>(function Select({ className, invalid, children, ...rest }, ref) {
  return (
    <select
      ref={ref}
      className={cn(BASE_CONTROLE, "h-10 px-3 pr-8", invalid ? COM_ERRO : NORMAL, className)}
      {...rest}
    >
      {children}
    </select>
  );
});
