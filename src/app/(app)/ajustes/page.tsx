import { Tela } from "@/components/tela";
import { connection } from "next/server";
import { PainelAjustes } from "@/components/painel-ajustes";
import { verAjustes } from "@/server/ajustes";

async function Conteudo() {
  await connection();
  return <PainelAjustes inicial={await verAjustes()} />;
}

export default function Ajustes() {
  return (
    <Tela>
      <Conteudo />
    </Tela>
  );
}
