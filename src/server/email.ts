import "server-only";

type Mensagem = { para: string; assunto: string; texto: string; html: string };

/** Envia pelo Resend. Sem RESEND_API_KEY, em desenvolvimento só escreve o e-mail no terminal. */
export async function enviarEmail(m: Mensagem): Promise<void> {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY não definida.");
    }
    console.log(
      `\n[e-mail de desenvolvimento] para ${m.para}\n${m.assunto}\n${m.texto}\n`,
    );
    return;
  }
  const de = process.env.EMAIL_FROM;
  if (!de) throw new Error("EMAIL_FROM não definida.");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: de,
      to: [m.para],
      subject: m.assunto,
      text: m.texto,
      html: m.html,
    }),
  });
  if (!r.ok) {
    throw new Error(
      `Falha ao enviar e-mail (${r.status}): ${(await r.text()).slice(0, 200)}`,
    );
  }
}

export function enderecoDoApp(): string {
  const url = process.env.APP_URL?.replace(/\/+$/, "");
  if (!url) throw new Error("APP_URL não definida.");
  return url;
}

// Cores do app (docs/design/tokens.json). E-mail não lê variáveis CSS, então vão fixas e inline.
const COR = {
  fundo: "#faf6ef",
  cartao: "#ffffff",
  borda: "#eee6d8",
  tinta: "#26221c",
  suave: "#6a6256",
  sol: "#f2a566",
  solTexto: "#c8702e",
  brilho: "#fdf0e1",
};
// O Gmail no tema escuro inverte fundos claros. Um degradê da mesma cor por cima
// (background-image) é o jeito conhecido de ele deixar a cor como está.
const fixo = (cor: string) =>
  `background:${cor};background-image:linear-gradient(${cor},${cor})`;
const FONTE = `'Plus Jakarta Sans','Segoe UI',system-ui,-apple-system,Helvetica,Arial,sans-serif`;

// Faixa de amanhecer feita só com tabelas e cores (Gmail e Outlook cortam SVG e
// imagens fora de um endereço público): meio sol nascendo sobre três morros.
const amanhecer = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COR.brilho}" style="${fixo(COR.brilho)}"><tr><td align="center" style="padding:40px 0 0;line-height:0;font-size:0"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="140" height="70" bgcolor="${COR.sol}" style="width:140px;height:70px;${fixo(COR.sol)};border-radius:70px 70px 0 0;line-height:0;font-size:0">&nbsp;</td></tr></table></td></tr><tr><td height="10" bgcolor="#fcebd8" style="height:10px;line-height:10px;font-size:10px;${fixo("#fcebd8")}">&nbsp;</td></tr><tr><td height="10" bgcolor="#f9dcc0" style="height:10px;line-height:10px;font-size:10px;${fixo("#f9dcc0")}">&nbsp;</td></tr><tr><td height="10" bgcolor="#f5cba3" style="height:10px;line-height:10px;font-size:10px;${fixo("#f5cba3")}">&nbsp;</td></tr></table>`;

type Pecas = {
  previa: string;
  titulo: string;
  intro: string;
  destaque?: string;
  rodape: string;
};

