import { getISOWeek } from "date-fns";
import { Suspense } from "react";
import { connection } from "next/server";
import { PainelRotina } from "@/components/painel-rotina";
import { verRotina } from "@/server/rotina";

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

async function Conteudo() {
  await connection();
  const r = await verRotina();
  const [ano, mes, dia] = r.hoje.split("-").map(Number);
  return (
    <PainelRotina
      hoje={r.hoje}
      minutos={r.minutos}
      semana={r.semana}
      semanaDoAno={getISOWeek(new Date(ano, mes - 1, dia))}
      mes={MESES[mes - 1]}
      blocos={r.blocos}
    />
  );
}

export default function Rotina() {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo />
    </Suspense>
  );
}
