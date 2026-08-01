import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * O `tailwind-merge` precisa conhecer a escala tipográfica do DECISIUM.
 *
 * Sem isto ele não reconhece `text-body` como tamanho de fonte, classifica como
 * cor, e ao receber `cn("text-body", "text-content-primary")` descarta o
 * primeiro por achar que são a mesma propriedade:
 *
 *     twMerge("text-body text-content-primary")  →  "text-content-primary"
 *                                                    ↑ tamanho perdido
 *
 * O defeito é silencioso: a classe some do HTML e o elemento herda o tamanho do
 * `body`, o que quase sempre parece certo — até alguém escrever `text-page`
 * junto de uma cor e o título de página sair no tamanho do corpo.
 *
 * Registrando a escala em `font-size`, `text-body` casa como tamanho e
 * `text-content-primary` sobra para o grupo de cor, que é o correto. Ao criar
 * um token tipográfico novo em `styles/tokens.css`, acrescente-o aqui também.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "legend",
            "label",
            "aux",
            "body",
            "subtitle",
            "section",
            "page",
            "display",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
