"use server";

import { db } from "@/lib/db";
import { usuarioId } from "@/server/usuario";
import { enviarParaTodos } from "@/server/push";
import { PEDIDO_INVALIDO } from "./comum";

type Assinatura = { endpoint: string; keys: { p256dh: string; auth: string } };

function valida(a: Assinatura): boolean {
  return (
    typeof a?.endpoint === "string" &&
    a.endpoint.startsWith("https://") &&
    a.endpoint.length < 1000 &&
    typeof a.keys?.p256dh === "string" &&
    typeof a.keys?.auth === "string"
  );
}

export async function guardarAssinaturaAcao(a: Assinatura, userAgent: string) {
  if (!valida(a)) return PEDIDO_INVALIDO;
  const userId = await usuarioId();
  const dados = {
    userId,
    keys: { p256dh: a.keys.p256dh, auth: a.keys.auth },
    userAgent: String(userAgent).slice(0, 300),
  };
  await db.pushSubscription.upsert({
    where: { endpoint: a.endpoint },
    create: { endpoint: a.endpoint, ...dados },
    update: dados,
  });
  return { ok: true } as const;
}

export async function removerAssinaturaAcao(endpoint: string) {
  if (typeof endpoint !== "string") return PEDIDO_INVALIDO;
  await db.pushSubscription.deleteMany({
    where: { endpoint, userId: await usuarioId() },
  });
  return { ok: true } as const;
}

export async function enviarTesteAcao() {
  const r = await enviarParaTodos(await usuarioId(), {
    titulo: "Seu Dia",
    corpo: "Aviso de teste. Está tudo certo.",
    url: "/",
    tag: "teste",
  });
  return { ok: r.enviados > 0, enviados: r.enviados } as const;
}
