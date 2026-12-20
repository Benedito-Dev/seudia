import { notFound } from "next/navigation";
import { CarregandoSol } from "@/components/carregando-sol";

// Página só para ver o loading com calma. Não existe no app publicado.
export default function PreviaDoLoading() {
  if (process.env.NODE_ENV === "production") notFound();
  return <CarregandoSol semAtraso />;
}
