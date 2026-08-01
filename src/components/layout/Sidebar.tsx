/**
 * DECISIUM — barra lateral (§8.1 e §8.2).
 *
 * Sete destinos, nesta ordem, e nada além disso. A barra é o mapa do produto;
 * se crescer, deixa de ser mapa.
 *
 * Duas notas sobre cor. Primeiro, o fundo é `bg-surface-inverse` — marinho nos
 * dois temas, porque a barra é a âncora institucional da tela e não deve piscar
 * quando alguém troca de claro para escuro. Segundo, por consequência disso, os
 * textos daqui usam a paleta (gray/gold/navy) em vez dos papéis semânticos:
 * `text-content-primary` inverteria com o tema e ficaria escuro sobre marinho.
 *
 * O dourado aparece em dois lugares e em nenhum outro: o filete do item
 * selecionado e o divisor acima do rodapé (§5 — dourado em detalhe, nunca em
 * bloco).
 */

import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronsLeft,
  ChevronsRight,
  CircleHelp,
  LogOut,
  PanelLeftClose,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { BrandLockup, BrandMark } from "../Brand";
import { useAppStore } from "../../store";
import { cn } from "../../lib/utils";
import { ITENS_NAV } from "./navegacao";
import { SeletorTema } from "./SeletorTema";
import { ambienteAtual, rotuloAmbiente, sessaoAtual } from "./sessao";

export interface SidebarProps {
  /** Só vale abaixo de `lg`, onde a barra vira gaveta sobreposta. */
  aberta: boolean;
  onFechar: () => void;
  /** Modo trilho: apenas ícones. Vale de `lg` para cima. */
  recolhida: boolean;
  onAlternarRecolhida: () => void;
}

