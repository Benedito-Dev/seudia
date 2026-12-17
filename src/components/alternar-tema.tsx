"use client";

import { useSyncExternalStore } from "react";

type Tema = "light" | "dark";

function temaAtual(): Tema {
  const explicito = document.documentElement.getAttribute("data-theme");
  if (explicito === "light" || explicito === "dark") return explicito;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function assinar(aviso: () => void) {
  const obs = new MutationObserver(aviso);
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", aviso);
  return () => {
    obs.disconnect();
    mq.removeEventListener("change", aviso);
  };
}

export function AlternarTema() {
  const tema = useSyncExternalStore(assinar, temaAtual, () => "light" as Tema);
  const proximo: Tema = tema === "dark" ? "light" : "dark";

  function alternar() {
    document.documentElement.setAttribute("data-theme", proximo);
    try {
      localStorage.setItem("seudia-tema", proximo);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={proximo === "dark" ? "Usar tema escuro" : "Usar tema claro"}
      style={{
        width: "var(--touch-min)",
        height: "var(--touch-min)",
        borderRadius: "var(--radius-full)",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
      }}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {tema === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        )}
      </svg>
    </button>
  );
}
