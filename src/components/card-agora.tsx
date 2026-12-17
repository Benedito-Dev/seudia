import Link from "next/link";
import { horaCurta } from "@/lib/rules/dia";
import type { Agora } from "@/lib/rules/rotina";
import styles from "./card-agora.module.css";

export function CardAgora({ agora }: { agora: Agora }) {
  if (agora.tipo === "nenhum") return null;
  const { bloco } = agora;
  const rotulo =
    agora.tipo === "atual"
      ? `AGORA · ${horaCurta(bloco.startMin)} – ${horaCurta(bloco.endMin)}`
      : `PRÓXIMO · ${horaCurta(bloco.startMin)}`;

  return (
    <Link href="/rotina" className={styles.card}>
      <span className={styles.textos}>
        <span className={`t-micro ${styles.rotulo}`}>{rotulo}</span>
        <span className="t-body-strong">{bloco.name}</span>
      </span>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <path
          d="M7 4l6 6-6 6"
          fill="none"
          stroke="var(--now-label)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </Link>
  );
}
