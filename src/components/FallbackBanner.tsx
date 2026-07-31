import { AlertTriangle } from "lucide-react";

export function FallbackBanner({ error }: { error?: string | null }) {
  return (
    <div className="flex items-start gap-3 p-4 border border-amber-200 bg-amber-50 text-amber-900 rounded-xl">
      <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
      <div className="text-sm">
        <p className="font-bold">Saída gerada em modo de contingência</p>
        <p className="text-amber-800/90 mt-0.5 leading-relaxed">
          {error
            ? `O motor Gemini retornou erro: "${error}". A tela exibe a linha base do Actus Rect.`
            : "A chave Gemini não está configurada. A tela exibe a linha base do Actus Rect."}
        </p>
      </div>
    </div>
  );
}
