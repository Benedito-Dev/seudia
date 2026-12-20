import type { Metadata } from "next";
import { CadastroInterativo } from "./cadastro-interativo";

export const metadata: Metadata = { title: "Criar conta · Seu Dia" };

export default function CriarConta() {
  return <CadastroInterativo />;
}