const caixa = ({ previa, titulo, intro, destaque, rodape }: Pecas) => `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${titulo}</title></head>
<body style="margin:0;padding:0;${fixo(COR.fundo)}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${previa}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${fixo(COR.fundo)}"><tr><td align="center" style="padding:36px 16px">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:520px">
<tr><td align="center" style="padding:0 0 18px;font-family:${FONTE};font-size:26px;font-weight:700;letter-spacing:-0.02em;color:${COR.tinta}">Seu Dia</td></tr>
<tr><td bgcolor="${COR.cartao}" style="${fixo(COR.cartao)};border:1px solid ${COR.borda};border-radius:24px;overflow:hidden">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td style="border-radius:24px 24px 0 0;overflow:hidden">${amanhecer}</td></tr>
<tr><td align="center" style="padding:34px 36px 6px;font-family:${FONTE}"><h1 style="margin:0;font-size:30px;line-height:1.15;font-weight:700;letter-spacing:-0.03em;color:${COR.tinta}">${titulo}</h1>
<p style="margin:12px 0 0;font-size:17px;line-height:1.55;color:${COR.suave}">${intro}</p></td></tr>
${destaque ? `<tr><td style="padding:24px 36px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${COR.brilho}" style="${fixo(COR.brilho)};border:1px solid #f6e3cd;border-radius:18px;padding:26px 8px 26px 20px;font-family:'SF Mono','Cascadia Mono',Consolas,monospace;font-size:46px;line-height:1;font-weight:700;letter-spacing:14px;color:${COR.solTexto}">${destaque}</td></tr></table></td></tr>` : ""}
<tr><td align="center" style="padding:22px 36px 36px;font-family:${FONTE};font-size:14px;line-height:1.6;color:${COR.suave}">${rodape}</td></tr>
</table></td></tr>
<tr><td align="center" style="padding:22px 8px 0;font-family:${FONTE};font-size:12px;line-height:1.6;color:#9a9183">Seu Dia &middot; hábitos, rotina, corpo e bolso.<br>Você recebeu esta mensagem porque alguém usou este e-mail no Seu Dia.</td></tr>
</table></td></tr></table></body></html>`;

export function emailDeCodigoDeCadastro(codigo: string): Omit<Mensagem, "para"> {
  return {
    assunto: `Seu código do Seu Dia: ${codigo}`,
    texto: `Seu código para criar a conta no Seu Dia é ${codigo}.\n\nEle vale por 10 minutos. Se não foi você, ignore esta mensagem.`,
    html: caixa({
      previa: `Seu código é ${codigo}. Vale por 10 minutos.`,
      titulo: "Confirme seu e-mail",
      intro: "Digite este código no Seu Dia para criar sua conta.",
      destaque: codigo,
      rodape:
        "O código vale por <strong>10 minutos</strong> e só funciona uma vez.<br>Se não foi você, ignore esta mensagem. Nada será criado.",
    }),
  };
}

export function emailDeCodigoDeSenha(codigo: string): Omit<Mensagem, "para"> {
  return {
    assunto: `Código para nova senha: ${codigo}`,
    texto: `Seu código para escolher uma nova senha no Seu Dia é ${codigo}.\n\nEle vale por 10 minutos. Se não foi você, ignore esta mensagem. Sua senha continua a mesma.`,
    html: caixa({
      previa: `Seu código é ${codigo}. Vale por 10 minutos.`,
      titulo: "Escolha uma nova senha",
      intro: "Digite este código no Seu Dia para trocar sua senha.",
      destaque: codigo,
      rodape:
        "O código vale por <strong>10 minutos</strong> e só funciona uma vez.<br>Se não foi você, ignore esta mensagem. Sua senha continua a mesma.",
    }),
  };
}

export function emailDeContaExistente(link: string): Omit<Mensagem, "para"> {
  return {
    assunto: "Você já tem conta no Seu Dia",
    texto: `Alguém tentou criar uma conta com este e-mail, mas ele já tem uma. Entre em ${link}\nSe esqueceu a senha, use "Esqueci a senha" na tela de entrada.\n\nSe não foi você, ignore esta mensagem.`,
    html: caixa({
      previa: "Este e-mail já tem conta. Entre normalmente.",
      titulo: "Você já tem conta",
      intro:
        'Alguém tentou criar uma conta com este e-mail, mas ele já tem uma. Entre normalmente. Se esqueceu a senha, use "Esqueci a senha" na tela de entrada.',
      rodape: `<a href="${link}" style="color:${COR.solTexto};font-weight:600">Ir para a entrada</a><br><br>Se não foi você, ignore esta mensagem.`,
    }),
  };
}
