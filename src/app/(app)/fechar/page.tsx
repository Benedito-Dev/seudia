import { Suspense } from "react";
import { connection } from "next/server";
import { PainelFechar } from "@/components/painel-fechar";
import { verFechar } from "@/server/fechar";

async function Conteudo() {
  await connection();
  const dados = await verFechar();
  return <PainelFechar key={`${dados.dia}-${dados.fechado}`} dados={dados} />;
}

export default function Fechar() {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo />
    </Suspense>
  );
}
