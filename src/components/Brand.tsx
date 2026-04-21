import { motion } from "motion/react";

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <div
      className="relative rounded-lg flex items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        background: "linear-gradient(145deg, #0b1220 0%, #1b2438 100%)",
        boxShadow: "inset 0 0 0 1px rgba(167, 130, 68, 0.35), 0 6px 16px -6px rgba(11, 18, 32, 0.55)",
      }}
    >
      <motion.span
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{
          fontFamily: "Playfair Display, serif",
          color: "#d9bf8e",
          fontWeight: 900,
          fontSize: size * 0.55,
          lineHeight: 1,
        }}
      >
        A
      </motion.span>
      <span
        className="absolute bottom-0.5 right-1"
        style={{ width: 4, height: 4, borderRadius: 999, background: "#a78244" }}
      />
    </div>
  );
}

export function BrandWordmark({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const primary = tone === "dark" ? "#0b1220" : "#f7f4ee";
  const accent = tone === "dark" ? "#a78244" : "#d9bf8e";
  return (
    <span className="inline-flex items-baseline gap-1 select-none" style={{ fontFamily: "Playfair Display, serif" }}>
      <span style={{ color: primary, fontWeight: 900, letterSpacing: "-0.02em", fontSize: 22 }}>Actus</span>
      <span style={{ color: accent, fontWeight: 900, letterSpacing: "-0.02em", fontSize: 22 }}>Rect</span>
    </span>
  );
}

export function BrandLockup({ size = 40, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  const sub = tone === "dark" ? "text-slate-400" : "text-slate-300";
  return (
    <div className="flex items-center gap-3">
      <BrandMark size={size} />
      <div className="flex flex-col leading-tight">
        <BrandWordmark tone={tone} />
        <span className={`text-[9px] font-semibold uppercase tracking-[0.25em] ${sub}`}>Auditoria probatória</span>
      </div>
    </div>
  );
}
