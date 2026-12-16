# ItemDeHabito

Linha tocável de um hábito do dia: um toque marca, outro desmarca.

- **Anatomia:** `<button aria-pressed>` de 48px de altura (acima de `touch-min`), largura total, raio `radius-md`, padding lateral 14px, gap `space-3` entre ícone (22px) e nome (`body`). Itens empilhados com 6px de gap.
- **Pendente** (`aria-pressed="false"`): fundo `surface`, borda `border`, texto `ink`, círculo vazio em `open-ring` (traço 1.5).
- **Concluído** (`aria-pressed="true"`): fundo `surface-done`, borda `border-done`, texto `muted`, círculo cheio `progress` com check `on-progress`. O feito recua; o que falta fica em destaque.
- **Comportamento:** o toque atualiza o AnelDoDia na hora. Sem confirmação, sem desfazer em toast: tocar de novo desfaz.
- **Quem usa fornece:** nome do hábito, estado, ação de alternar.
