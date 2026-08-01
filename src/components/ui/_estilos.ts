/**
 * DECISIUM — fragmentos de classe compartilhados dentro do design system.
 *
 * Módulo interno: nenhuma tela importa daqui, e ele não aparece no barrel.
 *
 * Existe por um motivo só: o anel de foco precisa ser literalmente o mesmo em
 * toda a interface. Se cada componente escrevesse o seu, a espessura e o
 * afastamento divergiriam com o tempo e o foco deixaria de ser reconhecível
 * como um sinal único — que é justamente o que a §30 exige de quem navega por
 * teclado.
 */

/** Foco sobre superfície de cartão, painel ou diálogo. */
export const ANEL_FOCO =
  "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

/** Foco sobre o fundo afundado da página (cabeçalho de tabela, barra de abas). */
export const ANEL_FOCO_AFUNDADO =
  "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-surface-sunken";

/**
 * Foco sem afastamento, para quando o elemento encosta na borda do contêiner
 * e o offset seria cortado pelo `overflow-hidden` do pai.
 */
export const ANEL_FOCO_INTERNO =
  "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset";

/** Duração padrão das microinterações, em segundos. §31 proíbe transição longa. */
export const DURACAO = 0.16;
