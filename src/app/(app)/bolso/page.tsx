import { connection } from "next/server";
import { BolsoFora, PainelBolso } from "@/components/painel-bolso";
import { EmBreve } from "@/components/em-breve";
import { Tela } from "@/components/tela";
import { verBolso } from "@/server/bolso";

async function Conteudo() {
  await connection();
  const bolso = await verBolso();
  if (bolso.estado === "indisponivel") return <EmBreve titulo="Bolso" />;
  if (bolso.estado === "falhou") return <BolsoFora />;
  return <PainelBolso resumo={bolso.resumo} />;
}

export default function Pagina() {
  return (
    <Tela>
      <Conteudo />
    </Tela>
  );
}
