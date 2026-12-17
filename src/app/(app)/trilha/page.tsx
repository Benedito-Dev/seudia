import { Suspense } from "react";
import { connection } from "next/server";
import { PainelTrilha } from "@/components/painel-trilha";
import { verTrilha } from "@/server/trilha";

async function Conteudo() {
  await connection();
  return <PainelTrilha {...await verTrilha()} />;
}

export default function Trilha() {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo />
    </Suspense>
  );
}
