import { BarraDeNavegacao } from "@/components/barra-de-navegacao";
import { sair } from "../entrar/acoes";
import styles from "./app.module.css";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.app}>
      <main className={styles.conteudo}>
        {children}
        {/* Fica no layout, não na tela Hoje: dá para sair mesmo se o banco falhar. */}
        <form action={sair} className={styles.sair}>
          <button type="submit" className="t-label">
            Sair
          </button>
        </form>
      </main>
      <BarraDeNavegacao />
    </div>
  );
}
