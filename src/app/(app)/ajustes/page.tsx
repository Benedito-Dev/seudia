import { Suspense } from "react";
import { connection } from "next/server";
import { PainelAjustes } from "@/components/painel-ajustes";
import { verAjustes } from "@/server/ajustes";

async function Conteudo() {
  await connection();
  return <PainelAjustes inicial={await verAjustes()} />;
}

export default function Ajustes() {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo />
    </Suspense>
  );
}
