import "server-only";
import { cacheLife } from "next/cache";
import { lerResumoBolso, type ResumoBolso } from "@/lib/rules/bolso";
import { usuarioId } from "./usuario";

export type Bolso =
  | { estado: "indisponivel" }
  | { estado: "falhou" }
  | { estado: "ok"; resumo: ResumoBolso };

/** Só o dono ligou o Meu Bolso: a chave de leitura é dele, então ninguém mais vê esses números. */
export async function bolsoLigadoParaMim(): Promise<boolean> {
  const dono = process.env.BOLSO_USER_ID?.trim();
  if (!dono || !process.env.BOLSO_URL || !process.env.BOLSO_CHAVE) return false;
  return (await usuarioId()) === dono;
}

/** Busca no Meu Bolso (um minuto de cache). Se falhar, lança: erro não fica guardado. */
async function buscarResumo(): Promise<ResumoBolso> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });
  const url = new URL("/api/leitura/resumo", process.env.BOLSO_URL);
  const r = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.BOLSO_CHAVE}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Meu Bolso respondeu ${r.status}`);
  const resumo = lerResumoBolso(await r.json());
  if (!resumo) throw new Error("Resposta do Meu Bolso fora do formato");
  return resumo;
}

export async function verBolso(): Promise<Bolso> {
  if (!(await bolsoLigadoParaMim())) return { estado: "indisponivel" };
  try {
    return { estado: "ok", resumo: await buscarResumo() };
  } catch {
    return { estado: "falhou" };
  }
}
