import { notFound } from "next/navigation";
import { Tela } from "@/components/tela";
import { connection } from "next/server";
import { UUID } from "@/app/acoes/comum";
import { DetalheDoHabito } from "@/components/detalhe-do-habito";
import { verHabito } from "@/server/trilha";

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const habito = await verHabito(id);
  if (!habito) notFound();
  return (
    <DetalheDoHabito
      key={`${habito.id}-${habito.status}-${habito.posicao}`}
      habito={habito}
    />
  );
}

export default function Habito(props: PageProps<"/trilha/[id]">) {
  return (
    <Tela>
      <Conteudo params={props.params} />
    </Tela>
  );
}
