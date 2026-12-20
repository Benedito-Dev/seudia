import "server-only";
import { db } from "@/lib/db";
import {
  DEGRAUS_POR_EMAIL,
  DEGRAUS_POR_IP,
  JANELA_S,
  segundosDeBloqueio,
} from "./bloqueio";

/** Segundos que faltam para poder tentar de novo (0 = liberado). Vale em todas as instâncias. */
export async function segundosBloqueado(ip: string, email: string, agora = new Date()) {
  const desde = new Date(agora.getTime() - JANELA_S * 1000);
  const [porIp, porEmail] = await Promise.all([
    db.loginAttempt.findMany({
      where: { ip, createdAt: { gte: desde } },
      select: { createdAt: true },
    }),
    db.loginAttempt.findMany({
      where: { email, createdAt: { gte: desde } },
      select: { createdAt: true },
    }),
  ]);
  return Math.max(
    segundosDeBloqueio(
      porIp.map((a) => a.createdAt),
      agora,
      DEGRAUS_POR_IP,
    ),
    segundosDeBloqueio(
      porEmail.map((a) => a.createdAt),
      agora,
      DEGRAUS_POR_EMAIL,
    ),
  );
}

export async function registrarErro(ip: string, email: string, agora = new Date()) {
  await db.loginAttempt.create({
    data: { ip: ip.slice(0, 64), email: email.slice(0, 200), createdAt: agora },
  });
  // Arruma a casa: erros com mais de 24 h não servem para nada.
  await db.loginAttempt.deleteMany({
    where: { createdAt: { lt: new Date(agora.getTime() - 24 * 3600 * 1000) } },
  });
}

export async function zerarErros(ip: string, email: string) {
  await db.loginAttempt.deleteMany({ where: { OR: [{ ip }, { email }] } });
}
