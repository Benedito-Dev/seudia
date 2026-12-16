# AnelDoDia

Anel de progresso dos hábitos do dia, com a contagem ao lado: a primeira coisa que a pessoa lê ao abrir o app.

- **Anatomia:** card `surface` com borda `border`, raio `radius-xl`, padding `space-4`; anel de 88px (`ring-lg`) à esquerda; contagem em `number-xl` e legenda em `label`/`muted` à direita.
- **Desenho:** SVG viewBox 64, raio 26, traço 7. Trilho em `progress-track`; arco em `progress`, começando no topo (`rotate(-90 32 32)`), `stroke-linecap: round`, comprimento = 163.4 × feitos ÷ total, com transição de 0.4s.
- **Estados:** vazio (só trilho; esconda o arco, porque a ponta arredondada vira um ponto); parcial; **completo**: anel inteiro + check (`progress`, traço 5) dentro, card em `progress-soft` com borda `progress-soft-border` e legenda "dia fechado".
- **Não faça:** anel laranja (laranja é "agora", não "feito"); preencher o círculo inteiro no completo (vira uma bola sem leitura).
- **Quem usa fornece:** feitos, total e o texto da legenda.
