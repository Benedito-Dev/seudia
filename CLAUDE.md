# Seu Dia

Sistema de hábitos, rotina, corpo e bolso. Uso pessoal primeiro, produto depois.

## Antes de qualquer tarefa
- Leia `docs/brief.md`: regras de produto, stack, modelo de dados, notificações, MCP e as fases.
- Cores, fontes e espaçamentos vêm de `docs/design/tokens.json`. Nunca use cor solta no código.
- As telas de referência estão em `docs/design/telas/` (veja o README de lá).

## Como trabalhamos
- Uma fase por vez, na ordem do brief. Não comece a próxima sem a anterior testada no celular.
- Mostre o plano antes de escrever código.
- Ao fim de cada fase, liste o que testar manualmente no iPhone.
- Textos da interface em português do Brasil, tom curto e sem ponto de exclamação.

## Stack
Next.js (App Router) + TypeScript, Vercel, Neon (schema `seudia`, mesmo banco do Meu Bolso),
Prisma (mesmo ORM do Meu Bolso), PWA + Web Push. Datas guardadas em UTC; fuso do usuário na tabela `users`.

## Qualidade
- `npm test`: Vitest para as regras em `src/lib/rules` (dia firme, trilha, validação de blocos).
- `npm run test:e2e`: Playwright para os fluxos principais.
- `npm run lint`: ESLint + Prettier.
- Mantenha um `.env.example` com todas as variáveis, sem valores reais.
