# Seu Dia — Brief técnico do MVP

Dec 15, 2026 @Benedito

## Visão do produto

Seu Dia é um app pessoal (PWA instalável no iPhone) que organiza o dia inteiro em um lugar: hábitos em trilha, rotina em blocos com lembretes, corpo (treino, água, refeições) e dinheiro do dia. Nasceu dos hábitos do livro *Hackeando Tudo*, mas é produto próprio, com textos próprios. O primeiro usuário é o Benedito; a arquitetura já nasce pensando em vender depois.

**Princípios que o código precisa respeitar:**

- **Um hábito de cada vez.** Hábitos novos só entram pela trilha, quando os atuais estão firmes.
- **De relance.** A tela Hoje responde em meio segundo: quanto já fiz e o que falta.
- **Cada cor tem um trabalho.** Laranja (`sun`) = marca e agora; verde-água (`progress`) = feito. Nunca trocar os papéis.
- **O feito recua, o pendente se destaca.**
- **Agentes são clientes de primeira classe.** Tudo que a interface faz, o servidor MCP também faz.
- **Meu Bolso vira módulo.** O Seu Dia usa o mesmo banco e a mesma lógica do Meu Bolso; nada de reescrever as regras financeiras.

## Escopo do MVP

O MVP tem 11 telas, todas desenhadas e navegáveis no [canvas de design](https://claude.ai/artifact/1KNCchca4Sv1pDdQ4yF5QZ). Cores, fontes, espaçamentos e componentes estão no [design system Seu Dia](https://claude.ai/artifact/6tzW1yJisbThoaYndViwc5): use os tokens dele como variáveis CSS, nunca valores soltos.

| Tela | O que faz | Artboard no canvas |
| --- | --- | --- |
| Hoje | Anel do dia, hábitos tocáveis, card Agora, atalho Corpo, botão +, engrenagem | ProtoOpcao2 |
| Trilha | Próximo destrave (7 dias), hábitos ativos, biblioteca por área | Trilha |
| Detalhe do hábito | Frequência, meta, lembrete; definir como próximo ou pôr na fila | Habito |
| Rotina | Semana + blocos do dia, lembrete por bloco | Agenda |
| Novo bloco | Nome, horário, dias, lembrete, hábito ligado, checagem de conflito | NovoBloco |
| Corpo | Série diária de treino, água com meta editável, 4 refeições | Corpo |
| Registro rápido (+) | Gasto, comida, treino extra, nota | Registro |
| Bolso | Hoje / Mês / Metas, lançar gasto, pagar conta | Bolso |
| Fechar o dia | Resumo, marcar o que faltou, done-list, enviar relatório | FecharDia |
| Primeiro acesso | 6 passos: boas-vindas, nome, rotina, 3 hábitos, instalar + avisos, pronto | PrimeiroAcesso |
| Ajustes | Parceiro, lembretes, horário de fechar, descanso, tema, conexões | Ajustes |

Todas as telas existem em tema claro e escuro; o padrão segue o sistema. Tamanho de referência: 390 × 844 (iPhone).

## Regras de produto

Estas regras são a lógica do app. Ficam no servidor (não só na interface), porque o MCP também as aplica.

**Trilha**

1. O primeiro acesso ativa de 1 a 3 hábitos.
2. Um **dia firme** = todos os hábitos ativos cumpridos no dia.
3. **7 dias firmes seguidos** destravam o próximo hábito da fila. Um dia não firme zera a contagem.
4. O usuário escolhe o próximo destrave a qualquer momento (biblioteca → Definir como próximo). Trocar o próximo **não zera** a contagem; o anterior volta pra fila.
5. O hábito destravado entra nos ativos na manhã seguinte ao 7º dia.

**Dia**

1. O dia vai de 00:00 a 23:59 no fuso do usuário (America/Fortaleza ou America/Sao\_Paulo; guardar o fuso no usuário).
2. **Fechar o dia** cria um registro imutável: hábitos feitos, done-list, blocos cumpridos, gasto do dia. Em seguida aplica a regra da trilha e monta o dia seguinte.
3. Se o usuário não fechar, o dia fecha sozinho à meia-noite com o que estiver marcado. A done-list de ontem pode ser escrita na manhã seguinte; hábitos de ontem não podem mais ser marcados.

**Rotina**

1. Cada bloco tem nome, início, fim, dias da semana, lembrete (sem, na hora, 5 ou 15 min antes) e, opcionalmente, um hábito ligado.
2. Bloco ligado a hábito é cumprido quando o hábito é marcado.
3. Blocos não podem se sobrepor.
4. Depois de um bloco de Treino, o próximo começa no mínimo 30 min depois.
5. A rotina padrão é por dia da semana (seg/qua/sex diferente de ter/qui, por exemplo).

**Corpo**

1. **Série diária de treino**: lista fixa de exercícios com meta (repetições ou minutos). O hábito Treino é cumprido quando todos os itens da série são marcados.
2. **Extra** é exceção: registrado no dia, não altera a série nem o hábito.
3. **Editar série** muda a lista e as metas a partir do dia seguinte.
4. Um dia de descanso por semana (padrão domingo): nele, Treino não conta para o dia firme.
5. Água: meta em copos (padrão 6) × tamanho do copo (200, 250 ou 300 ml). Os copos do dia ficam no check-in do hábito de água.
6. Refeições: café, almoço, lanche, jantar; texto livre, sem calorias no MVP.

**Relatório**

Ao fechar o dia, monta a mensagem e abre o WhatsApp com o texto pronto (`https://wa.me/<número>?text=<mensagem>`). Exemplo: "Seu Dia · seg 14/12 — 5/5 hábitos · 3 de 4 blocos · Done-list: … · Sequência: 4 dias".

## Stack e arquitetura

A stack repete a do Meu Bolso para que os dois virem um app só sem migração: Next.js na Vercel com o mesmo banco Neon.

| Camada | Escolha | Por quê |
| --- | --- | --- |
| App | Next.js (App Router) + TypeScript, Server Components e Server Actions | Mesma base do Meu Bolso |
| Hospedagem | Vercel | Já é onde o Meu Bolso roda |
| Banco | Neon Postgres, **mesmo projeto do Meu Bolso**, schema novo `seudia` | Um banco só; o Bolso lê e escreve direto nas tabelas que já existem |
| ORM | Prisma (o mesmo do Meu Bolso) | Evita duas camadas de acesso ao mesmo banco |
| Estilo | Tokens do design system como variáveis CSS em `globals.css`, `[data-theme="dark"]` no `<html>` | Claro e escuro saem dos mesmos nomes |
| Fontes | `next/font/google`: Inter e Fraunces | Sem flash de fonte |
| PWA | `manifest.webmanifest` (display standalone, ícones com o símbolo) + service worker | Instalar no iPhone é obrigatório para receber avisos |
| Avisos | Web Push com chaves VAPID (biblioteca `web-push`); assinaturas salvas no banco | No iPhone, só funciona com o app na tela de início (iOS 16.4 ou mais novo) |
| Agendador | Rota `/api/cron/lembretes` chamada a cada minuto | Dispara lembretes de bloco, água e fechamento |
| Acesso | MVP de um usuário: login com senha única e cookie httpOnly assinado | Os dados (inclusive financeiros) não podem ficar abertos |
| Datas | Tudo salvo em UTC; cálculos de dia no fuso do usuário (`date-fns-tz`) | O "dia" depende do fuso |
| Agentes | Rota `/api/mcp` com o SDK oficial de MCP (HTTP), protegida por token | O Duet e o Claude usam o app como a interface usa |

**Pontos a confirmar antes de codar:**

- [x] ORM do Meu Bolso: Prisma (confirmado).
- [ ] Se o plano da Vercel permite cron de minuto em minuto. Se não, usar um agendador externo (por exemplo Upstash QStash) chamando a mesma rota.
- [ ] Mesmo sendo um usuário só, toda tabela nasce com `user_id`. Assim, vender depois não exige migrar dados.

## Modelo de dados (schema `seudia`)

Todas as tabelas têm `id`, `created_at` e `updated_at`; todas, menos `users`, têm `user_id`. Em `users`, o `id` é o id do usuário. Datas de dia (`date`) são o dia local do usuário; horários de rotina são minutos desde 00:00. Dinheiro não tem tabela aqui: vem das tabelas do Meu Bolso.

| Tabela | Campos principais | Observações |
| --- | --- | --- |
| `users` | `email` (único), `password_hash` (argon2), `name`, `timezone`, `close_min`, `rest_weekday`, `partner_name`, `partner_phone`, `send_report`, `water_goal_cups`, `cup_ml`, `theme`, `notify_blocks`, `notify_water` | Uma linha por usuário; o `id` é o id do usuário; é o que a tela Ajustes edita |
| `habits` | `name`, `area`, `description`, `frequency`, `per_week`, `measure` (feito, quantidade, minutos), `target`, `unit`, `status` (biblioteca, fila, próximo, ativo, pausado), `queue_position`, `activated_at` | Só um hábito com status próximo por usuário. Só um hábito `auto_source = agua` por usuário |
| `habit_checkins` | `habit_id`, `date`, `value`, `done` | Único por (`habit_id`, `date`). No hábito de água, `value` guarda os copos do dia |
| `routine_blocks` | `name`, `start_min`, `end_min`, `weekdays` (array 0–6), `reminder_offset` (nulo, 0, 5, 15), `habit_id`, `kind` (normal, treino, fechar) | Validação de sobreposição e dos 30 min depois do treino no servidor |
| `workout_exercises` | `name`, `target`, `unit` (repetições, minutos), `step`, `position`, `valid_from`, `valid_until` | A série é versionada: editar fecha a versão atual e abre outra a partir de amanhã |
| `workout_logs` | `date`, `exercise_id`, `name`, `value`, `is_extra`, `done` | Extras têm `exercise_id` nulo e `is_extra` verdadeiro |
| `meals` | `date`, `slot` (café, almoço, lanche, jantar), `description`, `eaten_at` |  |
| `notes` | `date`, `text` | Rascunho do dia aberto. Ao fechar o dia, vira `done_list` e é apagada |
| `day_closes` | `date`, `habits_done`, `habits_total`, `firm`, `blocks_done`, `blocks_total`, `done_list`, `spent_cents`, `streak_after`, `closed_by` (usuário, automático), `closed_at` | Imutável; só `done_list` aceita edição até o fim do dia seguinte. Única fonte da done-list depois de fechar |
| `sessions` | `user_id`, `token_hash`, `user_agent`, `last_seen_at`, `expires_at` | Uma por aparelho. O cookie leva um token aleatório; só o hash fica aqui. Vale 7 dias e renova ao usar. Apagar a linha derruba o aparelho |
| `email_codes` | `email`, `purpose` (cadastro, senha), `code_hash`, `password_hash`, `attempts`, `ip`, `expires_at`, `used_at` | Código de 6 dígitos enviado por e-mail, vale 10 minutos, 5 tentativas. Só o hash fica no banco. No cadastro, a senha escolhida espera aqui (em hash) até o código ser confirmado. Limite de 3 pedidos por e-mail e 10 por IP por hora |
| `login_attempts` | `ip`, `email`, `created_at` | Erros de login (sem `user_id`). Bloqueio progressivo por IP e por e-mail; apaga com mais de 24 h |
| `push_subscriptions` | `endpoint`, `keys`, `user_agent` | Uma por aparelho |
| `notification_log` | `kind`, `ref_id`, `scheduled_for`, `sent_at` | Evita aviso duplicado quando o cron roda de novo |

A sequência da trilha é derivada de `day_closes` (dias firmes seguidos até hoje), não guardada solta.

## Integração com o Meu Bolso

O Seu Dia lê e escreve nas tabelas do Meu Bolso, no mesmo banco Neon, reaproveitando as funções de regra que o Meu Bolso já tem. Nada de cópia de dados ou sincronização.

**O que a aba Bolso faz no MVP:**

| Ação | Equivalente no Meu Bolso hoje |
| --- | --- |
| Mostrar "pode gastar hoje", disponível no mês, gastos do dia | `ver_resumo` |
| Lançar gasto (valor, categoria, descrição) | `lancar_gasto` |
| Botões de gasto rápido | `listar_botoes` e `usar_botao` |
| Gastos por categoria com limite, contas fixas do mês | `relatorio_do_mes` |
| Marcar conta como paga | `pagar_conta` e `pagar_conta_fixa` |
| Dívida, plano, cofre, baú, dias sem cartão | `ver_resumo` |

Os nomes da coluna da direita são as ferramentas do servidor MCP do Meu Bolso. No código, chame as **mesmas funções internas** que essas ferramentas usam (extraídas para um pacote ou módulo compartilhado), não a API por HTTP.

**Fica no Meu Bolso por enquanto:** criar contas fixas, plano da dívida, categorias e limites, investimentos, backup. Migram para dentro do Seu Dia depois do MVP.

**Regra de privacidade:** o relatório pro parceiro mostra só o gasto do dia, nunca saldos, dívida ou contas.

## Notificações e textos

Cinco tipos de aviso no MVP. Tom: curto, segunda pessoa, sem culpa, sem ponto de exclamação.

| Tipo | Quando | Texto | Ao tocar, abre |
| --- | --- | --- | --- |
| Bloco | No início do bloco, ou 5/15 min antes | "Agora: Programar (17:30–18:30)" | Hoje |
| Treino | No início do bloco Treino | "Hora do treino: 5 exercícios na série de hoje" | Corpo |
| Água | A cada 2 h, das 9h às 21h, só se abaixo da meta | "Faltam 2 copos pra sua meta de água" | Corpo |
| Fechar o dia | No horário de fechar (padrão 22:00) | "Hora de fechar o dia" | Fechar o dia |
| Destrave | Manhã seguinte ao 7º dia firme | "Novo hábito liberado: Ler 10 páginas" | Trilha |

**Regras:**

- Nenhum aviso depois que o dia for fechado, até o primeiro bloco do dia seguinte.
- Nunca dois avisos no mesmo minuto: o de bloco ganha, o de água espera o próximo ciclo.
- Ajustes desliga avisos de bloco e de água separadamente. O de fechar o dia não desliga.
- Cada envio grava em `notification_log` para não repetir se o agendador rodar duas vezes.

## Servidor MCP para o Claude Duet

O app expõe um servidor MCP em `/api/mcp` para que o Claude Duet (ou qualquer cliente MCP) acompanhe o dia e cobre na hora certa. As ferramentas chamam as mesmas funções de servidor que a interface usa, então as regras são as mesmas.

| Ferramenta | O que faz | Tipo |
| --- | --- | --- |
| `ver_agora` | Bloco atual e próximo, hábitos pendentes, água, se o dia já foi fechado | Leitura |
| `ver_dia` | Resumo completo do dia (hábitos, blocos, treino, refeições, gasto) | Leitura |
| `ver_trilha` | Ativos, próximo destrave, dias firmes seguidos, fila | Leitura |
| `marcar_habito` | Marca ou desmarca um hábito de hoje | Escrita |
| `marcar_exercicio` | Marca um item da série de treino de hoje | Escrita |
| `registrar` | Comida, água, nota ou treino extra | Escrita |
| `lancar_gasto` | Repassa para a lógica do Meu Bolso | Escrita |
| `fechar_dia` | Fecha o dia com a done-list informada | Escrita |

**Segurança:** token secreto no cabeçalho, guardado em variável de ambiente. Nenhuma ferramenta apaga dados do usuário. O fechamento consome o rascunho de notas.

**Em aberto:** como o Duet agenda as verificações ainda precisa ser confirmado na documentação dele. Com `ver_agora` pronto, qualquer rotina de verificação de hora em hora funciona.

## Ordem de construção

Seis fases, cada uma termina com algo que o Benedito usa no celular. Não começar a próxima antes de a anterior estar no ar.

1. **Base.** Projeto Next.js, tokens do design system, fontes, tema claro e escuro, login de senha única, schema `seudia` no Neon, PWA instalável.
   - Pronto quando: o app abre pelo ícone na tela de início do iPhone, protegido por senha.
2. **Hoje + hábitos.** Tela Hoje com anel, hábitos tocáveis e card Agora; hábitos e rotina do Benedito já cadastrados por seed.
   - Pronto quando: marcar um hábito no celular persiste e o anel atualiza.
3. **Rotina + avisos.** Tela Rotina, Novo bloco com as validações, Web Push, agendador, Ajustes.
   - Pronto quando: o aviso "Agora: Programar" chega no iPhone no horário certo.
4. **Corpo + Registro.** Série de treino, água, refeições, botão + com as quatro opções.
   - Pronto quando: completar a série marca o hábito Treino sozinho.
5. **Fechar o dia + Trilha.** Fechamento, fechamento automático à meia-noite, regra dos 7 dias firmes, Trilha, Detalhe do hábito, relatório por WhatsApp.
   - Pronto quando: 7 dias firmes seguidos destravam o próximo hábito.
6. **Bolso + MCP.** Aba Bolso ligada às funções do Meu Bolso; servidor MCP; Primeiro acesso completo.
   - Pronto quando: um gasto lançado no Seu Dia aparece no Meu Bolso, e o Duet consegue ler `ver_agora`.

**Como pedir ao Claude Code:** uma fase por vez, apontando para este documento, o canvas e o design system, e pedindo um teste manual no celular ao final de cada fase.

## Fora do MVP

Fica para depois, de propósito:

- Contas de vários usuários, planos e pagamento (a base já tem `user_id` em tudo).
- Telas de configuração do Meu Bolso dentro do Seu Dia (contas fixas, plano da dívida, categorias, investimentos).
- Histórico em calendário e estatísticas de longo prazo.
- Contagem de calorias e tempo de tela.
- Envio automático do relatório pelo WhatsApp (no MVP, o app abre a conversa com o texto pronto).
- Biblioteca completa de hábitos escrita com textos próprios, inspirada no livro e sem copiar títulos ou numeração dele.
- Registro de marca no INPI (classes 9 e 42) e domínio `seudia.app`: fazer antes de divulgar.
