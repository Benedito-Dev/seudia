# Plano: banco do Seu Dia de 12 para 11 tabelas

Data: 2026-12-20. Estado: plano, nada executado. Nenhum arquivo de código, migração ou banco foi tocado para escrever este texto.

## Resumo em 6 linhas

1. `profiles` vira `users`. `users.id` passa a ser o id do usuário (o valor de `APP_USER_ID`). A coluna `user_id` some dessa tabela.
2. `water_logs` sai. Os copos do dia ficam em `habit_checkins.value`, no hábito com `auto_source = 'agua'`, qualquer que seja o status dele.
3. Ao fechar o dia, as notas do dia são copiadas para `day_closes.done_list` e apagadas na mesma transação. Depois disso, a única fonte é `done_list`.
4. As 11 tabelas finais: `users`, `habits`, `habit_checkins`, `routine_blocks`, `workout_exercises`, `workout_logs`, `meals`, `notes`, `day_closes`, `push_subscriptions`, `notification_log`.
5. Contagem: hoje são 12 (`profiles`, `habits`, `habit_checkins`, `routine_blocks`, `workout_exercises`, `workout_logs`, `water_logs`, `meals`, `notes`, `day_closes`, `push_subscriptions`, `notification_log`). Sai `water_logs` (-1). `profiles` só muda de nome (0). Total: 11.
6. A migração nova NÃO vai para a Neon sem o "pode" do Benedito. Só `prisma migrate deploy`, nunca `migrate dev` no banco compartilhado.

---

## Achados extras (o que o código mostrou além do que estava previsto)

Nenhum muda o escopo decidido. Os três primeiros mudam o jeito de escrever a migração ou os testes.

1. **A Neon real tem hábitos sem `auto_source`.** O `prisma/seed.ts` (linhas 142 a 149) diz: "Bancos semeados antes da Fase 4 não tinham o campo auto_source". A migração `20261217000000_fases_3_a_5` só cria a coluna vazia. Quem preenche é o seed, rodado depois. Se a migração de água procurar `auto_source = 'agua'` e o seed ainda não rodou, ela não acha o hábito e perde os copos. A migração nova precisa preencher `auto_source` sozinha antes de copiar (SQL na seção 3.3).
2. **PGlite não existe no repositório.** Não está no `package.json` nem no `package-lock.json`. Os testes de hoje (`src/lib/rules/*.test.ts`) são funções puras, sem banco. Os e2e usam `E2E_DATABASE_URL`. Para testar a migração e as transações é preciso instalar `@electric-sql/pglite` (Passo 0 da seção 6). Os arquivos em `src/server/*` importam `server-only`, que quebra fora do Next: o Vitest precisa de um alias para um arquivo vazio.
3. **`fechar.ts` apaga e recria as notas só para o `criarFechamento` lê-las** (`src/server/fechar.ts` linhas 158 a 168). A leitura das notas em `criarFechamento` (`src/server/manutencao.ts` linhas 79 a 82) está dentro de um `Promise.all`, fora de qualquer transação. Isso é a causa da divergência. A correção mexe nessas duas funções.
4. **A meta de água existe em dois lugares.** `users.water_goal_cups` (a verdade, editada em Corpo) e `habits.target` / nome do hábito ("Beber 6 copos d'água", criado pelo seed). `ajustarMetaDeAgua` (`corpo.ts` linha 185) só mexe no perfil. Se a meta virar 8, o hábito continua dizendo 6. Fora do escopo, mas vale uma linha de decisão (seção 9, item D8).
5. **Nenhum código pausa um hábito hoje.** A busca por `pausado` só acha rótulos e filtros (`trilha.ts` linha 94, `detalhe-do-habito.tsx` linhas 19, 34 e 60). O hábito de água só sai dos ativos por edição manual no banco ou por tela futura. Mesmo assim o requisito vale: `sincronizarHabitosAuto` (`corpo.ts` linha 49) só trabalha com hábitos `status: "ativo"`, e o hábito de água só vira ativo quando destravar pela trilha. Antes disso, hoje, a água funciona porque `water_logs` é independente. Depois da mudança, ela precisa continuar independente.
6. **O brief está desatualizado em dois pontos do modelo de dados.** A linha de `profiles` (brief linha 108) diz `close_time`, mas o schema usa `close_min`. E ela não lista `notify_blocks` e `notify_water`. Ao atualizar a tabela do brief, corrigir os dois.
7. **`/api/mcp` (Fase 6) hoje não teria como entrar.** O `matcher` de `src/proxy.ts` (linha 20) só libera `api/cron/`. A rota nova precisa ser liberada no `matcher` e proteger-se com token. Também: o brief (linha 178) promete "Nenhuma ferramenta apaga dados". A ferramenta `fechar_dia` passa a apagar notas (rascunho). Ajustar a frase do brief para "nenhuma ferramenta apaga dados do usuário além do rascunho de notas que o fechamento consome".
8. **`fecharDiasPendentes` usa `perfil.createdAt` como primeiro dia a fechar** (`manutencao.ts` linha 136) e fecha no máximo 62 dias por chamada. Como `users` nasce do `RENAME` de `profiles`, o `created_at` é preservado e nada muda. Se algum dia a linha de `users` for recriada com `created_at` antigo, o app fecha dias antigos sozinho. Não recriar a linha à mão.
9. **Neon compartilhada com o Meu Bolso.** Restaurar a Neon "no lugar" para desfazer a migração do Seu Dia desfaria também o Meu Bolso. O plano de reversão (seção 8.2) usa dump só do schema `seudia` e branch separada, nunca restauração do banco inteiro.
10. **O build da Vercel não roda migração** (`package.json`: `build` é só `next build`; `postinstall` só gera o client). Existe uma janela entre "migração aplicada" e "código novo no ar" em que o app antigo quebra (procura `profiles`). Com um usuário só, é aceitável se for rápida. Ordem na seção 6, Passo 8.
11. **Texto garbled em `.env.example` linha 2:** "Conexão coseudiam pool". Corrigir de passagem para "Conexão com pool".
12. **Quem consome `ctx.perfil`:** `hoje.ts` linha 83, `lembretes.ts` linhas 51 a 56, `corpo.ts` linhas 47, 78 a 79, 94 a 95, 172, `fechar.ts` linhas 53 a 54, 96 a 97, 136 a 137, `manutencao.ts` linhas 58 e 136. Todas continuam funcionando se o tipo mudar de `Profile` para `User` e o nome do campo `perfil` ficar. Recomendo não renomear o campo (diff menor, menos risco). Decisão D9.

---

## 1. Decisões já tomadas (não rediscutir)

| # | Decisão |
| - | --- |
| 1 | `profiles` vira `users`; `users.id` é o id do usuário; colunas de configuração ficam nela. |
| 2 | `water_logs` sai; copos em `habit_checkins.value` do hábito de água; meta e tamanho do copo ficam em `users`. |
| 3 | Fechar o dia copia as notas para `done_list` e as apaga na mesma transação; `notes` é só rascunho do dia aberto. |
| 4 | As outras 9 tabelas não mudam de forma. |

## 2. Pontos de atenção que mudam o desenho (recomendações)

### 2.1 Coluna `email` em `users`: não recomendo agora

- O login hoje compara com `APP_EMAIL` e `APP_PASSWORD` (`src/app/entrar/acoes.ts` linhas 46 a 62) e o cookie não carrega id nenhum (`src/lib/auth/sessao.ts`). Uma coluna `email` ficaria sem uso e criaria uma segunda fonte para o mesmo dado.
- Quando existirem vários usuários (fora do MVP), criar `email` único e `password_hash` numa migração própria, junto com a troca do login. Isso é migração simples (coluna nova, preenchida pelo seed), então adiar não custa nada.
- Se o Benedito quiser a coluna já: `email TEXT NULL` com índice único parcial `WHERE email IS NOT NULL`, preenchida pelo seed com `APP_EMAIL`, sem ser lida pelo login. Eu não faria.

### 2.2 FK `user_id -> users.id ON DELETE CASCADE`: recomendo SIM, mas numa migração separada, depois da principal

Por que sim: com a linha de `users` agora sendo o dono de tudo, o banco passa a impedir dado órfão (um `user_id` que não existe). Custa pouco com um usuário só.

Por que separada: a migração principal já faz três coisas (renomear, mover água, dropar tabela). Misturar FK dificulta achar a causa se algo falhar. A FK entra como `20261221000000_fk_user_id` (nome sugerido) só depois da principal estar verificada.

Riscos e como tratar:

