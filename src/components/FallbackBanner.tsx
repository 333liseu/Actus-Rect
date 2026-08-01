import { AlertTriangle } from "lucide-react";

export function FallbackBanner({ error }: { error?: string | null }) {
  return (
    <div className="flex items-start gap-3 p-4 border border-amber-200 bg-amber-50 text-amber-900 rounded-xl">
      <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
      <div className="text-sm">
        <p className="font-bold">Conteúdo gerado sem o motor de análise</p>
        <p className="text-amber-800/90 mt-0.5 leading-relaxed">
          {error
            ? `O motor de análise respondeu com erro: "${error}". O DECISIUM montou esta tela com a rotina determinística, que é mais simples e pode não cobrir todo o acervo. Revise antes de aprovar.`
            : "A chave de acesso ao motor de análise não está configurada. O DECISIUM montou esta tela com a rotina determinística, que serve como ponto de partida, não como resultado final. Configure a chave em Configurações ou revise o conteúdo manualmente."}
        </p>
      </div>
    </div>
  );
}
