// Símbolo da marca: meio sol (sun) sobre a linha do horizonte (ink).
// Usa as variáveis de tema, então serve para claro e escuro sem dois arquivos.
export function Simbolo({ tamanho = 26 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Seu Dia"
      fill="none"
    >
      <path d="M10 31a14 14 0 0 1 28 0Z" fill="var(--sun)" />
      <line
        x1="4"
        y1="33"
        x2="44"
        y2="33"
        stroke="var(--ink)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