| Risco | Onde aparece | Tratamento |
| --- | --- | --- |
| `APP_USER_ID` da Vercel diferente do `user_id` que está nas tabelas | A FK falha ao ser criada (linhas órfãs) | Antes: rodar a checagem de órfãos (seção 3.5). Se der resultado, parar e falar com o Benedito. |
| Seed cria hábitos antes de criar `users` | `prisma/seed.ts` hoje cria o perfil primeiro (linha 33), mas a ordem precisa ser garantida | O `upsert` de `users` continua sendo o primeiro comando do `main()`. Teste que roda o seed em banco vazio. |
| e2e e testes com `E2E_APP_USER_ID` sem linha em `users` | `e2e/*.spec.ts` assumem banco "já com o seed rodado" (`e2e/hoje.spec.ts` linha 4) | Já era requisito (sem perfil o app lança erro em `base.ts` linha 27). Só documentar que a linha de `users` é obrigatória. |
| Testes novos com PGlite criando dados com ids soltos | Os novos testes de servidor | Helper `criarUsuarioDeTeste()` chamado antes de qualquer dado. |
| Apagar a linha de `users` apaga TUDO em cascata | Qualquer `DELETE FROM users` | É o desenho desejado, mas é perigoso na Neon compartilhada. Não existe nenhuma tela ou ação que apague o usuário hoje (confirmado: só há `delete` de assinatura push, bloco e tentativas de login). Ninguém deve rodar `DELETE FROM users` à mão. |
| Prisma exige a relação declarada no schema | `schema.prisma` | Cada um dos 10 modelos ganha `user User @relation(fields: [userId], references: [id], onDelete: Cascade)` e `User` ganha as 10 listas inversas. Muda os tipos gerados, mas não os comandos usados no código. |
| Ligação com o Meu Bolso (Fase 6) | O Bolso tem usuário próprio | Antes da FK, confirmar com o Benedito se `seudia.users.id` deve ser igual ao id de usuário do Meu Bolso. Se for, melhor ainda: a FK não atrapalha. Se o Bolso mapear por outro caminho, a FK também não atrapalha. |

Recomendação final: fazer a FK, na migração 2, só depois da migração 1 aplicada e conferida na Neon. Precisa do "pode" do Benedito como a principal.

### 2.3 O que acontece se o hábito de água não existir

Regra proposta:

- **Leitura** (Corpo, Hoje, lembretes, MCP `ver_agora`): sem hábito de água, copos = 0. Não cria nada. Ler nunca escreve.
- **Escrita** (`definirCopos`): se não existir hábito com `auto_source = 'agua'` para o usuário, cria na hora com `status = 'biblioteca'`, nome "Beber água", área "Corpo", `measure = 'quantidade'`, `target = users.water_goal_cups`, `unit = 'copos'`. Em `biblioteca` ele não conta no dia firme e não aparece em Hoje, mas aparece na biblioteca da Trilha (ele já pode ser escolhido como próximo destrave, que é o desenho natural).
- Dois cliques simultâneos criando o hábito: o índice único parcial `habits_one_water_per_user` (seção 3.3) faz o segundo falhar com `P2002`; o código captura (já existe `ehViolacaoDeUnicidade` em `base.ts` linha 45) e lê o que foi criado.
- Alternativa (erro claro: "Crie o hábito de água na Trilha primeiro"): pior, porque a tela Corpo deixaria de funcionar num banco novo. Não recomendo. Decisão D2.

### 2.4 Por que `done` e `value` andam juntos

`done` do hábito de água continua sendo `copos >= users.water_goal_cups`, calculado na mesma gravação do `value`. Regra: o `value` é gravado SEMPRE (qualquer status). O `done` também é gravado sempre (é barato e mantém a sequência do hábito certa se ele for ativado depois). Só o treino continua sincronizado apenas para hábitos ativos.

---

## 3. Inventário completo do que muda

Legenda: **MUDA** = editar. **NÃO MUDA** = conferido, sem edição. **NOVO** = criar.

### 3.1 `prisma/schema.prisma`

| Linhas | Mudança |
| --- | --- |
| 4 | Comentário "todas as tabelas têm id, user_id..." passa a dizer: `users` tem só `id`, que é o id do usuário; as demais têm `user_id`. |
| 103 a 127 | `model Profile` vira `model User`. Remover `userId` (linha 106). `id` fica `@id @default(uuid()) @db.Uuid`. `@@map("users")`. Comentário: "Uma linha por usuário. O id é o APP_USER_ID." Demais campos iguais (`name`, `timezone`, `closeMin`, `restWeekday`, `partnerName`, `partnerPhone`, `sendReport`, `waterGoalCups`, `cupMl`, `theme`, `notifyBlocks`, `notifyWater`, `createdAt`, `updatedAt`). |
| 129 a 155 (`Habit`) | Nada obrigatório. Opcional: comentário em `autoSource` dizendo que só pode haver um hábito `agua` por usuário (índice no SQL). |
| 157 a 173 (`HabitCheckin`) | Atualizar o comentário de `value`: "Copos de água no hábito de água. Nulo nos demais." Nada de campo novo. |
| 240 a 251 | Remover `model WaterLog` inteiro. |
| 269 a 280 (`Note`) | Comentário novo: "Rascunho do dia aberto. Ao fechar o dia, vira done_list e é apagada." |
| 282 a 304 (`DayClose`) | Comentário de `doneList`: "Única fonte da done-list depois do fechamento." |
| Só na migração 2 (FK) | `user User @relation(...)` nos 10 modelos e a lista inversa em `User`. |

Conferir depois: `npx prisma validate`.

### 3.2 `src/generated` (Prisma Client)

- Pasta no `.gitignore` (`/src/generated`). Nada é versionado.
- Regenerar com `npm run db:generate` (é `prisma generate`; também roda no `postinstall` e portanto no build da Vercel).
- Depois de regenerar, `Profile` e `db.profile` e `db.waterLog` deixam de existir: o `npx tsc --noEmit` vai listar todo ponto que falta tratar. Usar a lista do compilador como segunda conferência desta tabela.

### 3.3 Migração (`prisma/migrations`)

**Estado hoje:**

- `20261216000000_base`: aplicada na Neon real.
- `20261217000000_fases_3_a_5`: NÃO aplicada na Neon real. Cria `auto_source`, `notify_blocks`, `notify_water` (em `profiles`), índice de `meals` e o índice parcial de `workout_logs`.

**Como encadear (recomendação):** criar UMA migração nova, `20261220000000_users_e_agua_no_checkin`, depois da `fases_3_a_5`, sem editar nenhuma das duas existentes.

- Não editar a `fases_3_a_5`: mesmo não aplicada na Neon, o banco de teste do Benedito (branch de teste da Neon, ver `playwright.config.ts` linhas 20 a 23) provavelmente já a aplicou, e editar um arquivo aplicado causa erro de checksum no `migrate deploy`.
- Na Neon real, o `migrate deploy` aplicará as duas pendentes em ordem (`fases_3_a_5` e depois a nova). Por isso a nova precisa funcionar partindo do estado "só base" (achado extra 1) e do estado "base + fases 3 a 5".
- Gerar o arquivo sem tocar em banco compartilhado: escrever o SQL à mão (abaixo) e conferir com `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script` contra um banco de teste descartável (PGlite ou Postgres local). O resultado do `diff` depois de aplicar o arquivo precisa vir vazio. `prisma migrate dev` fica proibido no banco compartilhado.

**SQL previsto (migração 1), por extenso:**

```sql
-- ═══════════════ 1. profiles vira users ═══════════════

-- O id passa a ser o id do usuário (o valor que as outras tabelas já usam em user_id).
-- Nenhuma tabela aponta para profiles.id, então trocar o valor é seguro.
UPDATE "seudia"."profiles" SET "id" = "user_id" WHERE "id" <> "user_id";

ALTER TABLE "seudia"."profiles" RENAME TO "users";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_pkey" TO "users_pkey";

DROP INDEX "seudia"."profiles_user_id_key";
ALTER TABLE "seudia"."users" DROP COLUMN "user_id";

-- Só para o nome refletir a tabela (não muda comportamento).
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_close_min_range" TO "users_close_min_range";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_rest_weekday_range" TO "users_rest_weekday_range";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_water_goal_positive" TO "users_water_goal_positive";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_cup_ml_allowed" TO "users_cup_ml_allowed";

-- ═══════════════ 2. água passa para habit_checkins.value ═══════════════

-- 2.1 Bancos semeados antes da Fase 4 não têm auto_source. Preencher como o seed faz,
--     escolhendo no máximo um hábito por usuário.
UPDATE "seudia"."habits" SET "auto_source" = 'agua'
WHERE "id" IN (
  SELECT DISTINCT ON ("user_id") "id" FROM "seudia"."habits"
  WHERE "auto_source" IS NULL AND "name" LIKE 'Beber%'
    AND "user_id" NOT IN (SELECT "user_id" FROM "seudia"."habits" WHERE "auto_source" = 'agua')
  ORDER BY "user_id", "created_at", "id"
);
UPDATE "seudia"."habits" SET "auto_source" = 'treino'
WHERE "id" IN (
  SELECT DISTINCT ON ("user_id") "id" FROM "seudia"."habits"
  WHERE "auto_source" IS NULL AND "name" = 'Treino'
    AND "user_id" NOT IN (SELECT "user_id" FROM "seudia"."habits" WHERE "auto_source" = 'treino')
  ORDER BY "user_id", "created_at", "id"
);

-- 2.2 Quem tem copos registrados mas nenhum hábito de água ganha um (fora da trilha).
INSERT INTO "seudia"."habits"
  ("id", "user_id", "name", "area", "measure", "target", "unit", "status", "auto_source", "created_at", "updated_at")
SELECT gen_random_uuid(), u."id", 'Beber água', 'Corpo', 'quantidade', u."water_goal_cups", 'copos',
       'biblioteca', 'agua', now(), now()
FROM "seudia"."users" u
WHERE EXISTS (SELECT 1 FROM "seudia"."water_logs" w WHERE w."user_id" = u."id")
  AND NOT EXISTS (SELECT 1 FROM "seudia"."habits" h WHERE h."user_id" = u."id" AND h."auto_source" = 'agua');

-- 2.3 Copiar os copos. Se já existe check-in do dia, só preenche value e mantém o done.
INSERT INTO "seudia"."habit_checkins"
  ("id", "user_id", "habit_id", "date", "value", "done", "created_at", "updated_at")
SELECT gen_random_uuid(), w."user_id", h."id", w."date", w."cups",
       (w."cups" >= u."water_goal_cups"), w."created_at", w."updated_at"
FROM "seudia"."water_logs" w
JOIN "seudia"."users" u ON u."id" = w."user_id"
JOIN LATERAL (
  SELECT "id" FROM "seudia"."habits"
  WHERE "user_id" = w."user_id" AND "auto_source" = 'agua'
  ORDER BY "created_at", "id" LIMIT 1
) h ON true
ON CONFLICT ("habit_id", "date") DO UPDATE
  SET "value" = EXCLUDED."value", "updated_at" = now();

-- 2.4 Trava de segurança: se qualquer dia de water_logs não tiver o mesmo número em
--     habit_checkins, a migração inteira falha e nada é descartado.
DO $$
DECLARE faltam integer;
BEGIN
  SELECT count(*) INTO faltam
  FROM "seudia"."water_logs" w
  WHERE NOT EXISTS (
    SELECT 1 FROM "seudia"."habit_checkins" c
    JOIN "seudia"."habits" h ON h."id" = c."habit_id"
    WHERE h."auto_source" = 'agua' AND h."user_id" = w."user_id"
      AND c."date" = w."date" AND c."value" = w."cups"
  );
  IF faltam > 0 THEN
    RAISE EXCEPTION 'water_logs: % dia(s) sem copia em habit_checkins.value', faltam;
  END IF;
END $$;

-- 2.5 Regras que o Prisma não expressa.
CREATE UNIQUE INDEX "habits_one_water_per_user"
  ON "seudia"."habits" ("user_id")
  WHERE "auto_source" = 'agua';

ALTER TABLE "seudia"."habit_checkins"
  ADD CONSTRAINT "habit_checkins_value_nonneg" CHECK ("value" IS NULL OR "value" >= 0);

-- 2.6 Só agora a tabela antiga sai (leva junto o índice e o CHECK dela).
DROP TABLE "seudia"."water_logs";
```

