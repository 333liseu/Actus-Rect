/**
 * DECISIUM — tela ainda não implementada.
 *
 * Provisório e assumidamente provisório. Existe para que os destinos da barra
 * lateral (§8.1) sejam navegáveis desde já: um item de menu que não leva a
 * lugar nenhum é pior do que um destino honesto que diz o que virá.
 *
 * O texto segue o §32 — diz o que não há, por que não há e qual é o caminho
 * disponível agora. Sem pedido de desculpa, sem ilustração, sem exclamação.
 *
 * Cada uma destas telas deve ser substituída pela página real e removida daqui.
 */

import type { ReactNode } from "react";
import { EmptyState } from "../ui";
import { PageHeader, type EloTrilha } from "./PageHeader";

export interface TelaEmConstrucaoProps {
  titulo: string;
  trilha?: EloTrilha[];
  icone?: ReactNode;
  /** Frase do estado vazio: o que ainda não existe aqui. */
  tituloVazio: string;
  /** O que a tela fará e o que dá para fazer enquanto isso. */
  descricao: string;
  acao?: ReactNode;
}

export function TelaEmConstrucao({
  titulo,
  trilha,
  icone,
  tituloVazio,
  descricao,
  acao,
}: TelaEmConstrucaoProps) {
  return (
    <>
      <PageHeader trilha={trilha} titulo={titulo} />
      <div className="px-5 py-8 sm:px-7">
        <EmptyState icon={icone} title={tituloVazio} description={descricao} action={acao} />
      </div>
    </>
  );
}
