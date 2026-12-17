import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { DoneListDeOntem } from "@/components/done-list-de-ontem";
import { verOntem } from "@/server/fechar";

async function Conteudo() {
  await connection();
  const ontem = await verOntem();
  if (!ontem) notFound();
  return <DoneListDeOntem dia={ontem.dia} inicial={ontem.doneList} />;
}

export default function Ontem() {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo />
    </Suspense>
  );
}
