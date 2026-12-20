// Gera o hash argon2 da sua senha para colocar em APP_PASSWORD_HASH.
//   npm run senha            (pede a senha no terminal; ela não aparece na tela)
// No .env.local, escreva cada "$" do hash como "\$" (senão o Next o lê como variável).
// Na Vercel, cole o hash do jeito que sai, sem barras.
import { hash } from "@node-rs/argon2";

const senha = await new Promise((ok) => {
  process.stdout.write("Senha: ");
  const stdin = process.stdin;
  stdin.setRawMode?.(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  let texto = "";
  stdin.on("data", (c) => {
    for (const ch of c) {
      if (ch === "\r" || ch === "\n") {
        stdin.setRawMode?.(false);
        stdin.pause();
        process.stdout.write("\n");
        return ok(texto);
      }
      if (ch === "\u0003") process.exit(1);
      if (ch === "\u007f") texto = texto.slice(0, -1);
      else texto += ch;
    }
  });
});
if (senha.length < 12) {
  console.error("Use pelo menos 12 caracteres.");
  process.exit(1);
}
const h = await hash(senha);
console.log("\nAPP_PASSWORD_HASH (Vercel, sem barras):\n" + h);
console.log("\nAPP_PASSWORD_HASH (.env.local, com \\$):\n" + h.replaceAll("$", "\\$"));
