import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Upload, ArrowRight, Loader2 } from 'lucide-react';

const schema = z.object({
  processNumber: z.string().min(1, "Campo obrigatório"),
  court: z.string().min(1, "Campo obrigatório"),
  district: z.string().min(1, "Campo obrigatório"),
  caseClass: z.string().default("Ação Declaratória"),
  plaintiff: z.string().min(1, "Campo obrigatório"),
  defendant: z.string().min(1, "Campo obrigatório")
});

type FormValues = z.infer<typeof schema>;

export default function NewCasePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { caseClass: "Ação Declaratória" }
  });

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const newCase = await res.json();
      navigate(`/case/${newCase.id}`);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto h-full">
      <div className="mb-8 border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-serif font-black text-slate-900 tracking-tight">Novo Processo</h1>
        <p className="text-slate-500 mt-2">Inicie uma nova auditoria probatória em 5 fases.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 space-y-8">
        
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Número do Processo</label>
            <input {...register('processNumber')} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm font-mono text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none" placeholder="0000000-00.0000.0.00.0000" />
            {errors.processNumber && <span className="text-xs text-red-500">{String(errors.processNumber.message)}</span>}
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Classe Processual</label>
            <input {...register('caseClass')} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
             <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Vara / Juízo</label>
             <input {...register('court')} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none" placeholder="Ex: 1ª Vara Cível" />
          </div>
          <div className="space-y-2">
             <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Comarca</label>
             <input {...register('district')} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none" placeholder="Ex: São Paulo" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
             <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Autor (a)</label>
             <input {...register('plaintiff')} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none" />
          </div>
          <div className="space-y-2">
             <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Réu (é)</label>
             <input {...register('defendant')} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none" />
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex justify-end">
          <button type="submit" disabled={loading} className="flex items-center gap-2 bg-slate-900 text-white px-8 py-3.5 rounded-xl font-bold hover:bg-slate-800 shadow-xl shadow-slate-900/20 transition-all active:scale-95 disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" size={18} /> : <><Upload size={18} /> Cadastrar e Iniciar Auditoria <ArrowRight size={18} /></>}
          </button>
        </div>
      </form>
    </div>
  );
}
