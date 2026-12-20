// Manda para a Vercel (produção) as variáveis secretas que estão no seu .env.local.
// Você roda no terminal; os valores nunca aparecem na tela.
// Uso: node scripts/enviar-segredos-vercel.mjs
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const NOMES = [
  "DATABASE_URL",
  "DIRECT_URL",
  "RESEND_API_KEY",
  "BOLSO_CHAVE",
  "CRON_SECRET",
  "VAPID_PRIVATE_KEY",
  "VAPID_PUBLIC_KEY",
  "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
];

const valores = {};
for (const linha of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = linha.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!m) continue;
  let v = m[2].trim();
  if (/^".*"$/.test(v) || /^'.*'$/.test(v)) v = v.slice(1, -1);
  valores[m[1]] = v.replace(/\\\$/g, "$");
}

let falhas = 0;
for (const nome of NOMES) {
  const v = valores[nome];
  if (!v) {
    console.log(`FALTA  ${nome} (não está no .env.local)`);
    falhas++;
    continue;
  }
  if (nome === "CRON_SECRET" && v.length < 16) {
    console.log(`CURTO  ${nome} (mínimo 16 caracteres)`);
    falhas++;
    continue;
  }
  const r = spawnSync(
    "vercel",
    ["env", "add", nome, "production", "--force", "--sensitive"],
    {
      input: v,
      shell: true,
      encoding: "utf8",
    },
  );
  if (r.status === 0) console.log(`ok     ${nome}`);
  else {
    console.log(`ERRO   ${nome}`);
    falhas++;
  }
}
console.log(
  falhas ? `\n${falhas} problema(s). Corrija e rode de novo.` : "\nTudo enviado.",
);
process.exit(falhas ? 1 : 0);
