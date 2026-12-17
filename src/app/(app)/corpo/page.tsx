import { Suspense } from "react";
import { connection } from "next/server";
import { PainelCorpo } from "@/components/painel-corpo";
import { verCorpo } from "@/server/corpo";

async function Conteudo() {
  await connection();
  return <PainelCorpo corpo={await verCorpo()} />;
}

export default function CorpoPagina() {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo />
    </Suspense>
  );
}