export function Sidebar({ aberta, onFechar, recolhida, onAlternarRecolhida }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const status = useAppStore((s) => s.status);
  const setActiveCase = useAppStore((s) => s.setActiveCase);

  const sessao = sessaoAtual();
  const ambiente = ambienteAtual();

  // Esc fecha a gaveta: quem abriu com o teclado precisa poder sair por ele.
  useEffect(() => {
    if (!aberta) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberta, onFechar]);

  function sair() {
    // Sem autenticação ainda: limpar o processo em foco evita que a próxima
    // sessão comece olhando os autos de outra pessoa.
    setActiveCase(null);
    navigate("/login");
  }

  return (
    <>
      {/* Véu da gaveta. Clicável, mas não focável — o Esc já cobre o teclado. */}
      {aberta && (
        <div
          className="fixed inset-0 z-30 bg-[color:var(--overlay)] lg:hidden"
          onClick={onFechar}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          // `ar-no-print`: a navegação não vai para o papel — quem imprime quer
          // a minuta, não o menu.
          "ar-no-print fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-surface-inverse",
          // §31: entrada curta e sem exagero. A curva vem do token, não de um
          // cubic-bezier escrito à mão aqui.
          "transition-transform duration-200 ease-[var(--ease-out-soft)]",
          "lg:static lg:z-auto lg:translate-x-0 lg:transition-[width]",
          aberta ? "translate-x-0" : "-translate-x-full",
          recolhida && "lg:w-[76px]",
        )}
      >
        {/* ─────────── marca ─────────── */}
        <div className={cn("flex items-center gap-2 px-4 pt-5 pb-4", recolhida && "lg:px-0 lg:justify-center")}>
          <Link
            to="/dashboard"
            className="min-w-0 rounded-sm"
            aria-label="DECISIUM — ir para a visão geral"
          >
            {recolhida ? (
              <>
                <span className="hidden lg:block">
                  <BrandMark size={32} tone="light" />
                </span>
                <span className="lg:hidden">
                  <BrandLockup size={34} tone="light" />
                </span>
              </>
            ) : (
              <BrandLockup size={34} tone="light" />
            )}
          </Link>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar navegação"
            className="ml-auto rounded-md p-1.5 text-gray-400 transition-colors hover:bg-navy-800 hover:text-gray-50 lg:hidden"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* ─────────── destinos ─────────── */}
        <nav aria-label="Navegação principal" className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          <ul className="space-y-0.5">
            {ITENS_NAV.map(({ rotulo, para, icone: Icone, descricao, ehAtual }) => {
              const atual = ehAtual(location.pathname);
              return (
                <li key={para}>
                  <Link
                    to={para}
                    aria-current={atual ? "page" : undefined}
                    title={recolhida ? `${rotulo} — ${descricao}` : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-md px-3 py-2.5",
                      "text-body font-medium transition-colors duration-150",
                      atual
                        ? "bg-navy-800 text-gray-50"
                        : "text-gray-300 hover:bg-navy-800/60 hover:text-gray-50",
                      recolhida && "lg:justify-center lg:px-0",
                    )}
                  >
                    {/* Filete dourado: a única marcação de seleção. */}
                    {atual && (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold-500"
                        aria-hidden="true"
                      />
                    )}
                    <Icone
                      className={cn("h-[18px] w-[18px] shrink-0", atual ? "text-gold-400" : "text-gray-400")}
                      aria-hidden="true"
                    />
                    <span className={cn("truncate", recolhida && "lg:sr-only")}>{rotulo}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* ─────────── rodapé (§8.2) ─────────── */}
        <div className="shrink-0">
          {/* Divisor dourado — o segundo e último uso do ouro nesta barra. */}
          <div className="mx-3 h-px bg-gold-500/35" aria-hidden="true" />

          <div className={cn("space-y-3 px-3 pt-3 pb-4", recolhida && "lg:px-2")}>
            {/* usuário · função · gabinete */}
            <div className={cn("flex items-center gap-2.5", recolhida && "lg:justify-center")}>
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy-600 text-label font-semibold text-gray-50"
                aria-hidden="true"
              >
                {sessao.iniciais}
              </span>
              <div className={cn("min-w-0", recolhida && "lg:hidden")}>
                <p className="truncate text-aux font-medium text-gray-100">{sessao.nome}</p>
                <p className="truncate text-legend text-gray-400">
                  {sessao.funcao} · {sessao.gabinete}
                </p>
              </div>
            </div>

            {/* ambiente + estado da IA: contexto que muda o peso de cada ação */}
            <div className={cn("flex flex-wrap items-center gap-1.5", recolhida && "lg:hidden")}>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5",
                  "text-legend font-semibold uppercase tracking-[0.1em]",
                  ambiente === "producao"
                    ? "border-gold-500/40 bg-gold-500/10 text-gold-300"
                    : "border-navy-500 bg-navy-800 text-gray-300",
                )}
              >
                {rotuloAmbiente(ambiente)}
              </span>
              <span
                className="inline-flex items-center gap-1 text-legend text-gray-400"
                title={
                  status?.aiEnabled
                    ? `Modelo ${status.model} disponível`
                    : "Sem provedor de IA configurado: as telas exibem conteúdo de demonstração"
                }
              >
                {status?.aiEnabled ? (
                  <ShieldCheck className="h-3 w-3 text-success-500" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3 w-3 text-warning-500" aria-hidden="true" />
                )}
                {status?.aiEnabled ? "IA ativa" : "Demonstração"}
              </span>
            </div>

            <SeletorTema compacto={recolhida} />

            {/* ajuda e saída */}
            <div className={cn("flex items-center gap-1", recolhida && "lg:flex-col")}>
              <Link
                to="/ajuda"
                title="Ajuda e suporte"
                className={cn(
                  "flex flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-label font-medium",
                  "text-gray-300 transition-colors hover:bg-navy-800 hover:text-gray-50",
                  recolhida && "lg:flex-none lg:justify-center lg:px-0 lg:py-2 lg:w-9",
                )}
              >
                <CircleHelp className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={cn(recolhida && "lg:sr-only")}>Ajuda</span>
              </Link>
              <button
                type="button"
                onClick={sair}
                title="Encerrar sessão"
                className={cn(
                  "flex flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-label font-medium",
                  "text-gray-300 transition-colors hover:bg-navy-800 hover:text-gray-50",
                  recolhida && "lg:flex-none lg:justify-center lg:px-0 lg:py-2 lg:w-9",
                )}
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={cn(recolhida && "lg:sr-only")}>Sair</span>
              </button>
            </div>

            {/* recolher/expandir só existe onde a barra é fixa */}
            <button
              type="button"
              onClick={onAlternarRecolhida}
              aria-expanded={!recolhida}
              className={cn(
                "hidden w-full items-center gap-2 rounded-md px-2 py-1.5 text-legend",
                "text-gray-400 transition-colors hover:bg-navy-800 hover:text-gray-200 lg:flex",
                recolhida && "lg:justify-center",
              )}
            >
              {recolhida ? (
                <ChevronsRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
              )}
              <span className={cn(recolhida && "lg:sr-only")}>Recolher barra</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
