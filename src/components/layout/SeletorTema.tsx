/**
 * DECISIUM — seletor de tema (§28).
 *
 * Três opções explícitas: claro, escuro e sistema. Um interruptor de duas
 * posições não serve — "sistema" é uma escolha diferente de "claro", e quem usa
 * troca automática por horário perde o comportamento se a interface esconder a
 * terceira opção atrás de um toggle.
 *
 * Vive na barra lateral, sobre fundo marinho. Por isso as cores aqui saem da
 * paleta institucional (navy/gold/gray) e não dos papéis semânticos: os papéis
 * invertem com o tema, e esta superfície é escura nos dois.
 */

import { Monitor, Moon, Sun } from "lucide-react";
import { useTema, type Tema } from "../../lib/tema";
import { cn } from "../../lib/utils";

const OPCOES: Array<{ valor: Tema; rotulo: string; Icone: typeof Sun }> = [
  { valor: "claro", rotulo: "Claro", Icone: Sun },
  { valor: "escuro", rotulo: "Escuro", Icone: Moon },
  { valor: "sistema", rotulo: "Sistema", Icone: Monitor },
];

export function SeletorTema({ compacto = false }: { compacto?: boolean }) {
  const { tema, setTema } = useTema();

  if (compacto) {
    // Barra recolhida: um só botão que percorre as três opções. O rótulo da
    // próxima opção vai no nome acessível, para que não seja um botão mudo.
    const indice = OPCOES.findIndex((o) => o.valor === tema);
    const atual = OPCOES[indice < 0 ? 2 : indice];
    const proxima = OPCOES[(indice + 1) % OPCOES.length];
    const Icone = atual.Icone;
    return (
      <button
        type="button"
        onClick={() => setTema(proxima.valor)}
        title={`Tema: ${atual.rotulo}. Alternar para ${proxima.rotulo.toLowerCase()}.`}
        aria-label={`Tema ${atual.rotulo}. Alternar para ${proxima.rotulo.toLowerCase()}`}
        className="mx-auto flex h-9 w-9 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-navy-800 hover:text-gray-50"
      >
        <Icone className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Tema da interface"
      className="flex items-center gap-0.5 rounded-md bg-navy-800/70 p-0.5"
    >
      {OPCOES.map(({ valor, rotulo, Icone }) => {
        const ativo = tema === valor;
        return (
          <button
            key={valor}
            type="button"
            onClick={() => setTema(valor)}
            aria-pressed={ativo}
            title={`Tema ${rotulo.toLowerCase()}`}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-sm px-2 py-1.5",
              "text-legend font-medium transition-colors",
              ativo
                ? "bg-navy-600 text-gray-50"
                : "text-gray-400 hover:text-gray-200",
            )}
          >
            <Icone className="h-3.5 w-3.5" aria-hidden="true" />
            {rotulo}
          </button>
        );
      })}
    </div>
  );
}
