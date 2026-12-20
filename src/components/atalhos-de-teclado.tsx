"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const TELAS: Record<string, string> = {
  h: "/",
  t: "/trilha",
  r: "/rotina",
  c: "/corpo",
  a: "/ajustes",
  n: "/registro",
};

/** No computador: uma letra leva a uma tela. Não age enquanto você digita. */
export function AtalhosDeTeclado() {
  const router = useRouter();
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo?.closest("input, textarea, select, [contenteditable='true']")) return;
      const destino = TELAS[e.key.toLowerCase()];
      if (destino) {
        e.preventDefault();
        router.push(destino);
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [router]);
  return null;
}
