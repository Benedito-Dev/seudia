import { Suspense } from "react";
import { PainelRegistro } from "@/components/painel-registro";

async function Conteudo({ busca }: { busca: PageProps<"/registro">["searchParams"] }) {
  const { tipo } = await busca;
  const inicial = tipo === "comida" || tipo === "treino" || tipo === "nota" ? tipo : null;
  return <PainelRegistro inicial={inicial} />;
}

export default function Registro(props: PageProps<"/registro">) {
  return (
    <Suspense fallback={<p className="t-label">Carregando…</p>}>
      <Conteudo busca={props.searchParams} />
    </Suspense>
  );
}
