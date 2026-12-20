import { AtalhosDeTeclado } from "@/components/atalhos-de-teclado";
import { BarraDeNavegacao } from "@/components/barra-de-navegacao";
import { BotaoSair } from "@/components/botao-sair";
import styles from "./app.module.css";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.app}>
      <AtalhosDeTeclado />
      <main className={styles.conteudo}>{children}</main>
      <BarraDeNavegacao
        rodape={<BotaoSair variante="lateral" classe={styles.sairLateral} />}
      />
    </div>
  );
}
