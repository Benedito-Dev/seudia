"use client";

import { useEffect, useState, useTransition } from "react";
import {
  enviarTesteAcao,
  guardarAssinaturaAcao,
  removerAssinaturaAcao,
} from "@/app/acoes/avisos";
import ui from "./ui.module.css";
import { juntar } from "./comum";

type Estado =
  | "carregando"
  | "sem-suporte"
  | "precisa-instalar"
  | "sem-chave"
  | "bloqueado"
  | "desligado"
  | "ligado";

function chaveParaBytes(base64: string): Uint8Array<ArrayBuffer> {
  const preenchida = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const bruta = atob(preenchida.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(bruta.length));
  for (let i = 0; i < bruta.length; i++) bytes[i] = bruta.charCodeAt(i);
  return bytes;
}

const CHAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export function AtivarAvisos() {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  useEffect(() => {
    let vivo = true;
    (async () => {
      const suporta =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      const instalado =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      let e: Estado;
      if (!suporta) {
        // No iPhone o suporte só aparece depois de instalar o app na tela de início.
        e =
          /iPhone|iPad/.test(navigator.userAgent) && !instalado
            ? "precisa-instalar"
            : "sem-suporte";
      } else if (!CHAVE) {
        e = "sem-chave";
      } else if (Notification.permission === "denied") {
        e = "bloqueado";
      } else {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        e = sub && Notification.permission === "granted" ? "ligado" : "desligado";
      }
      if (vivo) setEstado(e);
    })();
    return () => {
      vivo = false;
    };
  }, []);

  function ligar() {
    setMensagem(null);
    iniciar(async () => {
      try {
        const permissao = await Notification.requestPermission();
        if (permissao !== "granted") {
          setEstado(permissao === "denied" ? "bloqueado" : "desligado");
          return;
        }
        const reg = await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: chaveParaBytes(CHAVE as string),
          }));
        const json = sub.toJSON() as {
          endpoint: string;
          keys: { p256dh: string; auth: string };
        };
        const r = await guardarAssinaturaAcao(json, navigator.userAgent);
        if (!r.ok) return setMensagem("Não consegui ligar os avisos. Tente de novo.");
        setEstado("ligado");
      } catch {
        setMensagem("Não consegui ligar os avisos. Tente de novo.");
      }
    });
  }

  function desligar() {
    setMensagem(null);
    iniciar(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removerAssinaturaAcao(sub.endpoint);
        await sub.unsubscribe();
      }
      setEstado("desligado");
    });
  }

  function testar() {
    setMensagem(null);
    iniciar(async () => {
      const r = await enviarTesteAcao();
      setMensagem(
        r.ok
          ? "Enviei um aviso. Ele deve chegar em instantes."
          : "Não consegui enviar o teste.",
      );
    });
  }

  const texto: Record<Estado, string> = {
    carregando: "Verificando…",
    "sem-suporte": "Este aparelho não suporta avisos.",
    "precisa-instalar":
      "No iPhone, instale o app primeiro: Compartilhar, depois Adicionar à Tela de Início. Abra por lá e volte aqui.",
    "sem-chave": "Os avisos ainda não foram configurados no servidor.",
    bloqueado:
      "Os avisos estão bloqueados. Libere em Ajustes do iPhone, Notificações, Seu Dia.",
    desligado: "Os avisos estão desligados neste aparelho.",
    ligado: "Os avisos estão ligados neste aparelho.",
  };

  return (
    <div className={ui.rotulo}>
      <p className="t-body" style={{ margin: 0 }}>
        {texto[estado]}
      </p>
      <div className={ui.chips}>
        {estado === "desligado" ? (
          <button type="button" className={ui.botao} onClick={ligar} disabled={pendente}>
            Ligar avisos
          </button>
        ) : null}
        {estado === "ligado" ? (
          <>
            <button
              type="button"
              className={juntar(ui.botao, ui.botaoSecundario)}
              onClick={testar}
              disabled={pendente}
            >
              Enviar teste
            </button>
            <button
              type="button"
              className={juntar(ui.botao, ui.botaoSecundario)}
              onClick={desligar}
              disabled={pendente}
            >
              Desligar
            </button>
          </>
        ) : null}
      </div>
      {mensagem ? (
        <p role="status" className="t-label" style={{ margin: 0 }}>
          {mensagem}
        </p>
      ) : null}
    </div>
  );
}
