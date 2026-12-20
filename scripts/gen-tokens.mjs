import fs from "node:fs";
const t = JSON.parse(fs.readFileSync("docs/design/tokens.json", "utf8"));
const colors = t.color.tokens;
const block = (theme, indent) =>
  colors.map((c) => `${indent}--${c.name}: ${c.value[theme]};`).join("\n");
const flat = (list) => list.map((x) => `  --${x.name}: ${x.value};`).join("\n");

const css = `/* Gerado a partir de docs/design/tokens.json. Não edite os valores à mão. */

:root {
  color-scheme: light;
${block("light", "  ")}

${flat(t.spacing.tokens)}

${flat(t.radius.tokens)}

${flat(t.size.tokens)}
}

/* Sem escolha salva, segue o sistema. */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
${block("dark", "    ")}
  }
}

/* Escolha explícita da pessoa. */
:root[data-theme="dark"] {
  color-scheme: dark;
${block("dark", "  ")}
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
}

body {
  background: linear-gradient(180deg, var(--glow) 0, var(--bg) 340px) fixed var(--bg);
  color: var(--ink);
  font-family: var(--font-sans), ${t.type.families.sans};
  font-size: 15px;
  line-height: 22px;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
  -webkit-text-size-adjust: 100%;
}

button,
input {
  font: inherit;
  color: inherit;
}

.font-display {
  font-family: var(--font-sans), ${t.type.families.display};
}

.t-logo {
  font-family: var(--font-sans), ${t.type.families.display};
  font-size: 26px;
  line-height: 1;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.t-greeting {
  font-family: var(--font-sans), ${t.type.families.display};
  font-size: 32px;
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.t-number-xl {
  font-size: 30px;
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.t-screen-title {
  font-size: 26px;
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.t-title {
  font-size: 18px;
  line-height: 24px;
  font-weight: 600;
}
.t-body-strong {
  font-size: 16px;
  line-height: 22px;
  font-weight: 500;
}
.t-body {
  font-size: 15px;
  line-height: 22px;
  font-weight: 400;
}
.t-label {
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
  color: var(--muted);
}
.t-overline {
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}
.t-micro {
  font-size: 11px;
  line-height: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
}
`;
fs.writeFileSync("src/app/globals.css", css);
