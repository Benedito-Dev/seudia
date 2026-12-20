import type { NextConfig } from "next";

// Cabeçalhos de segurança (só em produção: o modo de desenvolvimento do Next precisa de eval).
// Scripts e estilos inline continuam liberados porque o Next injeta os dele assim; o resto fica
// restrito ao próprio app. Avisos (push) não passam por aqui: o service worker é do mesmo
// domínio (worker-src) e quem entrega o aviso é o navegador.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const cabecalhos = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@node-rs/argon2"],
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    return [{ source: "/:path*", headers: cabecalhos }];
  },
  // O "N" do modo de desenvolvimento fica à direita, longe do menu lateral.
  devIndicators: { position: "bottom-right" },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
