import type { Metadata } from "next";
import { Simbolo } from "@/components/simbolo";
import { FormularioEntrar } from "./formulario";
import styles from "./entrar.module.css";

export const metadata: Metadata = { title: "Entrar · Seu Dia" };

export default function Entrar() {
  return (
    <main className={styles.tela}>
      <div className={styles.marca}>
        <Simbolo tamanho={40} />
        <span className="t-logo">seu dia</span>
      </div>
      <FormularioEntrar />
    </main>
  );
}
