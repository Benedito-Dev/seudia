// Símbolo da marca: sol redondo com duas ondas de horizonte.
// Usa as variáveis de tema, então serve para claro e escuro sem dois arquivos.
export function Simbolo({ tamanho = 26 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 32 32"
      role="img"
      aria-label="Seu Dia"
      fill="none"
    >
      <circle cx="16" cy="16" r="13" fill="var(--sun)" />
      <path
        d="M3.5 19c4-3 8-3 12.5 0s8.5 3 12.5 0"
        stroke="#fff"
        strokeOpacity="0.4"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M3 24c4-3 8-3 13 0s9 3 13 0"
        stroke="#fff"
        strokeOpacity="0.75"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
