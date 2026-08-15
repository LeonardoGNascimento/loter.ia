import { NextRequest, NextResponse } from "next/server";
import { GAMES, GameKey, computeStats, fetchLastDraws } from "@/lib/lottery";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ game: string }> }
) {
  const { game } = await params;

  if (!(game in GAMES)) {
    return NextResponse.json(
      { error: `Jogo inválido. Use: ${Object.keys(GAMES).join(", ")}` },
      { status: 400 }
    );
  }

  const countParam = request.nextUrl.searchParams.get("count");
  const count = Math.min(Math.max(Number(countParam) || 10, 2), 100);

  try {
    const draws = await fetchLastDraws(game as GameKey, count);
    return NextResponse.json(computeStats(game as GameKey, draws));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao consultar API da Caixa" },
      { status: 502 }
    );
  }
}
