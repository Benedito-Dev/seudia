import { Tela } from "@/components/tela";
import { connection } from "next/server";
import { PainelHoje } from "@/components/painel-hoje";
import { verHoje } from "@/server/hoje";

async function ConteudoHoje() {
  await connection(); // o "agora" muda a cada requisição
  const hoje = await verHoje();
  return <PainelHoje hoje={hoje} />;
}

export default function Hoje() {
  return (
    <Tela>
      <ConteudoHoje />
    </Tela>
  );
}