Observações sobre o SQL:

- O Prisma envia o arquivo inteiro de uma vez; em Postgres isso roda como uma transação implícita, então um erro (inclusive o `RAISE EXCEPTION`) desfaz tudo. **Isso precisa ser provado no teste local** (seção 7.2, caso M7) antes de confiar.
- `done` de linhas novas = `copos >= meta atual`. Linhas que já existiam mantêm o `done` de quando foram gravadas (que usava a meta da época).
- Se houver dois hábitos que casem com `Beber%` e nenhum com `auto_source`, vence o mais antigo. O outro fica sem `auto_source`. A checagem prévia da seção 3.5 mostra isso antes.
- O índice único parcial exige que cada usuário tenha no máximo um `agua`. Como a etapa 2.1 e 2.2 garantem isso, o `CREATE UNIQUE INDEX` só falha se já houvesse dois `agua` antes (a checagem prévia detecta).
- Opcional, não incluído: índice igual para `treino`. Não é necessário para a mudança decidida.

**Migração 2 (opcional, separada): FK.** `20261221000000_fk_user_id`:

```sql
-- Repetir para as 10 tabelas: habits, habit_checkins, routine_blocks, workout_exercises,
-- workout_logs, meals, notes, day_closes, push_subscriptions, notification_log.
ALTER TABLE "seudia"."habits"
  ADD CONSTRAINT "habits_user_id_fkey" FOREIGN KEY ("user_id")
  REFERENCES "seudia"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

**Migração 3 (opcional, separada, só com "pode"): limpar notas de dias já fechados.** `20261222000000_limpar_notas_fechadas`:

```sql
DELETE FROM "seudia"."notes" n
USING "seudia"."day_closes" d
WHERE n."user_id" = d."user_id" AND n."date" = d."date";
```

Depois da mudança de código nada lê notas de dias fechados (a única leitura de `notes` fora do fechamento é a tela Fechar com o dia aberto, `fechar.ts` linha 107). Então a limpeza é só arrumação: pode esperar e nunca precisa rodar. Antes, rodar a checagem 3.5 (c) para ver se existe nota que NÃO está na `done_list` (nota "solta" criada depois do fechamento, por corrida).

### 3.4 `prisma/seed.ts`

| Linhas | Mudança |
| --- | --- |
| 15 | `userId` continua vindo de `APP_USER_ID`. Sem mudança. |
| 32 a 44 | `db.profile.upsert({ where: { userId }, create: { userId, name... } })` vira `db.user.upsert({ where: { id: userId }, create: { id: userId, name: "Benedito", timezone, closeMin, restWeekday, waterGoalCups, cupMl }, update: {} })`. Continua sendo o PRIMEIRO comando do `main()` (importante para a FK). |
| 142 a 149 | O backfill de `auto_source` (`updateMany` de Treino e Beber) continua útil para bancos antigos, mas passa a ser redundante com a migração. Manter (é idempotente). |
| 46 a 56 (hábito de água) | Sem mudança. Opcional: nome sem o número ("Beber água") para não ficar velho quando a meta mudar (D8). |
| 169 a 173 (log final) | Opcional: incluir contagem de usuários. |

Teste: rodar o seed duas vezes em banco vazio e conferir que não duplica (já é o contrato do arquivo).

### 3.5 Checagens de segurança ANTES de aplicar em qualquer banco (SQL só de leitura)

Rodar no banco de teste primeiro; na Neon real só com o "pode" do Benedito (são só `SELECT`, mas é a Neon).

```sql
-- (a) Quantos usuários e se id e user_id diferem (esperado: 1 linha, id diferente de user_id)
SELECT id, user_id FROM seudia.profiles;

-- (b) user_ids usados nas outras tabelas que não existem em profiles (esperado: 0 linhas)
SELECT 'habits' t, user_id FROM seudia.habits WHERE user_id NOT IN (SELECT user_id FROM seudia.profiles)
UNION SELECT 'habit_checkins', user_id FROM seudia.habit_checkins WHERE user_id NOT IN (SELECT user_id FROM seudia.profiles)
UNION SELECT 'water_logs', user_id FROM seudia.water_logs WHERE user_id NOT IN (SELECT user_id FROM seudia.profiles)
UNION SELECT 'day_closes', user_id FROM seudia.day_closes WHERE user_id NOT IN (SELECT user_id FROM seudia.profiles);
-- (repetir para as demais tabelas antes da FK)

-- (c) Notas que não estão na done_list do dia fechado (para a limpeza opcional)
SELECT n.user_id, n.date, n.text
FROM seudia.notes n JOIN seudia.day_closes d ON d.user_id = n.user_id AND d.date = n.date
WHERE NOT (n.text = ANY (d.done_list));

-- (d) Hábitos de água candidatos e duplicados
SELECT user_id, id, name, status, auto_source FROM seudia.habits
WHERE auto_source = 'agua' OR name LIKE 'Beber%' ORDER BY user_id, created_at;

