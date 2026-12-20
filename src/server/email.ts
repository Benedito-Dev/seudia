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

const caixa = (conteudo: string) =>
  `<div style="font-family:system-ui,Segoe UI,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2a2118">${conteudo}<p style="color:#8a7d6e;font-size:13px;margin-top:32px">Seu Dia</p></div>`;

const bloco = (codigo: string) =>
  `<p style="font-size:34px;letter-spacing:8px;font-weight:700;background:#f6efe5;border-radius:12px;padding:16px 20px;text-align:center">${codigo}</p>`;

export function emailDeCodigoDeCadastro(codigo: string): Omit<Mensagem, "para"> {
  return {
    assunto: `Seu código do Seu Dia: ${codigo}`,
    texto: `Seu código para criar a conta no Seu Dia é ${codigo}.\n\nEle vale por 10 minutos. Se não foi você, ignore esta mensagem.`,
    html: caixa(
      `<h2>Confirme seu e-mail</h2><p>Digite este código no Seu Dia para criar sua conta. Ele vale por 10 minutos.</p>${bloco(codigo)}<p style="font-size:13px;color:#8a7d6e">Se não foi você, ignore esta mensagem.</p>`,
    ),
  };
}

export function emailDeCodigoDeSenha(codigo: string): Omit<Mensagem, "para"> {
  return {
    assunto: `Código para nova senha: ${codigo}`,
    texto: `Seu código para escolher uma nova senha no Seu Dia é ${codigo}.\n\nEle vale por 10 minutos. Se não foi você, ignore esta mensagem. Sua senha continua a mesma.`,
    html: caixa(
      `<h2>Nova senha</h2><p>Digite este código no Seu Dia para escolher uma nova senha. Ele vale por 10 minutos.</p>${bloco(codigo)}<p style="font-size:13px;color:#8a7d6e">Se não foi você, ignore esta mensagem. Sua senha continua a mesma.</p>`,
    ),
  };
}

export function emailDeContaExistente(link: string): Omit<Mensagem, "para"> {
  return {
    assunto: "Você já tem conta no Seu Dia",
    texto: `Alguém tentou criar uma conta com este e-mail, mas ele já tem uma. Entre em ${link}\nSe esqueceu a senha, use "Esqueci a senha" na tela de entrada.\n\nSe não foi você, ignore esta mensagem.`,
    html: caixa(
      `<h2>Você já tem conta</h2><p>Alguém tentou criar uma conta com este e-mail, mas ele já tem uma. Entre normalmente. Se esqueceu a senha, use "Esqueci a senha" na tela de entrada.</p><p><a href="${link}">${link}</a></p><p style="font-size:13px;color:#8a7d6e">Se não foi você, ignore esta mensagem.</p>`,
    ),
  };
}
