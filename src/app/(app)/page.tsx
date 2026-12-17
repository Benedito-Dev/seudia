import { Suspense } from "react";
import { connection } from "next/server";
import { PainelHoje } from "@/components/painel-hoje";
import { verHoje } from "@/server/hoje";
import styles from "./hoje.module.css";

async function ConteudoHoje() {
  await connection(); // o "agora" muda a cada requisição
  const hoje = await verHoje();
  return <PainelHoje hoje={hoje} />;
}

function Esqueleto() {
  return (
    <div className={styles.esqueleto} aria-hidden="true">
      <div className={styles.linha} style={{ height: 44 }} />
      <div className={styles.linha} style={{ height: 38, width: "60%" }} />
      <div className={styles.linha} style={{ height: 120 }} />
      <div className={styles.linha} style={{ height: 48 }} />
      <div className={styles.linha} style={{ height: 48 }} />
      <div className={styles.linha} style={{ height: 48 }} />
    </div>
  );
}

export default function Hoje() {
  return (
    <Suspense fallback={<Esqueleto />}>
      <ConteudoHoje />
    </Suspense>
  );
}
