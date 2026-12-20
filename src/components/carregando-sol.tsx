import styles from "./carregando-sol.module.css";

const FRASES = ["Acordando o sol", "Arrumando seu dia", "Quase lá"];

/**
 * Loading da marca: o sol sobe devagar sobre o horizonte.
 * Só aparece se a tela demorar (300 ms); carregamento rápido não pisca nada.
 * `semAtraso` existe para a página de pré-visualização.
 */
export function CarregandoSol({ semAtraso = false }: { semAtraso?: boolean }) {
  return (
    <div
      className={`${styles.area} ${semAtraso ? styles.semAtraso : ""}`}
      role="status"
      aria-label="Carregando"
    >
      <div className={styles.palco}>
        <span className={styles.brilho} />
        <svg width="72" height="72" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <g className={styles.sol}>
            <circle cx="16" cy="16" r="13" fill="var(--sun)" />
            <g className={styles.ondas}>
              <path
                d="M-13 19c4-3 8-3 12.5 0s8.5 3 12.5 0 8.5-3 12.5 0 8.5 3 12.5 0 8.5-3 12.5 0"
                stroke="#fff"
                strokeOpacity="0.4"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M-13 24c4-3 8-3 13 0s9 3 13 0 9-3 13 0 9 3 13 0 9-3 13 0"
                stroke="#fff"
                strokeOpacity="0.75"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </g>
        </svg>
      </div>
      {/* Frases curtas que trocam sozinhas, só com CSS. */}
      <div className={styles.frases} aria-hidden="true">
        {FRASES.map((frase, i) => (
          <span
            key={frase}
            className={styles.frase}
            style={{ animationDelay: `${i * 2.4}s` }}
          >
            {frase}
          </span>
        ))}
      </div>
    </div>
  );
}
