import styles from "./anel-do-dia.module.css";

type Props = {
  feitos: number;
  total: number;
  completo: boolean;
  arco: string;
  legenda: string;
};

export function AnelDoDia({ feitos, total, completo, arco, legenda }: Props) {
  return (
    <div className={`${styles.card} ${completo ? styles.completo : ""}`}>
      <div className={styles.anel}>
        <svg width="88" height="88" viewBox="0 0 64 64" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="var(--progress-track)"
            strokeWidth="7"
          />
          {/* Com zero feitos o arco some: a ponta arredondada viraria um ponto. */}
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="var(--progress)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={arco}
            strokeOpacity={feitos > 0 ? 1 : 0}
            transform="rotate(-90 32 32)"
            className={styles.arco}
          />
        </svg>
        {completo ? (
          <svg
            className={styles.check}
            width="88"
            height="88"
            viewBox="0 0 64 64"
            aria-hidden="true"
          >
            <path
              d="M22 33l7 7 13-15"
              fill="none"
              stroke="var(--progress)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </div>
      <div className={styles.texto}>
        <span className="t-number-xl" aria-label={`${feitos} de ${total}`}>
          {feitos}/{total}
        </span>
        <span className="t-label">{legenda}</span>
      </div>
    </div>
  );
}
