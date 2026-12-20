import type { Metadata } from "next";
import { SenhaInterativa } from "./senha-interativa";

export const metadata: Metadata = { title: "Esqueci a senha · Seu Dia" };

export default function EsqueciASenha() {
  return <SenhaInterativa />;
}
