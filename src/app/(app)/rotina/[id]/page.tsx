import { notFound } from "next/navigation";
import { Tela } from "@/components/tela";
import { connection } from "next/server";
import { FormularioDeBloco } from "@/components/formulario-de-bloco";
import { UUID } from "@/app/acoes/comum";
import { paraBloco } from "@/server/manutencao";
import { verRotina } from "@/server/rotina";

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const r = await verRotina();
  const bloco = r.blocos.find((b) => b.id === id);
  if (!bloco) notFound();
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
  return <FormularioDeBloco existentes={existentes} habitos={r.habitos} bloco={bloco} />;
}

export default function EditarBloco(props: PageProps<"/rotina/[id]">) {
  return (
    <Tela>
      <Conteudo params={props.params} />
    </Tela>
  );
}
