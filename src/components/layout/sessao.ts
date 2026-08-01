/**
 * DECISIUM — dados da sessão exibidos no rodapé da barra lateral (§8.2).
 *
 * Ainda não existe autenticação (§9 é etapa seguinte do plano). Este módulo é o
 * ponto único onde o rodapé busca usuário, função e gabinete: quando o login
 * entrar, troca-se a implementação daqui e nenhum componente muda.
 *
 * O ambiente, esse sim, é real — vem do endereço em que a aplicação roda. Saber
 * se está em produção antes de aprovar uma minuta não é detalhe.
 */

export interface Sessao {
  nome: string;
  /** Papel funcional: magistrado, assessor, servidor. */
  funcao: string;
  gabinete: string;
  /** Iniciais para o avatar, sem depender de imagem. */
  iniciais: string;
}

export type Ambiente = "producao" | "homologacao" | "local";

const ROTULO_AMBIENTE: Record<Ambiente, string> = {
  producao: "Produção",
  homologacao: "Homologação",
  local: "Ambiente local",
};

export function ambienteAtual(): Ambiente {
  if (typeof window === "undefined") return "local";
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) return "local";
  if (host.startsWith("hml.") || host.startsWith("homolog")) return "homologacao";
  return "producao";
}

export function rotuloAmbiente(a: Ambiente = ambienteAtual()): string {
  return ROTULO_AMBIENTE[a];
}

/**
 * Sessão corrente. Enquanto não há login, devolve o gabinete de demonstração —
 * marcado como provisório para que ninguém o confunda com dado autenticado.
 */
export function sessaoAtual(): Sessao {
  return {
    nome: "Usuário do gabinete",
    funcao: "Assessoria",
    gabinete: "Gabinete de demonstração",
    iniciais: "UG",
  };
}
