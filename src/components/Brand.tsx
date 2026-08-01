/**
 * DECISIUM — marca.
 *
 * O monograma reproduz o conceito da identidade: a letra D, o pilar da Justiça
 * (fundamentação e solidez) e a balança (equilíbrio e imparcialidade).
 *
 * É desenhado em SVG, não importado como imagem, por três motivos: acompanha a
 * cor do tema sem exportar variantes, permanece nítido em qualquer densidade de
 * tela, e serve tanto ao favicon quanto à sidebar sem arquivo extra.
 *
 * §3 pede moderação: a marca aparece na barra lateral, no login e na exportação.
 * Não deve se repetir dentro das telas de trabalho.
 */

export type BrandTone = "dark" | "light";

interface MarkProps {
  size?: number;
  /** `dark` = marca escura sobre fundo claro. `light` = o inverso. */
  tone?: BrandTone;
  /** Fundo arredondado, como no ícone de aplicação. */
  boxed?: boolean;
  className?: string;
}

export function BrandMark({ size = 40, tone = "dark", boxed = false, className }: MarkProps) {
  const letra = tone === "dark" ? "var(--color-navy-900)" : "#ffffff";
  const ouro = tone === "dark" ? "var(--color-gold-600)" : "var(--color-gold-400)";

  const svg = (
    <svg
      width={boxed ? size * 0.66 : size}
      height={boxed ? size * 0.66 : size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="DECISIUM"
      className={boxed ? undefined : className}
    >
      {/* Letra D, com contraforma aberta */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15 5h17c14.912 0 27 12.088 27 27S46.912 59 32 59H15V5zm10.5 9.5v35H32c9.665 0 17.5-7.835 17.5-17.5S41.665 14.5 32 14.5h-6.5z"
        fill={letra}
      />
      {/* Pilar: capitel, haste e base */}
      <g fill={ouro}>
        <rect x="16.5" y="14.5" width="13" height="3.4" rx="0.9" />
        <rect x="21.2" y="17.9" width="3.6" height="28.4" rx="0.7" />
        <rect x="17.5" y="46.3" width="11" height="2.9" rx="0.9" />
        {/* Travessão da balança */}
        <rect x="6" y="21.2" width="34" height="2.2" rx="1.1" />
        {/* Pratos */}
        <path d="M3.4 25.4h11.2L9 33.2 3.4 25.4z" />
        <path d="M31.4 25.4h11.2L37 33.2l-5.6-7.8z" />
      </g>
    </svg>
  );

  if (!boxed) return svg;

  return (
    <div
      className={`flex items-center justify-center shrink-0 ${className ?? ""}`}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: tone === "dark" ? "#ffffff" : "var(--color-navy-900)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      {svg}
    </div>
  );
}

export function BrandWordmark({ tone = "dark", size = 22 }: { tone?: BrandTone; size?: number }) {
  return (
    <span
      className="select-none font-serif"
      style={{
        color: tone === "dark" ? "var(--color-navy-900)" : "#ffffff",
        fontWeight: 700,
        fontSize: size,
        letterSpacing: "0.14em",
        lineHeight: 1,
      }}
    >
      DECISIUM
    </span>
  );
}

interface LockupProps {
  size?: number;
  tone?: BrandTone;
  /** Exibe a assinatura "Inteligência para Decisões Judiciais". */
  assinatura?: boolean;
  className?: string;
}

export function BrandLockup({ size = 38, tone = "dark", assinatura = true, className }: LockupProps) {
  return (
    <div className={`flex items-center gap-3 ${className ?? ""}`}>
      <BrandMark size={size} tone={tone} />
      <div className="flex flex-col gap-1">
        <BrandWordmark tone={tone} size={size * 0.52} />
        {assinatura && (
          <>
            {/* Filete dourado com losango central, como no manual da marca */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span
                className="h-px flex-1"
                style={{ background: tone === "dark" ? "var(--color-gold-400)" : "var(--color-gold-500)" }}
              />
              <span
                style={{
                  width: 4,
                  height: 4,
                  transform: "rotate(45deg)",
                  background: tone === "dark" ? "var(--color-gold-600)" : "var(--color-gold-400)",
                }}
              />
              <span
                className="h-px flex-1"
                style={{ background: tone === "dark" ? "var(--color-gold-400)" : "var(--color-gold-500)" }}
              />
            </div>
            <span
              className="uppercase tracking-[0.16em] whitespace-nowrap"
              style={{
                fontSize: Math.max(7.5, size * 0.2),
                color: tone === "dark" ? "var(--content-tertiary)" : "rgb(255 255 255 / 0.62)",
                fontWeight: 500,
              }}
            >
              Inteligência para Decisões Judiciais
            </span>
          </>
        )}
      </div>
    </div>
  );
}
