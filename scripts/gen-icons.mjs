// Gera os ícones do PWA a partir do símbolo em docs/design/logos.
// O símbolo (viewBox 48) fica centrado sobre o fundo `bg` do tema claro.
import fs from "node:fs";
import sharp from "sharp";

const BG = "#FAF7F2";
const out = "public/icons";
fs.mkdirSync(out, { recursive: true });

// Meio sol (sun) sobre a linha do horizonte (ink), como no símbolo original.
const symbol = `
  <path d="M10 31a14 14 0 0 1 28 0Z" fill="#E0772F"/>
  <line x1="4" y1="33" x2="44" y2="33" stroke="#1B1A17" stroke-width="3" stroke-linecap="round"/>`;

function icon(size, scale) {
  const s = (size * scale) / 48;
  const offset = (size - 48 * s) / 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="${BG}"/>
      <g transform="translate(${offset} ${offset - 2 * s}) scale(${s})">${symbol}</g>
    </svg>`,
  );
}

const jobs = [
  ["icon-192.png", 192, 0.62],
  ["icon-512.png", 512, 0.62],
  // Maskable: o símbolo fica dentro da zona segura (80% central).
  ["icon-maskable-512.png", 512, 0.5],
  ["apple-touch-icon.png", 180, 0.62],
];

for (const [name, size, scale] of jobs) {
  await sharp(icon(size, scale)).png().toFile(`${out}/${name}`);
  console.log("ok", name);
}
