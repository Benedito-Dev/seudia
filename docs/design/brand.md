# Seu Dia

Seu Dia é o sistema da sua vida num dia só: hábitos, cronograma, comida e dinheiro, com uma trilha de hábitos que você destrava um de cada vez. Nasceu dos hábitos do livro *Hackeando Tudo*, mas é um produto próprio. Este é o design system dele: a referência que telas, protótipos e código (Next.js) seguem.

## Essência

- **Todo dia é um recomeço.** O símbolo é um sol nascendo na linha do horizonte. O app abre de manhã com "Bom dia." e fecha à noite com o dia completo.
- **Sério e premium, nunca frio.** Papel quente no claro, grafite no escuro, uma serifa elegante só na marca.
- **De relance.** A pessoa abre o app várias vezes por dia. Em meio segundo ela precisa saber quanto já fez e o que falta.

## Princípios

1. **Cada cor tem um trabalho.** `sun` (laranja) é a marca e o **agora**: o que te chama. `progress` (verde-água) é o que **já foi feito**: anel, checks, dia fechado. Nunca troque os papéis: laranja nunca marca conclusão, verde nunca marca pendência.
2. **O que falta fica em destaque; o feito recua.** Hábito pendente: texto `ink` sobre `surface`. Hábito concluído: check em `progress`, texto `muted` sobre `surface-done` (no escuro, mais apagado).
3. **Serifa só na marca.** `display` (Fraunces) aparece no logotipo e na saudação. Números, listas, horários e botões são sempre `sans` (Inter), com algarismos tabulares.
4. **Recompensa discreta.** Fechar o dia (5 de 5) troca o card do anel para `progress-soft` com um check dentro do anel. Nada de confete.
5. **Calma à noite.** No escuro nada grita: o card AGORA vira brasa (`now-bg`) com rótulo em `now-label`, em vez de um bloco laranja chapado.

## Cores

Dois temas, mesmos nomes: `light` (Claro) e `dark` (Escuro). O app segue o tema do sistema e permite alternar.

| Token | Claro | Escuro | Papel |
| --- | --- | --- | --- |
| `bg` | #FAF7F2 | #0F1113 | Fundo da página |
| `surface` | #FFFFFF | #191C1F | Cards, itens pendentes |
| `surface-done` | #FFFFFF | #14171A | Item concluído |
| `ink` | #1B1A17 | #EEF1EF | Texto principal |
| `muted` | #5F594F | #8E9592 | Texto secundário |
| `sun` | #E0772F | #F29A52 | Marca e agora (preenchimento) |
| `sun-text` | #B4531A | #F29A52 | Laranja como texto |
| `progress` | #1E9E85 | #4FD1B5 | Feito (gráfico e preenchimento) |
| `now-bg` | #1B1A17 | #261C13 | Card AGORA |

Contraste: `muted` passa 4.5:1 nos dois temas. `sun` no claro tem 2.9:1 sobre `bg`: use só como preenchimento ou no símbolo, e `sun-text` quando o laranja for texto. `progress` no claro tem 3.3:1: serve para anel e check, nunca para texto pequeno.

## Tipografia

- `display`: **Fraunces** 600 (Google Fonts). Estilos `logo` e `greeting`.
- `sans`: **Inter** 400/500/600 (Google Fonts). Todo o resto: `number-xl`, `title`, `body-strong`, `body`, `label`, `overline`, `micro`.
- Números sempre com `font-variant-numeric: tabular-nums`.

## Logo

- Símbolo: meio sol (`sun`) sobre uma linha de horizonte (`ink`), traço de 3px num quadro de 48. Arquivos em **Logos**: `simbolo-claro.svg` e `simbolo-escuro.svg`.
- Logotipo: "seu dia" em minúsculas, estilo `logo`, à direita do símbolo, com 12px de espaço.
- No app, o símbolo pequeno (26px) fica ao lado da data no topo da tela Hoje.

## Ícones

Traço de 1.8px, pontas e cantos arredondados, sem preenchimento (exceto check concluído), 22px. Cor `ink` quando ativo, `muted` quando inativo. Sem emoji.

## Componentes

Cada um tem prévia e guia na aba Componentes.

- **AnelDoDia**: anel de progresso dos hábitos do dia, com a contagem ao lado.
- **ItemDeHabito**: linha tocável de 48px com check e nome; estados pendente e concluído.
- **CardAgora**: o bloco atual da Rotina ("AGORA · 17:00 – 18:00 · Programar").
- **BarraDeNavegacao**: Hoje, Trilha, Rotina, Bolso.

## Voz

Português do Brasil, segunda pessoa ("seu dia", "você"), frases curtas e diretas. Rótulos em caixa alta só no estilo `overline`/`micro`. Saudação com ponto final: "Bom dia." Nada de culpa: "3 de 5" em vez de "faltam 2".

## Para desenvolvedores (Next.js)

- Carregue as fontes com `next/font/google` (`Inter` e `Fraunces`) e exponha como `--font-sans` e `--font-display`.
- Use os tokens como variáveis CSS (`var(--progress)`, `var(--sun)`), com os valores do tema em `[data-theme="dark"]` no `<html>`. Padrão: seguir `prefers-color-scheme`; o botão de tema grava a escolha da pessoa.
- Telas do celular: margem lateral `space-5`, topo `space-6`, seções separadas por `space-4`. Alvo de toque mínimo `touch-min` (44px).
- O anel: SVG com viewBox 64, raio 26, traço `ring-stroke`; progresso via `stroke-dasharray` (circunferência 163.4), iniciando no topo (`rotate(-90)`), com transição de 0.4s.
