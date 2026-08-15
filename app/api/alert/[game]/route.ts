import { NextRequest, NextResponse } from "next/server";
import { GAMES, GameKey, fetchLastDraws } from "@/lib/lottery";

/**
 * Envia o resultado mais recente para um chat do Telegram.
 * Protegida por ALERT_KEY (não passa pela sessão de login) — agende um cron:
 *   curl "https://seu-dominio/api/alert/lotofacil?key=SEU_ALERT_KEY"
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ game: string }> }
) {
  const { game } = await params;
  const key = request.nextUrl.searchParams.get("key");
  const expectedKey = process.env.ALERT_KEY;

  if (!expectedKey || key !== expectedKey) {
    return NextResponse.json({ error: "Chave inválida" }, { status: 401 });
  }
  if (!(game in GAMES)) {
    return NextResponse.json({ error: "Jogo inválido" }, { status: 400 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID não configurados" },
      { status: 500 }
    );
  }

  const [latest] = await fetchLastDraws(game as GameKey, 1);
  const config = GAMES[game as GameKey];
  const dezenas = latest.dezenas.map((n) => String(n).padStart(2, "0")).join(" ");

  const linhas = [
    `🍀 ${config.label} — concurso ${latest.concurso} (${latest.data})`,
    `Dezenas: ${dezenas}`,
  ];
  if (latest.extra) linhas.push(`Extra: ${latest.extra}`);
  if (latest.proximo?.acumulado) linhas.push("💰 ACUMULOU!");
  if (latest.proximo?.data) {
    const valor =
      latest.proximo.valorEstimado != null
        ? ` — prêmio estimado R$ ${latest.proximo.valorEstimado.toLocaleString("pt-BR")}`
        : "";
    linhas.push(`Próximo sorteio: ${latest.proximo.data}${valor}`);
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: linhas.join("\n") }),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Telegram respondeu ${res.status}` },
      { status: 502 }
    );
  }
  return NextResponse.json({ ok: true, concurso: latest.concurso });
}
