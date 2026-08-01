/**
 * DECISIUM — casca da aplicação (§8).
 *
 * Barra lateral fixa à esquerda, conteúdo à direita, e nada mais: o cabeçalho
 * de cada tela é responsabilidade da própria tela (`PageHeader`), porque só ela
 * sabe o contexto, a situação e as ações que cabem ali.
 *
 * Responsividade em duas etapas, e não uma:
 *   • até `lg`, a barra vira gaveta sobreposta, aberta por um botão na barra
 *     superior compacta;
 *   • de `lg` para cima, ela é fixa e pode ser recolhida ao modo trilho, com a
 *     escolha guardada — quem trabalha com dois documentos lado a lado recolhe
 *     uma vez e não repete a cada visita.
 *
 * A rolagem acontece no `<main>`, não no `<body>`: é o que permite ao cabeçalho
 * contextual grudar no topo sem cobrir a barra lateral.
 */

import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { BrandLockup } from "../Brand";
import { Sidebar } from "./Sidebar";

const CHAVE_RECOLHIDA = "decisium.barra-recolhida";

function lerRecolhida(): boolean {
  try {
    return localStorage.getItem(CHAVE_RECOLHIDA) === "1";
  } catch {
    return false;
  }
}

export function AppShell() {
  const [aberta, setAberta] = useState(false);
  const [recolhida, setRecolhida] = useState<boolean>(lerRecolhida);
  const location = useLocation();

  // Navegar fecha a gaveta. Sem isso, no celular a tela nova nasce coberta.
  useEffect(() => {
    setAberta(false);
  }, [location.pathname]);

  const alternarRecolhida = useCallback(() => {
    setRecolhida((v) => {
      const novo = !v;
      try {
        localStorage.setItem(CHAVE_RECOLHIDA, novo ? "1" : "0");
      } catch {
        /* preferência vale só para esta sessão */
      }
      return novo;
    });
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface-sunken text-content-primary">
      {/* §30: primeiro tabulável da página pula a navegação inteira. */}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-body focus:font-medium focus:text-content-primary focus:shadow-md"
      >
        Pular para o conteúdo
      </a>

      <Sidebar
        aberta={aberta}
        onFechar={() => setAberta(false)}
        recolhida={recolhida}
        onAlternarRecolhida={alternarRecolhida}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior só onde a lateral não cabe. */}
        <div className="ar-no-print flex h-14 shrink-0 items-center gap-3 border-b border-border-subtle bg-surface px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setAberta(true)}
            aria-label="Abrir navegação"
            aria-expanded={aberta}
            className="rounded-md p-2 text-content-secondary transition-colors hover:bg-surface-hover hover:text-content-primary"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <BrandLockup size={28} assinatura={false} />
        </div>

        <main id="conteudo" tabIndex={-1} className="custom-scrollbar flex-1 overflow-y-auto outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
