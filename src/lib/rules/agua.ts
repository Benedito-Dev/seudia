const casas = (n: number) => String(n).replace(".", ",");

/** "1,5 L", "2 L", "0,25 L". */
export function litros(copos: number, cupMl: number): string {
  const l = (copos * cupMl) / 1000;
  return `${casas(Number(l.toFixed(2)))} L`;
}

export function faltamCopos(copos: number, meta: number): number {
  return Math.max(0, meta - copos);
}
