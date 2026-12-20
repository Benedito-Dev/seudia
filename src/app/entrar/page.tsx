import type { Metadata } from "next";
import { EntrarInterativo } from "./entrar-interativo";

export const metadata: Metadata = { title: "Entrar · Seu Dia" };

export default function Entrar() {
  return <EntrarInterativo />;
}
