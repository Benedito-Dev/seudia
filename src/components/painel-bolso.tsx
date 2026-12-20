import {
  diasParaVencer,
  fracaoGastaNoMes,
  quandoVence,
  reais,
  type ResumoBolso,
} from "@/lib/rules/bolso";
import ui from "./ui.module.css";
import styles from "./painel-bolso.module.css";

function Topo() {
  return (
    <h1 className="t-screen-title" style={{ margin: 0 }}>
      Bolso
    </h1>
  );
}

export function PainelBolso({ resumo }: { resumo: ResumoBolso }) {
  const {
    podeGastarHoje,
    gastoHoje,
    disponivelNoMes,
    gastosDoMes,
    proximasContas,
    hoje,
  } = resumo;
  const fracao = fracaoGastaNoMes(gastosDoMes, disponivelNoMes);
  const estourou = podeGastarHoje < 0;

  return (
    <div className={`${ui.pagina} ${styles.grade}`}>
      <Topo />

      <div className={styles.colunas}>
        <section className={styles.hoje} aria-labelledby="t-hoje">
          <span id="t-hoje" className={`t-overline ${styles.hojeRotulo}`}>
            Pode gastar hoje
          </span>
          <span className={styles.hojeValor}>{reais(Math.max(podeGastarHoje, 0))}</span>
          <span className={styles.hojeNota}>
            {estourou
              ? "O limite de hoje já passou."
              : gastoHoje > 0
                ? `Você já gastou ${reais(gastoHoje)} hoje.`
                : "Você ainda não gastou nada hoje."}
          </span>
        </section>

        <section className={`${ui.cartao} ${styles.mes}`} aria-labelledby="t-mes">
          <span id="t-mes" className="t-overline">
            Este mês
          </span>
          <div className={styles.numeros}>
            <div className={styles.numero}>
              <span className={styles.valorGrande}>{reais(disponivelNoMes)}</span>
              <span className="t-label">ainda disponível</span>
            </div>
            <div className={styles.numero}>
              <span className={styles.valorGrande}>{reais(gastosDoMes)}</span>
              <span className="t-label">já gasto</span>
            </div>
          </div>
          {fracao !== null ? (
            <div
              className={styles.trilho}
              role="progressbar"
              aria-label="Parte do mês já gasta"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(fracao * 100)}
            >
              <div
                className={styles.enchimento}
                style={{ width: `${Math.round(fracao * 100)}%` }}
              />
            </div>
          ) : null}
        </section>

        <section
          className={`${ui.cartao} ${styles.contasCartao}`}
          aria-labelledby="t-contas"
        >
          <span id="t-contas" className="t-overline">
            Próximas contas
          </span>
          {proximasContas.length === 0 ? (
            <p className={styles.vazio}>Nenhuma conta para pagar por enquanto.</p>
          ) : (
            <ul className={styles.contas}>
              {proximasContas.map((c, i) => {
                const d = diasParaVencer(c.vencimento, hoje);
                const urgente = d !== null && d <= 1;
                return (
                  <li key={`${c.nome}-${i}`} className={styles.conta}>
                    <span className={styles.contaTexto}>
                      <span className={`t-body-strong ${styles.contaNome}`}>
                        {c.nome}
                      </span>
                      <span className={`t-label ${styles.contaCredor}`}>
                        {c.credor ?? " "}
                      </span>
                    </span>
                    <span className={styles.contaDireita}>
                      <span className={`t-body-strong ${styles.valor}`}>
                        {reais(c.valor)}
                      </span>
                      <span className={urgente ? styles.vencendo : styles.vence}>
                        {quandoVence(c.vencimento, hoje)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <p className="t-label" style={{ margin: 0 }}>
        Só para olhar. Para lançar ou pagar, use o Meu Bolso.
      </p>
    </div>
  );
}

export function BolsoFora() {
  return (
    <div className={`${ui.pagina} ${styles.grade}`}>
      <Topo />
      <p className={ui.erro}>
        Não consegui buscar o Meu Bolso agora. Tente de novo daqui a pouco.
      </p>
    </div>
  );
}
