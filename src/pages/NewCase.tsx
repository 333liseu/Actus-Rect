import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowRight, FilePlus2, Trash2, Upload, Zap, UserRound } from "lucide-react";
import { api } from "../api/client";
import { useAppStore } from "../store";
import { Spinner } from "../components/Spinner";

const schema = z.object({
  processNumber: z.string().min(1, "Informe o número do processo"),
  court: z.string().min(1, "Informe a vara"),
  district: z.string().min(1, "Informe a comarca"),
  caseClass: z.string().min(1, "Informe a classe processual"),
  plaintiff: z.string().min(1, "Informe a parte autora"),
  defendant: z.string().min(1, "Informe a parte ré"),
  caseValue: z.string().optional(),
  summary: z.string().optional(),
  mode: z.enum(["automatic", "copilot"]).default("copilot"),
});

type FormValues = z.infer<typeof schema>;

interface PendingFile {
  name: string;
  type: string;
  size: number;
  mimeType: string;
}

export default function NewCasePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<PendingFile[]>([]);
  const { pushToast } = useAppStore();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      caseClass: "Ação de Cobrança",
      mode: "copilot",
    },
  });

  const mode = watch("mode");

  const handleFilePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const list = event.target.files ? Array.from(event.target.files) : [];
    if (!list.length) return;
    setFiles((prev) => [
      ...prev,
      ...list.map((f) => ({
        name: f.name,
        type: classifyFile(f.name),
        size: f.size,
        mimeType: f.type || "application/octet-stream",
      })),
    ]);
    event.target.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const setFileType = (index: number, type: string) => {
    setFiles((prev) => prev.map((f, i) => (i === index ? { ...f, type } : f)));
  };

  const onSubmit = async (data: FormValues) => {
    setLoading(true);
    try {
      const created = await api.createCase(data);
      for (const f of files) {
        await api.addFile(created.id, {
          name: f.name,
          type: f.type,
          path: `uploads/${created.id}/${f.name}`,
          mimeType: f.mimeType,
          size: f.size,
        });
      }
      pushToast({
        tone: "success",
        title: "Processo cadastrado",
        message: "Já é possível iniciar a análise do processo.",
      });
      navigate(`/case/${created.id}/overview`);
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível cadastrar o processo",
        message:
          e?.message ??
          "Nada foi gravado. Confira os dados informados e tente novamente; se persistir, verifique se o servidor está no ar.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <p className="ar-kicker">Cadastro de processo</p>
        <h1 className="text-3xl md:text-4xl font-serif font-black text-slate-900 tracking-tight mt-2">
          Novo processo
        </h1>
        <p className="text-slate-500 mt-2 max-w-2xl">
          Registre os dados do processo, relacione os documentos e escolha o modo de trabalho. O percurso começa pela Fase 1 — Análise do processo.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <section className="ar-surface p-6 space-y-6">
          <Legend icon={<UserRound size={16} />} title="Identificação do processo" />
          <div className="grid md:grid-cols-2 gap-5">
            <Field label="Número do processo" error={errors.processNumber?.message}>
              <input {...register("processNumber")} placeholder="0000000-00.0000.0.00.0000" className="ar-input font-mono" />
            </Field>
            <Field label="Classe processual" error={errors.caseClass?.message}>
              <input {...register("caseClass")} className="ar-input" />
            </Field>
            <Field label="Vara / Juízo" error={errors.court?.message}>
              <input {...register("court")} placeholder="3ª Vara Cível" className="ar-input" />
            </Field>
            <Field label="Comarca" error={errors.district?.message}>
              <input {...register("district")} placeholder="Rio de Janeiro" className="ar-input" />
            </Field>
            <Field label="Autor(a)" error={errors.plaintiff?.message}>
              <input {...register("plaintiff")} className="ar-input" />
            </Field>
            <Field label="Réu(é)" error={errors.defendant?.message}>
              <input {...register("defendant")} className="ar-input" />
            </Field>
            <Field label="Valor da causa">
              <input {...register("caseValue")} placeholder="R$ 0,00" className="ar-input" />
            </Field>
          </div>

          <Field label="Síntese do caso (opcional)">
            <textarea
              {...register("summary")}
              rows={3}
              className="ar-input resize-none"
              placeholder="Breve descrição dos pedidos, controvérsias e estado atual dos autos."
            />
          </Field>
        </section>

        <section className="ar-surface p-6 space-y-4">
          <Legend icon={<Zap size={16} />} title="Modo de trabalho" />
          <div className="grid md:grid-cols-2 gap-4">
            <ModeCard
              selected={mode === "automatic"}
              onClick={() => setValue("mode", "automatic", { shouldDirty: true })}
              title="Automático"
              description="O DECISIUM percorre as cinco etapas em sequência e entrega o relatório consolidado ao final."
            />
            <ModeCard
              selected={mode === "copilot"}
              onClick={() => setValue("mode", "copilot", { shouldDirty: true })}
              title="Copilotado"
              description="Uma etapa por vez, com conferência do gabinete e aprovação antes de avançar para a seguinte."
            />
          </div>
        </section>

        <section className="ar-surface p-6 space-y-4">
          <Legend icon={<FilePlus2 size={16} />} title="Documentos do processo" />
          <p className="text-sm text-slate-500">
            Relacione os arquivos que compõem o processo — autos, contrato, comprovantes, sentença publicada. Nesta
            etapa fica registrado apenas o nome e o tipo de cada um; os arquivos em si podem ser anexados depois, na
            página do processo.
          </p>

          <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-slate-200 rounded-xl p-8 text-center cursor-pointer hover:border-[#a78244] transition-colors bg-slate-50/50">
            <Upload size={22} className="text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">Selecione os arquivos do processo</span>
            <span className="text-xs text-slate-500">PDF, DOCX, XLSX e imagens. Cada arquivo entra na relação de documentos do processo.</span>
            <input type="file" multiple onChange={handleFilePick} className="hidden" />
          </label>

          {files.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
              {files.map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <FilePlus2 size={14} className="text-slate-400" />
                  <span className="text-sm font-medium text-slate-800 truncate flex-1">{f.name}</span>
                  <select
                    value={f.type}
                    onChange={(e) => setFileType(i, e.target.value)}
                    className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-md px-2 py-1"
                  >
                    <option value="autos">Autos</option>
                    <option value="anexo">Anexo</option>
                    <option value="contrato">Contrato</option>
                    <option value="sentenca_publicada">Sentença publicada</option>
                    <option value="minuta">Minuta</option>
                  </select>
                  <span className="text-[10px] font-mono text-slate-400">{(f.size / 1024).toFixed(1)} KB</span>
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    className="ar-btn-ghost text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                    title="Remover"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex justify-between items-center pt-2">
          <button type="button" onClick={() => navigate(-1)} className="ar-btn-ghost">
            Cancelar
          </button>
          <button type="submit" disabled={loading} className="ar-btn-primary">
            {loading ? <Spinner /> : <Upload size={14} />}
            {loading ? "Cadastrando…" : "Cadastrar e abrir o processo"}
            <ArrowRight size={14} />
          </button>
        </div>
      </form>
    </div>
  );
}

function Legend({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">{icon}</span>
      <h2 className="font-bold text-slate-800 tracking-tight">{title}</h2>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="ar-kicker">{label}</span>
      {children}
      {error && <span className="text-[11px] text-rose-600 font-semibold">{error}</span>}
    </label>
  );
}

function ModeCard({
  selected,
  onClick,
  title,
  description,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left p-5 rounded-xl border transition-all ${
        selected
          ? "bg-[#0b1220] text-slate-100 border-[#0b1220] shadow-lg"
          : "bg-white text-slate-800 border-slate-200 hover:border-slate-300"
      }`}
    >
      <p className={`ar-kicker ${selected ? "text-slate-400" : "text-slate-400"}`}>Modo</p>
      <h3 className={`font-bold text-base mt-1 ${selected ? "text-white" : "text-slate-900"}`}>{title}</h3>
      <p className={`text-sm leading-relaxed mt-2 ${selected ? "text-slate-300" : "text-slate-500"}`}>{description}</p>
    </button>
  );
}

function classifyFile(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("petic") || lower.includes("autos") || lower.includes("contest")) return "autos";
  if (lower.includes("sentenc")) return "sentenca_publicada";
  if (lower.includes("contrat")) return "contrato";
  if (lower.includes("minuta")) return "minuta";
  return "anexo";
}
