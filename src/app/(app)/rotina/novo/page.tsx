import { Suspense } from "react";
import { connection } from "next/server";
import { FormularioDeBloco } from "@/components/formulario-de-bloco";
import { paraBloco } from "@/server/manutencao";
import { verRotina } from "@/server/rotina";

async function Conteudo() {
  await connection();
  const r = await verRotina();
  const existentes = r.blocos.map((b) =>
    paraBloco({
      id: b.id,
      name: b.nome,
      startMin: b.inicio,
      endMin: b.fim,
      weekdays: b.dias,
      habitId: b.habitoId,
      kind: b.tipo,
    }),
  );
  return <FormularioDeBloco existentes={existentes} habitos={r.habitos} />;
}

export default function NovoBloco() {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo />
    </Suspense>
  );
}
