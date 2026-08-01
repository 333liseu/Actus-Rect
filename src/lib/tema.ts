/**
 * DECISIUM — controle de tema (§28).
 *
 * Três opções, como pede a especificação: claro, escuro e sistema. A escolha
 * fica em `localStorage` e é aplicada como classe no `<html>`.
 *
 * O primeiro `toggle` acontece no `index.html`, antes da primeira pintura, para
 * evitar o lampejo branco. Este módulo cuida do resto: trocar em tempo de
 * execução e acompanhar a preferência do sistema operacional quando a opção
 * escolhida for "sistema".
 */

import { useCallback, useEffect, useState } from "react";

export type Tema = "claro" | "escuro" | "sistema";

const CHAVE = "decisium.tema";
const CONSULTA = "(prefers-color-scheme: dark)";

export function lerTema(): Tema {
  try {
    const v = localStorage.getItem(CHAVE);
    if (v === "claro" || v === "escuro" || v === "sistema") return v;
  } catch {
    /* localStorage indisponível */
  }
  return "sistema";
}

/** O tema escolhido resulta em fundo escuro agora? */
export function estaEscuro(tema: Tema = lerTema()): boolean {
  if (tema === "escuro") return true;
  if (tema === "claro") return false;
  return typeof window !== "undefined" && window.matchMedia(CONSULTA).matches;
}

function aplicar(tema: Tema) {
  document.documentElement.classList.toggle("dark", estaEscuro(tema));
}

/**
 * Hook de tema. Devolve a escolha atual, se ela está escura agora, e o setter.
 *
 * Quando a escolha é "sistema", acompanha mudanças do SO em tempo real — quem
 * usa troca automática por horário vê a interface acompanhar sem recarregar.
 */
export function useTema() {
  const [tema, setTemaEstado] = useState<Tema>(lerTema);
  const [escuro, setEscuro] = useState<boolean>(() => estaEscuro());

  const setTema = useCallback((novo: Tema) => {
    try {
      localStorage.setItem(CHAVE, novo);
    } catch {
      /* ignora: a troca vale para esta sessão */
    }
    setTemaEstado(novo);
    aplicar(novo);
    setEscuro(estaEscuro(novo));
  }, []);

  useEffect(() => {
    if (tema !== "sistema") return;
    const mq = window.matchMedia(CONSULTA);
    const aoMudar = () => {
      aplicar("sistema");
      setEscuro(mq.matches);
    };
    mq.addEventListener("change", aoMudar);
    return () => mq.removeEventListener("change", aoMudar);
  }, [tema]);

  return { tema, escuro, setTema };
}
