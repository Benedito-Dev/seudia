// Gera os ícones do PWA a partir do símbolo em docs/design/logos.
// O símbolo (viewBox 48) fica centrado sobre o fundo `bg` do tema claro.
import fs from "node:fs";
import sharp from "sharp";

const BG = "#FAF6EF";
const out = "public/icons";
fs.mkdirSync(out, { recursive: true });

// Meio sol (sun) sobre a linha do horizonte (ink), como no símbolo original.
const symbol = `
  <circle cx="24" cy="24" r="19.5" fill="#E0772F"/>
  <path d="M5.25 28.5c6-4.5 12-4.5 18.75 0s12.750 4.500 18.750 0" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>
  <path d="M4.500 36c6-4.500 12-4.500 19.500 0s13.500 4.500 19.500 0" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>`;

function icon(size, scale) {
  const s = (size * scale) / 48;
  const offset = (size - 48 * s) / 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="${BG}"/>
      <g transform="translate(${offset} ${offset}) scale(${s})">${symbol}</g>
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

// Favicon: símbolo maior, fundo transparente (aparece bem em abas claras e escuras).
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <circle cx="16" cy="16" r="15" fill="#E0772F"/>
  <path d="M2.500 19.500c4-3 8-3 13.500 0s9.500 3 13.500 0" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.200" stroke-linecap="round"/>
  <path d="M2 24.500c4-3 8-3 14 0s10 3 14 0" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.200" stroke-linecap="round"/>
</svg>
`;
fs.writeFileSync("src/app/icon.svg", FAVICON_SVG);
console.log("ok icon.svg");

// .ico com PNGs de 16, 32 e 48 px (o formato ICO aceita PNG dentro).
const tamanhos = [16, 32, 48];
const pngs = await Promise.all(
  tamanhos.map((t) =>
    sharp(Buffer.from(FAVICON_SVG), { density: 600 })
      .resize(t, t, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer(),
  ),
);
const cabecalho = Buffer.alloc(6);
cabecalho.writeUInt16LE(0, 0);
cabecalho.writeUInt16LE(1, 2);
cabecalho.writeUInt16LE(pngs.length, 4);
let deslocamento = 6 + 16 * pngs.length;
const entradas = pngs.map((png, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(tamanhos[i], 0);
  e.writeUInt8(tamanhos[i], 1);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(png.length, 8);
  e.writeUInt32LE(deslocamento, 12);
  deslocamento += png.length;
  return e;
});
fs.writeFileSync("src/app/favicon.ico", Buffer.concat([cabecalho, ...entradas, ...pngs]));
console.log("ok favicon.ico");
