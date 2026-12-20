// Prepara a conta do dono: pergunta o e-mail e a senha (a senha não aparece na tela),
// gera o hash argon2 e grava APP_EMAIL e APP_PASSWORD_HASH no .env.local.
//   npm run senha
// Só o `npm run db:seed` lê essas duas variáveis, uma vez, para ligar o e-mail e a
// senha à conta que já existe. A senha em si nunca é gravada em lugar nenhum.
import { createInterface } from "node:readline/promises";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { hash } from "@node-rs/argon2";

function perguntarSenha(rotulo) {
  return new Promise((ok) => {
    process.stdout.write(rotulo);
    const stdin = process.stdin;
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let texto = "";
    const ler = (c) => {
      for (const ch of c) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off("data", ler);
          process.stdout.write("\n");
          return ok(texto);
        }
        if (ch === "\u0003") process.exit(1);
        if (ch === "\u007f") texto = texto.slice(0, -1);
        else texto += ch;
      }
    };
    stdin.on("data", ler);
  });
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const email = (await rl.question("E-mail da sua conta: ")).trim().toLowerCase();
rl.close();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Esse e-mail não parece certo.");
  process.exit(1);
}
const senha = await perguntarSenha("Senha (mínimo 10 caracteres): ");
if (senha.length < 10) {
  console.error("Use pelo menos 10 caracteres.");
  process.exit(1);
}
if (senha !== (await perguntarSenha("Repita a senha: "))) {
  console.error("As senhas não são iguais.");
  process.exit(1);
}
const h = await hash(senha);

// No .env.local cada "$" do hash vira "\$" (senão o Next o lê como variável).
const arquivo = ".env.local";
let texto = existsSync(arquivo) ? readFileSync(arquivo, "utf8") : "";
texto = texto.replace(/^(APP_EMAIL|APP_PASSWORD_HASH)=.*\r?\n?/gm, "");
if (texto && !texto.endsWith("\n")) texto += "\n";
texto += `APP_EMAIL="${email}"\nAPP_PASSWORD_HASH="${h.replaceAll("$", "\\$")}"\n`;
writeFileSync(arquivo, texto);
console.log("\nPronto. APP_EMAIL e APP_PASSWORD_HASH foram gravados no .env.local.");
