import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import {
  BookMarked,
  CheckCircle2,
  Download,
  FileText,
  Grid3x3,
  Printer,
  ScrollText,
  ShieldCheck,
  Circle,
} from "lucide-react";
import { useAppStore } from "../../store";
import { api } from "../../api/client";
import { PHASES, FACT_TYPE_META, statusMeta } from "../../lib/domain/phases";
import { EmptyState } from "../../components/EmptyState";

function safeParse<T = any>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export default function InteractiveReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeCase } = useAppStore();
  const [active, setActive] = useState<number>(1);

  const phases = useMemo(() => {
    return PHASES.map((meta) => {
      const out = activeCase?.phaseOutputs?.find((p) => p.phaseNumber === meta.number);
      return {
        meta,
        exec: safeParse(out?.executivePanelJson),
        tech: safeParse(out?.technicalRecordJson),
        rawText: out?.rawText ?? null,
        approved: !!out?.approved,
        updatedAt: out?.updatedAt,
      };
    });
  }, [activeCase]);

  if (!activeCase || activeCase.id !== id) {
    return (
      <div className="p-12">
        <EmptyState icon={<BookMarked />} title="Carregando o relatório" />
      </div>
    );
  }

  const selected = phases.find((p) => p.meta.number === active) ?? phases[0];

  return (
    <div className="flex h-full">
      <aside className="w-[300px] bg-white border-r border-slate-200 p-6 flex-shrink-0 overflow-y-auto custom-scrollbar ar-no-print">
        <p className="ar-kicker">Relatório interativo</p>
        <h2 className="text-xl font-serif font-black text-slate-900 tracking-tight mt-1">
          {activeCase.plaintiff} × {activeCase.defendant}
        </h2>
        <p className="text-xs text-slate-500 mt-1 truncate">{activeCase.processNumber}</p>

        <nav className="mt-6 space-y-1">
          {phases.map((p) => {
            const isActive = p.meta.number === active;
            const hasData = !!p.exec || !!p.tech || !!p.rawText;
            return (
              <button
                type="button"
                key={p.meta.number}
                onClick={() => setActive(p.meta.number)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors text-left ${
                  isActive ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {iconFor(p.meta.number)}
                <span className="flex-1">
                  <span className="block">{p.meta.subtitle}</span>
                  <span className={`block text-[11px] font-normal ${isActive ? "text-slate-300" : "text-slate-400"}`}>
                    {p.meta.label}
                  </span>
                </span>
                {p.approved ? (
                  <CheckCircle2 size={14} className={isActive ? "text-emerald-300" : "text-emerald-500"} />
                ) : hasData ? (
                  <Circle size={10} className={isActive ? "text-slate-300" : "text-slate-400"} />
                ) : (
                  <span className="text-[10px] text-slate-400">—</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-8 space-y-2">
          <a
            href={api.reportDownloadUrl(activeCase.id)}
            target="_blank"
            rel="noreferrer"
            className="ar-btn-secondary w-full"
          >
            <Download size={14} /> Baixar relatório
          </a>
          <button type="button" onClick={() => window.print()} className="ar-btn-secondary w-full">
            <Printer size={14} /> Imprimir
          </button>
          <button
            type="button"
            onClick={() => navigate(`/case/${activeCase.id}/overview`)}
            className="ar-btn-ghost w-full"
          >
            Voltar ao processo
          </button>
        </div>
      </aside>

      <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50">
        <motion.section
          key={active}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto p-10 space-y-6"
        >
          <header className="border-b border-slate-200 pb-5">
            <p className="ar-kicker">{selected.meta.subtitle}</p>
            <h1 className="text-3xl md:text-4xl font-serif font-black text-slate-900 tracking-tight mt-1">
              {selected.meta.label}
            </h1>
            <p className="text-slate-500 mt-1">{selected.meta.tagline}</p>
            {selected.updatedAt && (
              <p className="text-[11px] text-slate-400 mt-2 font-mono">
                Atualizado em {new Date(selected.updatedAt).toLocaleString("pt-BR")}
              </p>
            )}
          </header>

          {!selected.exec && !selected.tech && !selected.rawText ? (
            <EmptyState
              icon={<FileText />}
              title="Esta fase ainda não foi executada"
              description="O relatório só mostra o que já foi gerado. Abra a fase e execute-a para que o conteúdo apareça aqui."
              action={
                <button
                  type="button"
                  onClick={() => navigate(`/case/${activeCase.id}/${selected.meta.routeSegment}`.replace(/\/$/, ""))}
                  className="ar-btn-primary"
                >
                  Abrir a fase
                </button>
              }
            />
          ) : (
            <PhaseBody phase={selected.meta.number} exec={selected.exec} tech={selected.tech} rawText={selected.rawText} />
          )}
        </motion.section>
      </div>
    </div>
  );
}

function iconFor(n: number) {
  if (n === 1) return <ShieldCheck size={14} />;
  if (n === 2) return <Grid3x3 size={14} />;
  if (n === 3) return <ScrollText size={14} />;
  if (n === 4) return <ShieldCheck size={14} />;
  return <Printer size={14} />;
}

function PhaseBody({
  phase,
  exec,
  tech,
  rawText,
}: {
  phase: number;
  exec: any;
  tech: any;
  rawText: string | null;
}) {
  if (phase === 1) return <Phase1Body exec={exec} tech={tech} />;
  if (phase === 2) return <Phase2Body exec={exec} tech={tech} />;
  if (phase === 3) return <Phase3Body rawText={rawText} />;
  if (phase === 4) return <Phase4Body exec={exec} tech={tech} />;
  if (phase === 5) return <Phase5Body exec={exec} tech={tech} />;
  return null;
}

function Phase1Body({ exec, tech }: { exec: any; tech: any }) {
  return (
    <div className="space-y-5">
      <Block title="Resumo executivo">
        <Info label="Classificação" value={exec?.classification} />
        <Info label="Risco" value={exec?.riskLevel} />
        <Info label="Maturidade" value={exec?.maturityLevel} />
        <Info label="Pode avançar" value={exec?.canAdvance ? "Sim" : "Não"} />
      </Block>
      <Block title="Razão central">
        <p className="text-sm text-slate-700 leading-relaxed">{exec?.centralReason}</p>
      </Block>
      {tech?.mapaControversia?.length > 0 && (
        <Block title="Mapa de controvérsia">
          <ul className="space-y-2">
            {tech.mapaControversia.map((c: any, i: number) => {
              const typeMeta = FACT_TYPE_META[(c.tipo ?? "alegacao") as keyof typeof FACT_TYPE_META] ?? FACT_TYPE_META.alegacao;
              const status = statusMeta(String(c.status ?? ""));
              return (
                <li key={i} className="border border-slate-100 rounded-lg p-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <p className="text-sm font-semibold text-slate-800">{c.fato}</p>
                    <div className="flex items-center gap-2">
                      <span className={`ar-badge ${typeMeta.chip}`}>{typeMeta.label}</span>
                      <span className={`ar-badge ${status.chip}`}>{status.label}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 font-mono">Fonte: {c.fonte || "—"} · Confiança: {c.confianca ?? 0}%</p>
                </li>
              );
            })}
          </ul>
        </Block>
      )}
      {tech?.insight && (
        <Block title="Leitura técnica">
          <p className="text-sm text-slate-700 leading-relaxed">{tech.insight}</p>
        </Block>
      )}
    </div>
  );
}

function Phase2Body({ exec, tech }: { exec: any; tech: any }) {
  return (
    <div className="space-y-5">
      <Block title="Dispositivo proposto">
        <p className="font-serif italic text-lg text-slate-900 leading-relaxed">"{tech?.dispositivo}"</p>
      </Block>
      {tech?.preliminares?.length > 0 && (
        <Block title="Preliminares">
          <ul className="space-y-2">
            {tech.preliminares.map((p: any, i: number) => (
              <li key={i} className="border border-slate-100 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">{p.tema}</span>
                  <span className="ar-badge bg-slate-100 text-slate-700 border-slate-200">{p.status}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{p.fundamento}</p>
              </li>
            ))}
          </ul>
        </Block>
      )}
      {tech?.merito?.length > 0 && (
        <Block title="Mérito">
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            {tech.merito.map((m: string, i: number) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </Block>
      )}
      {exec?.recommendation && (
        <Block title="Recomendação">
          <p className="text-sm text-slate-700 leading-relaxed">{exec.recommendation}</p>
        </Block>
      )}
    </div>
  );
}

function Phase3Body({ rawText }: { rawText: string | null }) {
  if (!rawText) return <p className="text-sm text-slate-500">A minuta ainda não foi redigida.</p>;
  return (
    <div className="ar-paper rounded-2xl p-10 md:p-14">
      <pre className="whitespace-pre-wrap font-serif text-[15px] leading-[1.85] text-slate-900 text-justify">{rawText}</pre>
    </div>
  );
}

function Phase4Body({ exec, tech }: { exec: any; tech: any }) {
  return (
    <div className="space-y-5">
      {tech?.checklist && (
        <Block title="Conferência da minuta">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Info label="Omissões" value={tech.checklist.omissoes} />
            <Info label="Contradições" value={tech.checklist.contradicoes} />
            <Info label="Obscuridades" value={tech.checklist.obscuridades} />
            <Info label="Risco recursal" value={tech.checklist.riscoRecursal} />
          </div>
        </Block>
      )}
      {tech?.achados?.length > 0 && (
        <Block title="Pontos identificados">
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            {tech.achados.map((a: string, i: number) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </Block>
      )}
      {tech?.recomendacoes?.length > 0 && (
        <Block title="Recomendações">
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            {tech.recomendacoes.map((r: string, i: number) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </Block>
      )}
      {exec?.recommendation && (
        <Block title="Parecer executivo">
          <p className="text-sm text-slate-700 leading-relaxed">{exec.recommendation}</p>
        </Block>
      )}
    </div>
  );
}

function Phase5Body({ exec, tech }: { exec: any; tech: any }) {
  return (
    <div className="space-y-5">
      {tech?.titulo && (
        <Block title="Título">
          <p className="font-serif font-bold text-xl text-slate-900">{tech.titulo}</p>
        </Block>
      )}
      {tech?.ementa && (
        <Block title="Ementa">
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{tech.ementa}</p>
        </Block>
      )}
      {tech?.palavrasChave?.length > 0 && (
        <Block title="Palavras-chave">
          <div className="flex flex-wrap gap-2">
            {tech.palavrasChave.map((k: string, i: number) => (
              <span key={i} className="ar-badge bg-[#f7f4ee] text-[#7f5f2a] border-[#a78244]/30">
                {k}
              </span>
            ))}
          </div>
        </Block>
      )}
      {tech?.parecerFinal && (
        <Block title="Parecer final">
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{tech.parecerFinal}</p>
        </Block>
      )}
      {exec?.recommendation && (
        <Block title="Recomendação executiva">
          <p className="text-sm text-slate-700 leading-relaxed">{exec.recommendation}</p>
        </Block>
      )}
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="ar-surface p-6">
      <h3 className="ar-kicker mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-none last:pb-0">
      <span className="ar-kicker">{label}</span>
      <span className="text-sm font-semibold text-slate-800 text-right">{value ?? "—"}</span>
    </div>
  );
}
