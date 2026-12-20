import { Tela } from "@/components/tela";
import { connection } from "next/server";
import { PainelCorpo } from "@/components/painel-corpo";
import { verCorpo } from "@/server/corpo";

async function Conteudo() {
  await connection();
  return <PainelCorpo corpo={await verCorpo()} />;
}

export default function CorpoPagina() {
  return (
    <Tela>
      <Conteudo />
    </Tela>
  );
}
