import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { db } from "@/lib/db";

export type Aviso = { titulo: string; corpo: string; url: string; tag?: string };
export type ResultadoDoEnvio = { enviados: number; removidos: number; falhas: number };
export type Enviador = (userId: string, aviso: Aviso) => Promise<ResultadoDoEnvio>;

let configurado = false;
function configurar(): boolean {
  if (configurado) return true;
  const publica = process.env.VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  const contato = process.env.VAPID_SUBJECT;
  if (!publica || !privada || !contato) return false;
  setVapidDetails(contato, publica, privada);
  configurado = true;
  return true;
}

export const avisosConfigurados = () =>
  !!process.env.VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY;

export const enviarParaTodos: Enviador = async (userId, aviso) => {
  const r: ResultadoDoEnvio = { enviados: 0, removidos: 0, falhas: 0 };
  if (!configurar()) return r;
  const assinaturas = await db.pushSubscription.findMany({ where: { userId } });
  const carga = JSON.stringify({
    title: aviso.titulo,
    body: aviso.corpo,
    url: aviso.url,
    tag: aviso.tag,
  });
  for (const s of assinaturas) {
    try {
      await sendNotification(
        { endpoint: s.endpoint, keys: s.keys as { p256dh: string; auth: string } },
        carga,
        { TTL: 3600, urgency: "high" },
      );
      r.enviados += 1;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        // O aparelho cancelou ou o app foi removido: a assinatura morreu.
        await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        r.removidos += 1;
      } else {
        r.falhas += 1;
      }
    }
  }
  return r;
};