-- (e) Soma dos copos, para comparar depois com a soma de habit_checkins.value
SELECT count(*), coalesce(sum(cups), 0) FROM seudia.water_logs;
```

(b) e o valor de `APP_USER_ID` na Vercel precisam coincidir com (a). Se (a) mostrar um `user_id` diferente do `APP_USER_ID` da Vercel, parar: o app em produção já estaria lendo outro usuário.

### 3.6 `src/server/*`

| Arquivo | Linhas | O que muda |
| --- | --- | --- |
| `base.ts` | 2 | `import type { Profile }` vira `User`. |
|  | 9 | `perfil: Profile` vira `perfil: User` (nome do campo mantido, D9). |
|  | 26 a 27 | `db.profile.findUnique({ where: { userId } })` vira `db.user.findUnique({ where: { id: userId } })`. Mensagem de erro: "Usuário não encontrado. Rode `npm run db:seed`." |
|  | demais | Sem mudança (`diaEstaFechado`, `paraColunaDate`, `ehViolacaoDeUnicidade`). |
| `usuario.ts` | todo | NÃO MUDA. `usuarioId()` continua lendo `APP_USER_ID`. Atualizar só o comentário: "Id da linha em `users`". |
| `ajustes.ts` | 72 | `db.profile.update({ where: { userId: ctx.userId }, data })` vira `db.user.update({ where: { id: ctx.userId }, data })`. |
|  | 17 a 31, 37 a 70, 75 a 81 | Sem mudança (leem `ctx.perfil.*`; o `updateMany` do bloco `fechar` usa `routineBlock`). |
| `corpo.ts` | 30 a 57 `sincronizarHabitosAuto` | Remover `db.waterLog.findUnique` (linha 40). Ler os copos do dia pelo novo helper `copos(userId, date)`. O laço sobre hábitos ativos com `autoSource` passa a tratar só o treino. A água sai do laço e é gravada por `gravarCopos` (abaixo), que NÃO filtra por status. `metaBatida` continua usando `ctx.perfil.waterGoalCups`. |
|  | 59 a 105 `verCorpo` | Linha 68: trocar `db.waterLog.findUnique` por `lerCopos(userId, date)`. Linha 93: `copos: agua?.cups ?? 0` vira `copos` (número). O formato devolvido (`agua: { copos, meta, copoMl }`) não muda, então `painel-corpo.tsx` não muda. |
|  | 167 a 183 `definirCopos` | Linhas 176 a 180: `db.waterLog.upsert` vira `gravarCopos(ctx, n)`, que (1) acha o hábito por `{ userId, autoSource: "agua" }` SEM filtrar status (`orderBy createdAt asc`), (2) se não existir, cria como na seção 2.3, (3) faz `habitCheckin.upsert({ where: { habitId_date }, create: { userId, habitId, date, value: n, done: n >= meta }, update: { value: n, done: n >= meta } })`. A validação de faixa (linhas 171 a 174) e `ctxAberto` ficam. Linha 181 (`sincronizarHabitosAuto`) fica só para o treino. |
|  | 185 a 203 `ajustarMetaDeAgua` | Linha 197: `db.profile.update` vira `db.user.update({ where: { id: ctx.userId }, ... })`. Depois, recalcular `done` do check-in de água de hoje com a meta nova (hoje isso acontece em `sincronizarHabitosAuto({ ...ctx, perfil })`, linha 201; mantém, agora via `gravarCopos` sem alterar `value`). |
|  | NOVOS | `habitoDeAgua(userId)`, `lerCopos(userId, date)`, `gravarCopos(ctx, copos)`. Ficam em `corpo.ts` (ou `src/server/agua.ts`, escolha na implementação) para o MCP reutilizar. |
|  | 109 a 123 `resumoDoCorpo` | NÃO MUDA (não mexe com água). |
|  | 249 a 259 `salvarNota` | NÃO MUDA (continua criando em `notes`; dia fechado já é recusado por `ctxAberto`). |
| `fechar.ts` | 144 a 170 `fecharODia` | Remover o bloco das linhas 158 a 167 (apagar e recriar notas). Passar `itens` direto: `criarFechamento(ctx, ctx.dia, "usuario", itens, ctx.minutos, ctx.instante)`. O comentário da linha 151 muda para "A done-list digitada aqui vira a done_list do dia; as notas soltas são apagadas junto." Continua: se já existe fechamento, retorna `ok` (linhas 153 a 156). |
|  | 58 a 141 `verFechar` | Sem mudança de lógica. A leitura de notas (linhas 107 a 110, dia aberto) continua: é o rascunho. Dia fechado já lê `fechamento.doneList` (linha 93), a única fonte. |
|  | 173 a 190 `editarDoneList` | Sem mudança de código. Passa a estar correto porque não existe mais cópia em `notes`. Acrescentar teste (seção 6). |
|  | 193 a 201 `verOntem` | Sem mudança. |
| `manutencao.ts` | 66 a 126 `criarFechamento` | Assinatura: o 4º parâmetro (`doneListExtra: string[]`, hoje sempre `[]`) vira `itens: string[] | null`. `null` = usar as notas do dia (fechamento automático). Array = usar exatamente esses itens (fechamento manual). Remover `db.note.findMany` do `Promise.all` (linhas 79 a 82). A criação (linhas 103 a 125) passa a ser `db.$transaction(async tx => { const notas = itens === null ? await tx.note.findMany({ where, orderBy: createdAt asc }) : []; const criado = await tx.dayClose.create({ ... doneList: itens ?? notas.map(n => n.text) }); await tx.note.deleteMany({ where: itens === null ? { id: { in: notas.map(n => n.id) } } : { userId, date } }); return criado; })`. |
|  | 120 a 125 (captura de unicidade) | O `catch` com `ehViolacaoDeUnicidade` fica FORA da transação (dentro da transação o erro de unicidade aborta tudo). Se perder a corrida, devolve o fechamento existente; as notas já foram apagadas por quem ganhou. |
|  | 129 a 144 `fecharDiasPendentes` | Linha 139: `criarFechamento(ctx, dia, "automatico", null, 1440, ctx.instante)`. Linha 136 (`ctx.perfil.createdAt`) sem mudança de código. |
|  | demais funções | NÃO MUDAM (`habitosQueContavam`, `paraBloco`, `compactarFila`, `progressoDoDestrave`, `aplicarDestrave`, `executarManutencao`). Atenção: `habitosQueContavam` só considera hábitos `ativo`; a água fora dos ativos continua fora do dia firme (desejado). |
| `hoje.ts` | 83 | NÃO MUDA (`ctx.perfil.closeMin`, mesmo nome de campo). `marcarHabito` (linhas 96 a 117) NÃO MUDA: recusa hábito automático. |
| `lembretes.ts` | 27 | `db.waterLog.findUnique(...)` vira `lerCopos(ctx.userId, ctx.dia)`. |
|  | 55 | `copos: agua?.cups ?? 0` vira `copos`. Importar o helper de `./corpo`. Isso garante o requisito: o aviso de água compara com os copos reais mesmo com o hábito pausado. |
|  | resto | Sem mudança. |
| `push.ts`, `rotina.ts`, `trilha.ts` | todo | NÃO MUDAM. (`trilha.ts` linha 159 recusa meta em hábito automático: continua certo.) |

### 3.7 `src/lib/rules/*`

| Arquivo | Mudança |
| --- | --- |
| `agua.ts` (`litros`, `faltamCopos`) | NÃO MUDA. |
| `avisos.ts` | NÃO MUDA. O contexto já recebe `copos` e `metaCopos` como números. Quem muda é quem monta o contexto (`lembretes.ts`). |
| `fechamento.ts` | NÃO MUDA (`itensDaDoneList` e `podeEditarDoneList` são reaproveitados). |
| `dia.ts`, `blocos.ts`, `habitos.ts`, `rotina.ts`, `trilha.ts`, `areas.ts` | NÃO MUDAM. |
| NOVO (opcional) | Regra pura para o `done` da água, `aguaBatida(copos, meta)`, em `agua.ts`, para os dois lugares que calculam. |

### 3.8 `src/app/acoes/*` (server actions)

| Arquivo | Mudança |
| --- | --- |
| `corpo.ts` | NÃO MUDA. `definirCoposAcao(copos)`, `ajustarAguaAcao(meta, copoMl)`, `salvarNotaAcao` mantêm assinatura e validação. |
| `trilha.ts` | NÃO MUDA. `fecharODiaAcao(texto)` e `editarDoneListAcao(dia, texto)` mantêm assinatura. |
| `ajustes.ts` | NÃO MUDA. |
| `hoje.ts`, `rotina.ts`, `comum.ts` | NÃO MUDAM. |
| `avisos.ts` | NÃO MUDA (usa `usuarioId()` para `push_subscriptions.user_id`). Com a FK, `guardarAssinaturaAcao` falha se não existir `users`; o seed garante que existe. |

### 3.9 `src/app/api/*`

| Rota | Mudança |
| --- | --- |
| `api/cron/lembretes/route.ts` | NÃO MUDA. Chama `enviarLembretes()`, que muda por dentro (`lembretes.ts`). Efeito a observar: o cron roda `executarManutencao` e portanto o fechamento automático da meia-noite passa a apagar notas. |
| `api/mcp` (Fase 6, ainda não existe) | NOVO, e deve nascer já no modelo novo. Regras: (1) sem rota própria de banco: chamar as mesmas funções de `src/server/*`; (2) `registrar` com água chama `definirCopos` (ou um `somarCopos` que usa `gravarCopos`), nunca grava em tabela; (3) `ver_agora` e `ver_dia` leem copos por `lerCopos`; (4) `fechar_dia` chama `fecharODia`/`criarFechamento` com os itens informados (apaga o rascunho de notas por dentro; atualizar a frase do brief sobre "nenhuma ferramenta apaga dados"); (5) liberar `api/mcp` no `matcher` de `src/proxy.ts` (linha 20) e autenticar por token de variável de ambiente; (6) o id do usuário vem de `usuarioId()`, nunca do pedido. |
| `src/proxy.ts` | NÃO MUDA agora. Muda na Fase 6 (liberar `api/mcp`). |

### 3.10 `src/lib/auth/*` e `src/app/entrar/*`

NÃO MUDAM. O login compara e-mail e senha com variáveis de ambiente e o cookie só tem validade assinada. Não há consulta a `profiles` nem a `users`. Ver 2.1 para o `email`.

### 3.11 Telas e componentes (cada uma: muda ou não, e por quê)

| Tela / componente | Arquivos | Muda? | Por quê |
| --- | --- | --- | --- |
| Hoje | `src/app/(app)/page.tsx`, `painel-hoje.tsx`, `item-de-habito.tsx`, `card-agora.tsx`, `anel-do-dia.tsx` | Não | Consome `verHoje()`, cujo formato não muda. O hábito de água só aparece em Hoje quando ativo (`habitosQueContavam`), igual a hoje. |
| Trilha | `trilha/page.tsx`, `painel-trilha.tsx` | Não | Mostra hábitos e `habit_checkins.done`. A água em `biblioteca` (criada sob demanda) aparece na biblioteca. Conferir no teste manual. |
| Detalhe do hábito | `trilha/[id]/page.tsx`, `detalhe-do-habito.tsx` | Não | Texto da linha 39 ("Conta sozinho quando você bate a meta de água em Corpo") continua verdadeiro. |
| Rotina, Novo bloco, Editar bloco | `rotina/*`, `painel-rotina.tsx`, `formulario-de-bloco.tsx` | Não | Só `routine_blocks` e `habits`. |
| Corpo | `corpo/page.tsx`, `painel-corpo.tsx` | Não (UI) / Sim (servidor) | A UI recebe o mesmo `corpo.agua`. O comportamento depende de `verCorpo`, `definirCopos`, `ajustarMetaDeAgua`. É a tela que mais precisa de teste manual. |
| Registro rápido (+) | `registro/page.tsx`, `painel-registro.tsx` | Não | Nota continua indo para `notes` (rascunho) por `salvarNotaAcao`. Texto "Vai pra done-list do dia" continua verdadeiro. Registro não tem opção de água. |
| Fechar o dia | `fechar/page.tsx`, `painel-fechar.tsx` | Não (UI) / Sim (servidor) | Dia aberto: o campo vem pré-preenchido com as notas (rascunho). Ao fechar, o texto do campo vira a `done_list` e as notas somem. Dia fechado: `done_list`. Observação de comportamento: nota criada em outro aparelho depois que a tela carregou é descartada no fechamento manual (o texto do campo manda). |
| Done-list de ontem | `fechar/ontem/page.tsx`, `done-list-de-ontem.tsx` | Não | Já lê e edita só `day_closes.done_list`. Passa a ser a verdade completa. |
| Ajustes | `ajustes/page.tsx`, `painel-ajustes.tsx` | Não | Lê e grava por `verAjustes`/`salvarAjustes`, que só trocam `db.profile` por `db.user`. O tipo `Ajustes` não muda. |
| Entrar / Sair | `entrar/*`, `botao-sair.tsx` | Não | Sem banco. |
| Carregando, erro, navegação | `carregando/page.tsx`, `error.tsx`, `barra-de-navegacao.tsx` | Não | Sem dados. |
| Bolso (Fase 6) | `bolso/page.tsx` (hoje só `EmBreve`) | Não | Usa tabelas do Meu Bolso, nenhuma tabela do Seu Dia. Só confirmar o mapeamento de usuário (2.2). |
| Primeiro acesso (Fase 6) | ainda não existe | NOVO, no modelo novo | O passo "nome" grava `users.name` por `upsert` com `id = usuarioId()`; o passo "3 hábitos" ativa hábitos existentes; o app precisa garantir um hábito de água e um de treino com `auto_source` preenchido (a mesma regra do seed). Se o fluxo criar `users` do zero, `created_at` = agora (inofensivo). |

### 3.12 Testes e configuração de testes

| Arquivo | Mudança |
| --- | --- |
| `src/lib/rules/regras.test.ts` | NÃO QUEBRA. Não toca em banco nem em perfil. |
| `src/lib/rules/fases-3-a-5.test.ts` | NÃO QUEBRA. Os testes de `avisos` e `litros` (linhas 198 a 281, 402 em diante) recebem números por parâmetro. |
| `src/lib/auth/sessao.test.ts` | NÃO QUEBRA. |
| `e2e/login.spec.ts`, `e2e/responsivo.spec.ts` | NÃO QUEBRAM. Sem banco. |
| `e2e/hoje.spec.ts` | NÃO QUEBRA, mas depende do banco ter a migração nova e o seed (linha 4). |
| `e2e/z-fases-3-a-5.spec.ts` | NÃO QUEBRA se a implementação estiver certa; é o teste de regressão da água (linhas 76 a 101: 6 copos, recarregar, "6 de 6 copos", Beber marcado em Hoje) e do fechamento (linhas 148 a 165). Ajuste pequeno recomendado na linha 156: depois de fechar, abrir `/fechar` de novo e conferir que a lista é a digitada (nenhuma nota antiga aparece). |
| `playwright.config.ts` | NÃO MUDA. Só documentar que `E2E_DATABASE_URL` precisa apontar para banco já migrado e semeado (cria a linha de `users`). |
| `vitest.config.mts` | MUDA (para testes de servidor): alias `server-only` para um arquivo vazio; `include` já cobre `src/**/*.test.ts`. |
| NOVOS | Seção 7. |

### 3.13 `.env.example`, `README.md`, docs

| Arquivo | Linhas | Mudança |
| --- | --- | --- |
| `.env.example` | 2 | Corrigir "coseudiam pool" para "com pool". |
|  | 14 e 15 | Comentário de `APP_USER_ID`: "Id fixo do usuário único. Vira o id da linha em `users` (o seed cria a linha)." |
|  | opcional | Se um dia for usar o banco de teste: `E2E_DATABASE_URL` e `E2E_APP_USER_ID` (hoje só citados no `playwright.config.ts`). |
| `README.md` | seção "Instalação", depois de `cp .env.example .env.local` | Acrescentar: aplicar migrações (`npm run db:deploy`) e semear (`npm run db:seed`). Nota: nunca `prisma migrate dev` no banco compartilhado. |
| `CLAUDE.md` (projeto) | 18 | "fuso do usuário no perfil" vira "fuso do usuário na tabela `users`". |
| `docs/brief.md` | 52 | "guardar o fuso no perfil" vira "guardar o fuso no usuário". |
|  | 70 (Corpo, regra 5) | Acrescentar: "Os copos do dia ficam no check-in do hábito de água." |
|  | 93 | "no fuso do perfil" vira "no fuso do usuário". |
|  | 104 | Frase "Todas as tabelas têm `id`, `user_id`..." vira: "Todas têm `id`, `created_at` e `updated_at`; todas, menos `users`, têm `user_id`. Em `users`, o `id` é o id do usuário." |
|  | 108 | Linha `profiles` vira `users`: campos `name`, `timezone`, `close_min` (não `close_time`), `rest_weekday`, `partner_name`, `partner_phone`, `send_report`, `water_goal_cups`, `cup_ml`, `theme`, `notify_blocks`, `notify_water`. Observação: "Uma linha por usuário; o `id` é o id do usuário; é o que a tela Ajustes edita". |
|  | 110 | `habits`: observação extra "Só um hábito `auto_source = agua` por usuário". |
|  | 111 | `habit_checkins`: observação "Único por (`habit_id`, `date`). No hábito de água, `value` guarda os copos do dia". |
|  | 114 | REMOVER a linha `water_logs`. |
|  | 116 | `notes`: "Rascunho do dia aberto. Ao fechar o dia, vira `done_list` e é apagada". |
|  | 117 | `day_closes`: "Única fonte da done-list depois de fechar". |
|  | 178 | Reescrever: "Nenhuma ferramenta apaga dados do usuário. O fechamento consome o rascunho de notas." |
| `docs/plano-banco-11-tabelas.md` | este arquivo | Apagar ou arquivar quando tudo estiver concluído. |

---

## 4. Telas e rotas: funções do servidor, tabelas e se muda

Todas as páginas protegidas chamam `executarManutencao` (direto ou por `verX`), que lê `users`, `day_closes`, `habits`, `habit_checkins`, `routine_blocks` e pode criar fechamento (e agora apagar `notes`) e destravar hábito. A coluna "Tabelas" lista o que a tela usa além disso.

| Tela / rota | Funções do servidor | Tabelas que toca | Muda? | O que muda |
| --- | --- | --- | --- | --- |
| `/` Hoje | `verHoje` → `executarManutencao`, `habitosQueContavam`, `resumoDoCorpo` | users, habits, habit_checkins, routine_blocks, day_closes, workout_exercises, workout_logs, meals, (notes e day_closes na manutenção) | Não (código); sim (por baixo) | Fechamento automático dentro da manutenção passa a apagar notas. `Ctx.perfil` vem de `users`. |
| Toque num hábito em Hoje | `marcarHabitoAcao` → `marcarHabito` | habit_checkins, habits, day_closes | Não | Continua recusando hábito automático (água e treino). |
| `/trilha` | `verTrilha` | habits, habit_checkins, day_closes, users | Não | Água em biblioteca pode aparecer. |
| `/trilha/[id]` | `verHabito`, ações `definirProximoAcao`, `colocarNaFilaAcao`, `tirarDaFilaAcao`, `ajustarMetaAcao` | habits, users | Não | Só o tipo do contexto. |
| `/rotina`, `/rotina/novo`, `/rotina/[id]` | `verRotina`, `verBloco`, `criarBloco`, `editarBloco`, `excluirBloco`, `alternarLembrete` | routine_blocks, habits, users | Não | Só o tipo do contexto. |
| `/corpo` | `verCorpo` | users, workout_exercises, workout_logs, **habit_checkins (água)**, habits, meals, day_closes | Sim | Copos vêm de `habit_checkins.value` do hábito `agua`, sem filtrar status. Antes, de `water_logs`. |
| Água em Corpo (+/- copo) | `definirCoposAcao` → `definirCopos` | **habit_checkins, habits**, users | Sim | Grava `value` e `done`; cria o hábito de água se faltar. Antes, `water_logs.upsert`. |
| Meta e tamanho do copo | `ajustarAguaAcao` → `ajustarMetaDeAgua` | users, habit_checkins | Sim | `users.update` por `id`; recalcula `done` de hoje. |
| Série de treino e refeições em Corpo | `marcarExercicioAcao`, `editarSerieAcao`, `salvarRefeicaoAcao` | workout_*, meals, habit_checkins (treino) | Não | `sincronizarHabitosAuto` passa a tratar só o treino. |
| `/registro` | `salvarNotaAcao`, `registrarExtraAcao`, `salvarRefeicaoAcao` | notes, workout_logs, meals | Não | Nota continua em `notes` (rascunho). |
| `/fechar` | `verFechar`, `marcarHabitoAcao`, `fecharODiaAcao` → `fecharODia` → `criarFechamento` | day_closes, notes, habits, habit_checkins, routine_blocks, users | Sim | `fecharODia` passa itens direto; `criarFechamento` cria o fechamento e apaga notas na mesma transação. |
| Editar done-list (`/fechar` fechado) | `editarDoneListAcao` → `editarDoneList` | day_closes | Não (código) | Passa a estar correta (nenhuma cópia em `notes`). |
| `/fechar/ontem` | `verOntem`, `editarDoneListAcao` | day_closes | Não | Idem. |
| `/ajustes` | `verAjustes`, `salvarAjustesAcao` → `salvarAjustes`; `guardarAssinaturaAcao`, `removerAssinaturaAcao`, `enviarTesteAcao` | users, routine_blocks, push_subscriptions | Sim (pequeno) | `db.profile.update` vira `db.user.update` por `id`. |
| `/entrar`, sair | `entrar`, `sair` | nenhuma | Não | — |
| `GET /api/cron/lembretes` | `enviarLembretes` → `executarManutencao`, `serieDoDia`, `lerCopos`, `avisosNoMinuto`, `enviarParaTodos` | users, routine_blocks, workout_exercises, **habit_checkins (água)**, habits, notification_log, push_subscriptions, day_closes, notes | Sim | Copos de `habit_checkins.value`. Manutenção apaga notas no fechamento automático. |
| `/api/mcp` (Fase 6) | a definir (reaproveita as funções acima) | — | Novo | Ver 3.9. |

## 5. Chamadas: antes e depois

| Função / ação | Antes | Depois |
| --- | --- | --- |
| `carregarContexto` (`base.ts` 24) | `db.profile.findUnique({ where: { userId } })` | `db.user.findUnique({ where: { id: userId } })` |
| `salvarAjustes` (`ajustes.ts` 72) | `db.profile.update({ where: { userId } })` | `db.user.update({ where: { id } })` |
| `verCorpo` (`corpo.ts` 68, 93) | `db.waterLog.findUnique` → `agua?.cups ?? 0` | `lerCopos(userId, date)`: `habitCheckin.findFirst({ where: { userId, date, habit: { autoSource: "agua" } } })` → `value ?? 0` |
| `definirCopos` (`corpo.ts` 176) | `db.waterLog.upsert` | `gravarCopos`: acha ou cria o hábito `agua` (sem filtrar status), `habitCheckin.upsert` com `value` e `done` |
| `sincronizarHabitosAuto` (`corpo.ts` 30) | Lê `waterLog`; marca hábitos ativos com `autoSource` (treino e água) | Marca só o treino nos hábitos ativos; água é gravada por `gravarCopos` e `ajustarMetaDeAgua` |
| `ajustarMetaDeAgua` (`corpo.ts` 197) | `db.profile.update` | `db.user.update` + recalcula `done` de hoje |
| `enviarLembretes` (`lembretes.ts` 27, 55) | `db.waterLog.findUnique` → `agua?.cups ?? 0` | `lerCopos(...)` → número |
| `fecharODia` (`fechar.ts` 144) | apaga notas, recria notas com o texto, `criarFechamento(..., [], ...)` | `criarFechamento(ctx, dia, "usuario", itens, ...)` |
| `criarFechamento` (`manutencao.ts` 66) | lê notas fora de transação, grava `doneList = notas + extra`, notas permanecem | transação: cria `day_closes` com `doneList` (itens ou notas) e apaga as notas do dia |
| `fecharDiasPendentes` (`manutencao.ts` 139) | `criarFechamento(..., [], 1440, ...)` | `criarFechamento(..., null, 1440, ...)` (usa as notas do dia) |
| `editarDoneList` (`fechar.ts` 188) | atualiza só `day_closes.done_list` (notas antigas continuavam) | igual no código; sem notas antigas, não há divergência |
| `verFechar` aberto (`fechar.ts` 107) | notas como rascunho | igual |
| `verFechar` fechado (`fechar.ts` 93) | `fechamento.doneList` | igual |
| `salvarNota` (`corpo.ts` 255) | `db.note.create` | igual |
| `seed.ts` (33) | `profile.upsert({ where: { userId } })` | `user.upsert({ where: { id: userId } })` |
| `definirCoposAcao`, `ajustarAguaAcao`, `fecharODiaAcao`, `editarDoneListAcao`, `salvarNotaAcao` | assinatura atual | assinatura inalterada |

---

## 6. Ordem de execução (passos pequenos e verificáveis)

Regra do projeto: uma fase por vez, mostrar o plano antes de codar (CLAUDE.md). Este plano é esse "mostrar o plano". Nada abaixo começa sem o OK da seção 9.1 (D1 a D11).

Em todos os passos de código, a base é a branch atual `fase-2-hoje` ou uma branch nova a partir dela (sugestão: `banco-11-tabelas`). Commit por passo.

### Passo 0. Preparar o banco de teste descartável (sem tocar a Neon)

1. `npm i -D @electric-sql/pglite` (e, se for rodar o e2e contra PGlite, `@electric-sql/pglite-socket`). Dois caminhos para o Prisma falar com PGlite, a validar neste passo:
   - A: servir o PGlite por socket e apontar `DATABASE_URL` para ele, com `DATABASE_POOL_MAX=1` (o `src/lib/db.ts` já lê essa variável). Funciona com o `@prisma/adapter-pg` atual, sem adaptador novo.
   - B: só usar PGlite em testes de SQL puro (migração) e rodar testes de servidor num Postgres local descartável.
2. Alias `server-only` no `vitest.config.mts`.
3. Helper de teste que sobe um PGlite vazio, aplica na ordem `20261216000000_base`, `20261217000000_fases_3_a_5` e a nova, e entrega um `PrismaClient` (o `db.ts` aceita um client pronto em `globalThis.prisma`).
4. Verificar: `npm test` continua verde (nada novo ainda).

### Passo 1. Testes que descrevem o comportamento novo (vermelhos primeiro)

Escrever os testes da seção 7 (migração, água, fechamento, done-list). Eles falham porque o código ainda é o antigo. Verificar: `npm test` mostra só os novos falhando.

### Passo 2. Migração 1 e schema

1. Criar `prisma/migrations/20261220000000_users_e_agua_no_checkin/migration.sql` (seção 3.3).
2. Editar `prisma/schema.prisma` (seção 3.1).
3. Verificar, sempre em banco de teste:
   - `npx prisma validate`
   - aplicar as três migrações no PGlite e rodar `prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script` (precisa vir vazio)
   - `npm run db:generate`
   - testes de migração do Passo 1 verdes.

### Passo 3. Código do servidor

Ordem para o compilador ajudar: `base.ts` → `ajustes.ts` → `corpo.ts` (helpers de água, `definirCopos`, `sincronizarHabitosAuto`, `ajustarMetaDeAgua`) → `lembretes.ts` → `manutencao.ts` (`criarFechamento`, `fecharDiasPendentes`) → `fechar.ts` (`fecharODia`) → `seed.ts`.
Verificar a cada arquivo: `npx tsc --noEmit`. No fim: `npm run lint` e `npm test` (testes do Passo 1 verdes).

### Passo 4. e2e contra banco de teste migrado e semeado

1. Subir banco de teste (PGlite por socket ou Postgres local), aplicar as migrações, rodar `npm run db:seed` com `APP_USER_ID` de teste.
2. `E2E_DATABASE_URL=... E2E_APP_USER_ID=... npm run test:e2e` (os de `hoje`).
3. Em banco descartável (nunca na Neon): `E2E_DESTRUTIVO=1 E2E_DATABASE_URL=... E2E_APP_USER_ID=... npm run test:e2e` para o `z-fases-3-a-5`.
4. Verificar: tudo verde, incluindo água (linhas 76 a 101) e fechar o dia (linhas 148 a 165).

### Passo 5. Documentação

`docs/brief.md`, `.env.example`, `README.md`, `CLAUDE.md` (seção 3.13). Verificar: `npm run lint` (Prettier confere os `.md`).

### Passo 6. Ensaio com a forma real dos dados da Neon (ainda sem tocar a Neon)

No banco de teste, montar três cenários antes de aplicar a migração nova e conferir o resultado:

- **Cenário A, igual à Neon hoje**: só a `base` aplicada; `profiles` com `id` ≠ `user_id`; hábitos sem `auto_source`; alguns dias em `water_logs`; notas em dias fechados.
- **Cenário B, igual ao banco de teste local**: `base` + `fases_3_a_5` aplicadas, hábito de água com `auto_source`, check-ins de água já existentes em alguns dias.
- **Cenário C, borda**: `water_logs` sem hábito de água; dois hábitos "Beber".

Rodar as migrações e conferir: soma dos copos igual (3.5 e), `users.id` = antigo `user_id`, índice único criado, `water_logs` ausente.

### Passo 7. Revisão e "pode" (Benedito)

Mostrar ao Benedito: o `diff` do schema, o SQL, o resultado do Passo 6 e a lista da seção 9. Só segue com o "pode" explícito.

### Passo 8. Neon real (SÓ com o "pode")

1. Dump do schema `seudia` somente (`pg_dump -n seudia`, só leitura) guardado fora do repositório. Nunca restaurar a Neon inteira (achado extra 9).
2. Checagens de leitura 3.5 (a) a (e) e conferir `APP_USER_ID` da Vercel.
3. `npm run db:status` (só lista). Esperado: `fases_3_a_5` e a nova pendentes.
4. `npm run db:deploy` (`prisma migrate deploy`). Nunca `migrate dev`.
5. Em seguida, publicar o código novo na Vercel (a janela entre 4 e 5 deve ser de poucos minutos; o app antigo quebra nela).
6. `npm run db:seed` (idempotente) para garantir `users` e os hábitos.
7. Rodar a checagem de contagem (3.5 e) e o teste manual da seção 10.

### Passo 9. FK (migração 2, só com "pode" separado)

Repetir os Passos 6 a 8 para a migração 2. Antes, checagem 3.5 (b) completa nas 10 tabelas.

### Passo 10. Limpeza opcional de notas antigas (migração 3, só com "pode")

Depois de rodar 3.5 (c) e o Benedito aprovar.

---

## 7. Plano de testes

### 7.1 Existentes: quais quebram

Nenhum teste existente quebra. Os testes unitários são de funções puras; os e2e passam pela interface e só dependem do banco migrado. Ajustes pequenos (não obrigatórios): `e2e/z-fases-3-a-5.spec.ts` linha 156 (conferir a lista depois de fechar) e `vitest.config.mts` (alias `server-only`).

### 7.2 Novos (vitest + banco de teste, em `src/server/*.test.ts` ou `src/server/__testes__/`)

**Migração** (SQL puro no PGlite):

| # | Caso | Esperado |
| - | --- | --- |
| M1 | Cenário A (Neon hoje) | `users.id` igual ao antigo `user_id`; coluna `user_id` ausente; `created_at` preservado; `water_logs` ausente |
| M2 | Copos antigos | Cada dia de `water_logs` vira `habit_checkins.value` do hábito de água; soma igual |
| M3 | Hábito sem `auto_source` (cenário A) | Migração preenche `agua` e `treino` antes de copiar |
| M4 | Já havia check-in no dia | `value` preenchido, `done` anterior mantido |
| M5 | Usuário com copos e sem hábito de água | Hábito criado em `biblioteca`, copos copiados |
| M6 | Dois hábitos "Beber" | Só um vira `agua`, índice único criado sem erro |
| M7 | Falha forçada na trava de segurança | Nenhuma mudança fica no banco (prova a transação implícita) |
| M8 | `prisma migrate diff` depois de aplicar | Vazio |
| M9 | Migração 2 (FK) com órfão | Falha com mensagem clara; sem órfão, aplica |

**Água:**

| # | Caso | Esperado |
| - | --- | --- |
| A1 | Água com hábito ativo: `definirCopos(3)` | `value = 3`, `done = false`; com meta batida, `done = true` |
| A2 | Água com hábito pausado | `value` gravado, `verCorpo` mostra os copos, `lerCopos` devolve certo, hábito continua pausado e fora de `habitosQueContavam` |
| A3 | Água com hábito em `biblioteca` | Idem A2 |
| A4 | Sem hábito de água | `verCorpo` mostra 0 sem criar nada; `definirCopos` cria o hábito em `biblioteca` e grava |
| A5 | Dois `definirCopos` em paralelo sem hábito | Um só hábito criado (índice único), valor final coerente |
| A6 | Aviso de água com hábito pausado | `enviarLembretes` (com `enviar` falso) manda "Faltam N copos" usando `value`; zero aviso se meta batida |
| A7 | `ajustarMetaDeAgua` com copos já registrados | `done` de hoje recalculado; `value` não muda |
| A8 | Dia fechado | `definirCopos` devolve "O dia já foi fechado." |
| A9 | Faixa | `definirCopos(-1)` e `definirCopos(meta + 5)` recusados |
| A10 | `value` negativo direto no banco | CHECK `habit_checkins_value_nonneg` recusa |

**Fechamento e done-list:**

| # | Caso | Esperado |
| - | --- | --- |
| F1 | `fecharODia("a\nb")` com 2 notas soltas | `done_list = [a, b]`; `notes` do dia vazia |
| F2 | `fecharODia("")` com notas | `done_list = []`; notas apagadas (campo vazio é decisão do usuário) |
| F3 | Falha na criação do fechamento (forçada) | Notas continuam (a transação desfez) |
| F4 | Fechamento automático (`fecharDiasPendentes`) de ontem com 2 notas | `done_list` com as 2 notas na ordem de criação; notas apagadas; `closed_by = automatico` |
| F5 | Fechamento automático de vários dias pendentes (3 dias, notas em cada) | Cada dia leva só as suas notas |
| F6 | `editarDoneList(ontem, "x")` depois de F4 | `done_list = [x]`; `notes` continua vazia; `verFechar`/`verOntem` mostram `x` |
| F7 | Fechar duas vezes / duas execuções simultâneas | Um só `day_closes`; sem erro; notas apagadas uma vez |
| F8 | Nota criada depois do fechamento | Recusada ("O dia já foi fechado.") |
| F9 | Dia sem notas e sem texto | `done_list` vazia; `doneListDeOntemPendente` verdadeiro no auto-fechamento |
| F10 | `fecharODia` mantém o resumo do dia | `habits_done`, `blocks_done`, `streak_after` iguais ao comportamento antigo |

**Usuário:**

| # | Caso | Esperado |
| - | --- | --- |
| U1 | `carregarContexto` sem linha em `users` | Erro claro mandando rodar o seed |
| U2 | `salvarAjustes` troca parceiro, horário de fechar, descanso e tema | Persistem em `users`; bloco `fechar` acompanha |
| U3 | Seed duas vezes em banco vazio | Um usuário, sem duplicar hábitos nem blocos |
| U4 | (com FK) inserir `habits` com `user_id` inexistente | Recusado |

### 7.3 e2e (Playwright)

- Manter os atuais como regressão (água, fechar, ajustes).
- Acrescentar em `z-fases-3-a-5.spec.ts`: depois de fechar, recarregar `/fechar` e conferir que a lista é só a digitada; editar a lista, recarregar e conferir a edição.
- O e2e não enxerga a tabela `notes`; a divergência original só se prova no banco (por isso F1, F4 e F6).

### 7.4 Comandos de conferência em cada etapa

`npx prisma validate` · `npm run db:generate` · `npx tsc --noEmit` · `npm run lint` · `npm test` · `npm run test:e2e` (com as variáveis de banco de teste para os que usam banco).

---

## 8. Riscos, detecção e reversão

### 8.1 Riscos

| Risco | Como acontece | Como detectar | Mitigação |
| --- | --- | --- | --- |
| Copos antigos perdidos | `auto_source` ainda nulo na Neon; hábito renomeado; usuário sem hábito | Trava 2.4 falha a migração; checagem 3.5 (d) e (e) antes | SQL já preenche `auto_source`, cria hábito faltante e verifica antes do `DROP` |
| Migração parcial | Erro no meio do arquivo | Teste M7; `db:status` mostra migração falha | Confirmar que o arquivo é transacional no teste; se não for, envolver em `BEGIN; ... COMMIT;` no próprio arquivo |
| App antigo quebra entre migração e deploy | Build da Vercel não roda migração | Erros 500 logo após o `deploy` | Fazer migração e publicação em sequência, em hora de pouco uso; sem usuários além do Benedito |
| Cron roda no meio | `GET /api/cron/lembretes` a cada minuto durante a janela | Log de erro do cron | Janela curta; o cron é idempotente (`notification_log`) |
| Duas pessoas/abas fechando o dia | Corrida entre manual e automático | Teste F7 | `ehViolacaoDeUnicidade` fora da transação; notas apagadas por quem ganhou |
| Nota perdida no fechamento manual | Nota criada em outro aparelho depois da tela abrir | Teste F1 (documenta) | Aceito: o texto do campo manda (decisão 3). Avisar o Benedito (D7) |
| Água com dois hábitos `agua` | Cadastro manual | Índice único parcial | Recusa no banco |
| Hábito de água excluído leva os copos junto | `habit_checkins.habit_id` tem `ON DELETE CASCADE` | Hoje não existe tela de excluir hábito | Se uma tela de excluir hábito for criada, proibir excluir o hábito `agua` ou avisar |
| Dia firme muda | Água em `biblioteca` ou `pausado` não conta; antes, também não contava (só a regra do hábito) | Teste A2 | Nenhuma mudança de regra de dia firme |
| `users.created_at` mudar | Recriar a linha | `fecharDiasPendentes` fecha dias antigos | Não recriar; o `RENAME` preserva |
| FK apaga tudo | `DELETE FROM users` | — | Ninguém roda isso; nenhuma ação do app faz |
| Tipos gerados antigos | `src/generated` fica desatualizado em outra máquina | `tsc` erra ao compilar | `npm install` roda `prisma generate` (postinstall); `npm run db:generate` |
| Meu Bolso lendo `seudia` | Integração futura | — | Fora do escopo; mapear usuário antes da Fase 6 |

### 8.2 Reversão

1. **Antes de aplicar**: dump do schema `seudia` (`pg_dump -n seudia`) e anotar a soma de `water_logs` (3.5 e).
2. **Se a migração falhar**: ela é uma transação, nada muda. Corrigir o SQL em banco de teste e tentar de novo.
3. **Se a migração passar mas o app falhar**: reverter o código na Vercel (promover o deploy anterior). O app antigo precisa de `profiles` e `water_logs`, então a reversão do código exige a reversão do banco. Script de volta (rodar só com "pode", e guardar como `docs/reversao-banco-11-tabelas.sql` fora das migrações do Prisma):

```sql
-- Volta: users -> profiles e check-ins de água -> water_logs.
ALTER TABLE "seudia"."users" RENAME TO "profiles";
ALTER TABLE "seudia"."profiles" RENAME CONSTRAINT "users_pkey" TO "profiles_pkey";
ALTER TABLE "seudia"."profiles" ADD COLUMN "user_id" UUID;
UPDATE "seudia"."profiles" SET "user_id" = "id";
ALTER TABLE "seudia"."profiles" ALTER COLUMN "user_id" SET NOT NULL;
CREATE UNIQUE INDEX "profiles_user_id_key" ON "seudia"."profiles"("user_id");
ALTER TABLE "seudia"."profiles" RENAME CONSTRAINT "users_close_min_range" TO "profiles_close_min_range";
ALTER TABLE "seudia"."profiles" RENAME CONSTRAINT "users_rest_weekday_range" TO "profiles_rest_weekday_range";
ALTER TABLE "seudia"."profiles" RENAME CONSTRAINT "users_water_goal_positive" TO "profiles_water_goal_positive";
ALTER TABLE "seudia"."profiles" RENAME CONSTRAINT "users_cup_ml_allowed" TO "profiles_cup_ml_allowed";

CREATE TABLE "seudia"."water_logs" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "date" DATE NOT NULL,
  "cups" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "water_logs_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "water_logs_user_id_date_key" ON "seudia"."water_logs"("user_id", "date");
ALTER TABLE "seudia"."water_logs" ADD CONSTRAINT "water_logs_cups_nonneg" CHECK ("cups" >= 0);

INSERT INTO "seudia"."water_logs" ("id", "user_id", "date", "cups", "created_at", "updated_at")
SELECT gen_random_uuid(), c."user_id", c."date", c."value", c."created_at", c."updated_at"
FROM "seudia"."habit_checkins" c
JOIN "seudia"."habits" h ON h."id" = c."habit_id"
WHERE h."auto_source" = 'agua' AND c."value" IS NOT NULL;

UPDATE "seudia"."habit_checkins" c SET "value" = NULL
FROM "seudia"."habits" h WHERE h."id" = c."habit_id" AND h."auto_source" = 'agua';

DROP INDEX "seudia"."habits_one_water_per_user";
ALTER TABLE "seudia"."habit_checkins" DROP CONSTRAINT "habit_checkins_value_nonneg";
-- E remover a linha de _prisma_migrations da migração nova, para o migrate deploy poder repetir.
```

   Observações: as notas já apagadas pelo novo fechamento NÃO voltam (ficam só na `done_list`; é o desenho). Se a migração 2 (FK) já tiver sido aplicada, remover as 10 FKs antes.
4. **Se for preciso voltar ao dump**: restaurar só o schema `seudia` em uma branch nova da Neon, conferir, e só então trocar a `DATABASE_URL`. Não restaurar a Neon inteira por cima (Meu Bolso).

### 8.3 O que NÃO está coberto

- Ligação com o Meu Bolso (Fase 6) e o mapeamento do usuário dele. Só foram deixados os cuidados.
- Troca do login por tabela de usuários e senha com hash.
- Coluna `email` e multiusuário.
- Tela de excluir hábito.
- A duplicidade da meta entre `habits.target` e `users.water_goal_cups` (D8).
- O tema salvo em `users.theme` não é lido no carregamento (o `layout.tsx` usa `localStorage`, linha 39); fora do escopo.
- Teste de carga ou concorrência real na Neon.
- Reconstituir notas de dias passados que já foram copiadas e editadas (não há como saber o que era nota).

---

## 9. Decisões e permissões do Benedito

### 9.1 Precisam de OK antes de executar

| # | Decisão | Recomendação |
| - | --- | --- |
| D1 | Aplicar `migrate deploy` na Neon real (migração 1) | Só depois do Passo 7. "Pode" explícito. |
| D2 | Se não existir hábito de água ao gravar copos: criar sob demanda em `biblioteca` ou dar erro | Criar sob demanda (2.3) |
| D3 | Migração 2 (FK `user_id -> users.id` com `ON DELETE CASCADE`) | Sim, separada, depois da 1 |
| D4 | Coluna `email` em `users` | Não agora |
| D5 | Migração 3 (apagar notas de dias já fechados) | Opcional; só depois de olhar a checagem 3.5 (c) |
| D6 | Instalar `@electric-sql/pglite` (e `pglite-socket`) como dependência de desenvolvimento | Sim; é só para teste |
| D7 | No fechamento manual, o texto do campo substitui as notas (nota criada em outro aparelho depois da tela abrir é descartada) | Aceitar; já é a decisão 3 |
| D8 | Meta de água em dois lugares (`users.water_goal_cups` e `habits.target`/nome) | Renomear o hábito do seed para "Beber água" e fazer `ajustarMetaDeAgua` atualizar `habits.target`; ou deixar como está |
| D9 | Manter o nome do campo `ctx.perfil` (tipo `User`) | Manter |
| D10 | Janela de publicação: migração e código no ar em sequência, com breve indisponibilidade | Aceitar |
| D11 | Dump do schema `seudia` antes da migração (leitura da Neon) | Sim |

### 9.2 Seguro de fazer sem pedir (nada toca a Neon)

- Escrever a migração, o schema, o código e os testes na branch de trabalho.
- Instalar dependências de teste (depois do D6).
- Rodar tudo no PGlite ou num Postgres local descartável.
- `npx prisma validate`, `npm run db:generate`, `npx tsc --noEmit`, `npm run lint`, `npm test`.
- `npm run test:e2e` contra banco de teste local.
- Atualizar `docs/brief.md`, `.env.example`, `README.md`, `CLAUDE.md`.

### 9.3 Proibido sem "pode" explícito (regra fixa)

- Qualquer comando contra a Neon real: `prisma migrate deploy`, `db:seed`, `psql`, `pg_dump`, mesmo `db:status`.
- `prisma migrate dev` em qualquer banco compartilhado, sempre.
- Restaurar a Neon inteira por cima.
- E2E destrutivo (`E2E_DESTRUTIVO=1`) fora de banco descartável.

---

## 10. Checklist final de conclusão

### 10.1 Técnico (antes de chamar de pronto)

- [ ] `npx prisma validate` sem erro.
- [ ] `migrate diff` depois das migrações dá vazio.
- [ ] `npm run db:generate` e `npx tsc --noEmit` sem erro.
- [ ] `npm run lint` verde (inclui Prettier nos `.md`).
- [ ] `npm test` verde, com os testes novos de migração, água, fechamento e done-list.
- [ ] `npm run test:e2e` verde com banco de teste; `E2E_DESTRUTIVO=1` verde em banco descartável.
- [ ] Nenhuma referência sobrando: `grep -rn "waterLog\|water_logs\|db\.profile\|Profile\b" src prisma e2e` sem resultado fora de migrações antigas.
- [ ] Contagem final: `\dt seudia.*` mostra exatamente 11 tabelas (`users`, `habits`, `habit_checkins`, `routine_blocks`, `workout_exercises`, `workout_logs`, `meals`, `notes`, `day_closes`, `push_subscriptions`, `notification_log`).
- [ ] Brief, `.env.example`, `README.md` e `CLAUDE.md` atualizados.
- [ ] Soma dos copos antes e depois da migração iguais (3.5 e).

### 10.2 No iPhone (depois do "pode" e da publicação, conforme CLAUDE.md)

1. Abrir o app pelo ícone na tela de início. Entrar. A tela Hoje abre com o nome e os hábitos de sempre.
2. **Corpo, água:** os copos de hoje aparecem como antes da mudança. Tocar em "+ 1 copo" até a meta. O contador sobe e, ao bater a meta, o card fica verde.
3. Fechar o app por completo, abrir de novo: os copos continuam. Em Hoje, "Beber..." fica feito (se o hábito estiver ativo).
4. Mudar a meta de água e o tamanho do copo em Corpo: o litro total muda e os copos continuam.
5. **Aviso de água:** se estiver abaixo da meta num horário de aviso (9h, 11h, 13h, 15h, 17h, 19h ou 21h), chega "Faltam N copos pra sua meta de água" e abre o Corpo.
6. **Registro (+) → Nota:** salvar duas notas. Abrir Fechar o dia: as duas aparecem na done-list.
7. **Fechar o dia:** editar a lista, fechar. O relatório do WhatsApp mostra a done-list digitada. Voltar à tela: a lista é a mesma.
8. Editar a done-list do dia fechado e salvar. Recarregar: aparece só a lista editada, sem item antigo.
9. Hoje mostra "dia fechado" e não deixa marcar nada.
10. **Fechamento automático:** deixar um dia sem fechar, com uma nota salva. Na manhã seguinte abrir o app: a banner/tela da done-list de ontem mostra a nota; editar e salvar funciona.
11. **Ajustes:** mudar parceiro, horário de fechar, descanso, tema e avisos de bloco e água. Recarregar: tudo persiste. O bloco "Fechar o dia" na Rotina acompanha o horário.
12. **Trilha:** abrir um hábito; definir como próximo e voltar; sem erro. Conferir que a água não apareceu duplicada.
13. **Avisos:** aviso de bloco ("Agora: ...") e de treino continuam chegando; "Enviar aviso de teste" em Ajustes funciona.
14. Sair e entrar de novo com a senha.
