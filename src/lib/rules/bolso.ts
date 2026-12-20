/** Resumo do Meu Bolso que o Seu Dia mostra: só leitura, poucos números. */
export type ContaProxima = {
  nome: string;
  credor: string | null;
  valor: number;
  vencimento: string | null;
};

export type ResumoBolso = {
  hoje: string;
  podeGastarHoje: number;
  gastoHoje: number;
  disponivelNoMes: number;
  gastosDoMes: number;
  proximasContas: ContaProxima[];
};

const numero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const dia = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Confere o que chegou do Meu Bolso. Se algo não bate, devolve null em vez de mostrar número errado. */
export function lerResumoBolso(bruto: unknown): ResumoBolso | null {
  if (!bruto || typeof bruto !== "object") return null;
  const r = bruto as Record<string, unknown>;
  if (
    !dia(r.hoje) ||
    !numero(r.podeGastarHoje) ||
    !numero(r.gastoHoje) ||
    !numero(r.disponivelNoMes) ||
    !numero(r.gastosDoMes) ||
    !Array.isArray(r.proximasContas)
  ) {
    return null;
  }
  const contas: ContaProxima[] = [];
  for (const c of r.proximasContas.slice(0, 5)) {
    if (!c || typeof c !== "object") return null;
    const x = c as Record<string, unknown>;
    if (typeof x.nome !== "string" || !numero(x.valor)) return null;
    contas.push({
      nome: x.nome.slice(0, 80),
      credor: typeof x.credor === "string" ? x.credor.slice(0, 80) : null,
      valor: x.valor,
      vencimento: dia(x.vencimento) ? x.vencimento : null,
    });
  }
  return {
    hoje: r.hoje,
    podeGastarHoje: r.podeGastarHoje,
    gastoHoje: r.gastoHoje,
    disponivelNoMes: r.disponivelNoMes,
    gastosDoMes: r.gastosDoMes,
    proximasContas: contas,
  };
}

export function reais(v: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

const MS_DIA = 86_400_000;

/** "vence hoje", "vence amanhã", "vence em 3 dias", "venceu há 2 dias" (datas de dia, sem fuso). */
export function quandoVence(vencimento: string | null, hoje: string): string {
  if (!vencimento) return "sem data";
  const d = Math.round(
    (Date.parse(`${vencimento}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / MS_DIA,
  );
  if (d === 0) return "vence hoje";
  if (d === 1) return "vence amanhã";
  if (d > 1) return `vence em ${d} dias`;
  if (d === -1) return "venceu ontem";
  return `venceu há ${-d} dias`;
}

/** Dias até vencer (negativo se já venceu); null se a conta não tem data. */
export function diasParaVencer(vencimento: string | null, hoje: string): number | null {
  if (!vencimento) return null;
  return Math.round(
    (Date.parse(`${vencimento}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / MS_DIA,
  );
}

/** Quanto do mês já foi gasto (0 a 1), sobre o que havia para gastar. Sem base, não desenha. */
export function fracaoGastaNoMes(
  gastosDoMes: number,
  disponivelNoMes: number,
): number | null {
  const total = gastosDoMes + Math.max(disponivelNoMes, 0);
  if (total <= 0) return null;
  return Math.min(Math.max(gastosDoMes / total, 0), 1);
}
