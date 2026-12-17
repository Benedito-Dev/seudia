"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Mantém o card Agora em dia: atualiza a cada minuto e ao voltar para o app. */
export function AtualizarSozinho() {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 60_000);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [router]);

  return null;
}
