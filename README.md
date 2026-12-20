# ☀️ Seu Dia

Sistema pessoal de constância que junta hábitos, rotina, treino e dinheiro num só app. Inspirado no livro *Hackeando Tudo*: você começa com poucos hábitos e, a cada 7 dias firmes seguidos, destrava o próximo. O app lembra cada bloco do dia, cobra pelo celular e registra tudo no fechamento do dia.

## 🚀 Começando

Essas instruções permitem rodar uma cópia do projeto na sua máquina para desenvolvimento e teste.

Consulte **[Implantação](#-implantação)** para saber como colocar o projeto no ar.

### 📋 Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou mais recente
- npm (vem com o Node)
- Um banco no [Neon](https://neon.tech/) (o mesmo do Meu Bolso)
- Conta na [Vercel](https://vercel.com/) para deploy

```bash
node -v   # v20 ou mais recente
```

### 🔧 Instalação

Clone o repositório:

```bash
git clone https://github.com/Benedito-Dev/seudia.git
cd seudia
```

Instale as dependências:

```bash
npm install
```

Crie o arquivo de ambiente e preencha as variáveis (banco, senha do app, chaves de notificação):

```bash
cp .env.example .env.local
```

Aplique as migrações e crie o usuário e os hábitos (`npm run db:deploy` e `npm run db:seed`). Nunca use `prisma migrate dev` no banco compartilhado.

Rode o projeto:

```bash
npm run dev
```

Contas novas nascem em `/criar-conta`: a pessoa digita e-mail e senha, recebe um código de 6 números por e-mail (Resend) e, ao confirmar, a conta é criada. Sem `RESEND_API_KEY`, em desenvolvimento o código aparece no terminal.

Abra `http://localhost:3000`, entre com o e-mail de `APP_EMAIL` e a senha (gere o hash dela com `npm run senha` e coloque em `APP_PASSWORD_HASH`; em desenvolvimento, `APP_PASSWORD` em texto puro também serve) e a tela **Hoje** aparece com seus hábitos do dia.

## ⚙️ Executando os testes

```bash
npm test
```

### 🔩 Testes de ponta a ponta

Simulam o uso real no navegador: marcar um hábito, criar um bloco na rotina, fechar o dia. Garantem que as regras principais (dia firme, destrave após 7 dias, blocos sem conflito) continuam funcionando a cada mudança.

```bash
npm run test:e2e
```

### ⌨️ Testes de estilo de código

Verificam padrão de escrita e formatação, para o código continuar legível conforme cresce.

```bash
npm run lint
```

## 📦 Implantação

O deploy é feito na **Vercel**, conectada a este repositório: cada push na `main` publica uma nova versão.

1. Importe o repositório na Vercel.
2. Cadastre as variáveis de ambiente do `.env.example`.
3. No iPhone, abra o site no Safari e use **Compartilhar → Adicionar à Tela de Início** para instalar como app e receber notificações.

## 🛠️ Construído com

* [Next.js](https://nextjs.org/) - Framework web
* [TypeScript](https://www.typescriptlang.org/) - Linguagem
* [Neon](https://neon.tech/) - Banco de dados Postgres
* [Vercel](https://vercel.com/) - Hospedagem e agendamento
* [web-push](https://github.com/web-push-libs/web-push) - Notificações no celular
* [Model Context Protocol](https://modelcontextprotocol.io/) - Integração com o Claude

## 🖇️ Colaborando

Projeto privado. Mudanças são feitas em fases, seguindo o [`docs/brief.md`](docs/brief.md) e as regras do [`CLAUDE.md`](CLAUDE.md).

## 📌 Versão

Usamos [SemVer](http://semver.org/) para controle de versão. Para as versões disponíveis, veja as [tags deste repositório](https://github.com/Benedito-Dev/seudia/tags).

## ✒️ Autores

* **Benedito** - Criação, design e desenvolvimento - [Benedito-Dev](https://github.com/Benedito-Dev)

## 📄 Licença

Projeto proprietário. Todos os direitos reservados © 2026 Benedito.

## 🎁 Expressões de gratidão

* Raiam Santos, pelo *Hackeando Tudo*, que inspirou a ideia 📖
* Ao parceiro de constância que recebe o relatório todo dia 🫂

---

⌨️ com ❤️ por [Benedito](https://github.com/Benedito-Dev) ☀️
