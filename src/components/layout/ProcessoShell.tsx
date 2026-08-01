/**
 * DECISIUM — casca de um processo aberto (`/case/:id`).
 *
 * A barra lateral tem sete destinos e só sete (§8.1); a navegação entre as
 * etapas de um processo não cabe lá — ela é interna a uma tela, muda de
 * processo para processo e desaparece quando ninguém tem autos abertos. Por
 * isso vira uma trilha horizontal aqui, logo abaixo do topo, junto da
 * identificação dos autos.
 *
 * Esta faixa identifica e navega; ela **não** substitui o cabeçalho contextual
 * de cada tela. Cada página continua declarando seu próprio `PageHeader` com
 * título, situação e ações.
 */

import { useEffect } from "react";
import { Link, Outlet, useLocation, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useAppStore } from "../../store";
import { cn } from "../../lib/utils";
import { ETAPAS_PROCESSO, caminhoEtapa } from "./navegacao";

export function ProcessoShell() {
  const { id } = useParams();
  const location = useLocation();
  const activeCase = useAppStore((s) => s.activeCase);
  const loadCase = useAppStore((s) => s.loadCase);

  useEffect(() => {
    if (id && activeCase?.id !== id) {
      loadCase(id);
    }
  }, [id, activeCase?.id, loadCase]);

  const idProcesso = id ?? activeCase?.id ?? "";

  return (
    <div className="flex min-h-full flex-col">
      <div className="ar-no-print sticky top-0 z-30 border-b border-border-subtle bg-surface">
        {/* identificação dos autos */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 pt-3 sm:px-7">
          <Link
            to="/processos"
            className="inline-flex items-center gap-1 rounded-xs text-legend text-content-tertiary transition-colors hover:text-content-secondary"
          >
            <ChevronLeft className="h-3 w-3" aria-hidden="true" />
            Processos
          </Link>
          <span className="font-mono text-aux font-semibold text-content-primary">
            {activeCase?.processNumber ?? "—"}
          </span>
          {activeCase && (
            <span className="min-w-0 truncate text-legend text-content-tertiary">
              {activeCase.caseClass} · {activeCase.plaintiff} × {activeCase.defendant}
            </span>
          )}
        </div>

        {/* trilha de etapas */}
        <nav aria-label="Etapas do processo" className="custom-scrollbar overflow-x-auto px-5 sm:px-7">
          <ul className="flex items-center gap-1 py-1.5">
            {ETAPAS_PROCESSO.map((etapa, i) => {
              const destino = caminhoEtapa(idProcesso, etapa.segmento);
              const atual = location.pathname.replace(/\/$/, "") === destino;
              // Muda de grupo? Entra um divisor — separa entender, decidir e apoiar.
              const novoGrupo = i > 0 && ETAPAS_PROCESSO[i - 1].grupo !== etapa.grupo;
              return (
                <li key={etapa.segmento || "indice"} className="flex items-center">
                  {novoGrupo && (
                    <span className="mx-1.5 h-4 w-px shrink-0 bg-border-default" aria-hidden="true" />
                  )}
                  <Link
                    to={destino}
                    aria-current={atual ? "page" : undefined}
                    className={cn(
                      "relative block whitespace-nowrap rounded-sm px-2.5 py-1.5",
                      "text-label font-medium transition-colors duration-150",
                      atual
                        ? "text-content-primary"
                        : "text-content-tertiary hover:bg-surface-hover hover:text-content-secondary",
                    )}
                  >
                    {etapa.rotulo}
                    {atual && (
                      // Sublinhado dourado: seleção marcada em detalhe, não em bloco.
                      <span
                        className="absolute inset-x-2 -bottom-[7px] h-[2px] rounded-full bg-gold-500"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="min-h-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
