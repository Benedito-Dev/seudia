import Link from "next/link";
import styles from "./item-de-habito.module.css";

type Props = {
  nome: string;
  feito: boolean;
  aoTocar: () => void;
  /** Hábito que se marca sozinho: o toque abre essa tela em vez de marcar. */
  href?: string;
};

function Marca({ feito }: { feito: boolean }) {
  return feito ? (
    <svg width="22" height="22" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="8" fill="var(--progress)" />
      <path
        d="M5.5 9.2l2.3 2.3 4.7-4.9"
        fill="none"
        stroke="var(--on-progress)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 18 18" aria-hidden="true">
      <circle
        cx="9"
        cy="9"
        r="7.5"
        fill="var(--surface)"
        stroke="var(--open-ring)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ItemDeHabito({ nome, feito, aoTocar, href }: Props) {
  const classe = `${styles.item} ${feito ? styles.feito : ""}`;
  if (href) {
    return (
      <Link href={href} className={classe} style={{ textDecoration: "none" }}>
        <Marca feito={feito} />
        <span style={{ flex: 1 }}>{nome}</span>
        <span className="t-label">{feito ? "feito" : "abrir"}</span>
      </Link>
    );
  }
  return (
    <button type="button" aria-pressed={feito} onClick={aoTocar} className={classe}>
      <Marca feito={feito} />
      <span>{nome}</span>
    </button>
  );
}
