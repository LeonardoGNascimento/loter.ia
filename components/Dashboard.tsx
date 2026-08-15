"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { GAMES, GameKey, GameStats } from "@/lib/lottery";

const COUNT_OPTIONS = [10, 15, 20, 30, 50, 100];
// centro 3x3 do volante 5x5 da Lotofácil
const MIOLO_LOTOFACIL = new Set([7, 8, 9, 12, 13, 14, 17, 18, 19]);
type SortMode = "numero" | "frequencia";
type Aba = "resumo" | "analise" | "palpites" | "conferir";

const ABAS: [Aba, string][] = [
  ["resumo", "📋 Resumo"],
  ["analise", "📊 Análise"],
  ["palpites", "🎯 Palpites"],
  ["conferir", "✅ Conferir"],
];

/** Sorteios da Caixa acontecem por volta das 20h de Brasília (23h UTC) */
function parseDataSorteio(data: string): Date | null {
  const [dia, mes, ano] = data.split("/").map(Number);
  if (!dia || !mes || !ano) return null;
  return new Date(Date.UTC(ano, mes - 1, dia, 23, 0, 0));
}

function Countdown({ data }: { data: string }) {
  const [restante, setRestante] = useState<string | null>(null);

  useEffect(() => {
    const alvo = parseDataSorteio(data);
    if (!alvo) return;
    const atualiza = () => {
      const ms = alvo.getTime() - Date.now();
      if (ms <= 0) {
        setRestante(null);
        return;
      }
      const totalMin = Math.floor(ms / 60000);
      const dias = Math.floor(totalMin / (60 * 24));
      const horas = Math.floor((totalMin % (60 * 24)) / 60);
      const min = totalMin % 60;
      setRestante(dias > 0 ? `${dias}d ${horas}h ${min}min` : `${horas}h ${min}min`);
    };
    atualiza();
    const id = setInterval(atualiza, 30000);
    return () => clearInterval(id);
  }, [data]);

  if (!restante) return null;
  return (
    <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-semibold tabular-nums">
      ⏱ em {restante}
    </span>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [game, setGame] = useState<GameKey>("lotofacil");
  const [count, setCount] = useState(10);
  const [sort, setSort] = useState<SortMode>("numero");
  const [data, setData] = useState<GameStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dezenaSelecionada, setDezenaSelecionada] = useState<number | null>(null);
  const [picksCompartilhados, setPicksCompartilhados] = useState<number[] | null>(null);
  const [aba, setAba] = useState<Aba>("resumo");

  // jogo compartilhado por link: /?g=lotofacil&d=01-03-05...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const g = params.get("g");
    const d = params.get("d");
    if (!g || !d || !(g in GAMES)) return;
    const dezenas = d
      .split("-")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= GAMES[g as GameKey].min && n <= GAMES[g as GameKey].max);
    if (dezenas.length === 0) return;
    setGame(g as GameKey);
    setPicksCompartilhados([...new Set(dezenas)].sort((a, b) => a - b));
    setAba("conferir");
    window.history.replaceState(null, "", "/");
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/stats/${game}?count=${count}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erro ao carregar dados");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [game, count]);

  useEffect(() => {
    load();
    setDezenaSelecionada(null);
  }, [load]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const config = GAMES[game];
  const maxFreq = data ? Math.max(...data.stats.map((s) => s.frequencia), 1) : 1;

  const sortedStats = useMemo(() => {
    if (!data) return [];
    if (sort === "numero") return data.stats;
    return [...data.stats].sort(
      (a, b) => b.frequencia - a.frequencia || a.numero - b.numero
    );
  }, [data, sort]);

  const topStat = useMemo(() => {
    if (!data) return null;
    return data.stats.reduce((best, s) => (s.frequencia > best.frequencia ? s : best));
  }, [data]);

  const bottomStat = useMemo(() => {
    if (!data) return null;
    return data.stats.reduce((worst, s) => (s.frequencia < worst.frequencia ? s : worst));
  }, [data]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* header */}
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-xl text-white shadow"
            style={{ backgroundColor: config.color }}
          >
            🍀
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold leading-tight">
              loter<span style={{ color: config.color }}>.ia</span>
            </h1>
            <p className="text-xs text-zinc-500">Dados oficiais da Caixa</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <a
              href="/novidades"
              className="text-sm text-zinc-500 transition hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              ✨ Novidades
            </a>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 md:pb-6">
        {/* seleção de jogo */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {Object.values(GAMES).map((g) => (
            <button
              key={g.key}
              onClick={() => setGame(g.key)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                game === g.key
                  ? "text-white shadow-md"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
              style={game === g.key ? { backgroundColor: g.color } : undefined}
            >
              <span
                className={`h-2 w-2 rounded-full ${game === g.key ? "bg-white/70" : ""}`}
                style={game !== g.key ? { backgroundColor: g.color } : undefined}
              />
              {g.label}
            </button>
          ))}
        </div>

        {/* controles */}
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
            Últimos
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              {COUNT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            concursos
          </label>

          <div className="flex rounded-lg border border-zinc-300 p-0.5 text-sm dark:border-zinc-700">
            {(
              [
                ["numero", "Por número"],
                ["frequencia", "Mais sorteadas"],
              ] as [SortMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setSort(mode)}
                className={`rounded-md px-3 py-1 transition ${
                  sort === mode
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={load}
            disabled={loading}
            className="ml-auto rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            ↻ Atualizar
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-300 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
            <button onClick={load} className="ml-3 font-medium underline">
              Tentar de novo
            </button>
          </div>
        )}

        {loading && <DashboardSkeleton />}

        {data && !loading && (
          <>
            {/* próximo sorteio */}
            {data.proximo && (data.proximo.data || data.proximo.valorEstimado) && (
              <div
                className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border px-5 py-4 text-white"
                style={{ backgroundColor: config.color, borderColor: config.color }}
              >
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide opacity-80">
                    Próximo sorteio
                  </p>
                  <p className="text-xl font-bold tabular-nums">
                    {data.proximo.data ?? "—"}
                  </p>
                </div>
                {data.proximo.valorEstimado != null && data.proximo.valorEstimado > 0 && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide opacity-80">
                      Prêmio estimado
                    </p>
                    <p className="text-xl font-bold tabular-nums">
                      {data.proximo.valorEstimado.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                        maximumFractionDigits: 0,
                      })}
                    </p>
                  </div>
                )}
                <span className="ml-auto flex flex-wrap items-center gap-2">
                  {data.proximo.data && <Countdown data={data.proximo.data} />}
                  {data.proximo.acumulado && (
                    <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">
                      💰 ACUMULOU
                    </span>
                  )}
                </span>
              </div>
            )}

            {/* navegação por tarefa (desktop) */}
            <div className="mb-6 hidden gap-1 overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-1 md:flex dark:border-zinc-800 dark:bg-zinc-900">
              {ABAS.map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setAba(key)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition ${
                    aba === key
                      ? "text-white shadow"
                      : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                  }`}
                  style={aba === key ? { backgroundColor: config.color } : undefined}
                >
                  {label}
                </button>
              ))}
            </div>

            {aba === "resumo" && (
              <>
            {/* resumo */}
            <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <SummaryCard
                label="Último concurso"
                value={`#${data.ultimoConcurso}`}
                hint={data.draws[0].data}
              />
              <SummaryCard
                label="Período analisado"
                value={`${data.totalConcursos} edições`}
                hint={`#${data.draws[data.draws.length - 1].concurso} a #${data.ultimoConcurso}`}
              />
              <SummaryCard
                label="Mais sorteada"
                value={topStat ? String(topStat.numero).padStart(2, "0") : "—"}
                hint={topStat ? `${topStat.frequencia}x · ${topStat.percentual}%` : ""}
                accent={config.color}
              />
              <SummaryCard
                label="Menos sorteada"
                value={bottomStat ? String(bottomStat.numero).padStart(2, "0") : "—"}
                hint={
                  bottomStat ? `${bottomStat.frequencia}x · ${bottomStat.percentual}%` : ""
                }
              />
            </div>

              </>
            )}

            {aba === "palpites" && (
              <>
            {/* possíveis números */}
            <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-1 flex items-center gap-2">
                <h2 className="text-lg font-semibold">🎯 Possíveis números</h2>
              </div>
              <p className="mb-4 text-xs text-zinc-400">
                Combinações montadas a partir das últimas {data.totalConcursos} edições.
                Nenhuma tem chance maior que um jogo aleatório — sorteio não tem memória.
              </p>

              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <PatternChip
                  label="Pares por concurso"
                  value={`${data.analise.padroes.mediaPares}`}
                  hint={`de ${config.drawn} dezenas`}
                />
                <PatternChip
                  label="Soma média"
                  value={`${data.analise.padroes.mediaSoma}`}
                  hint={`último: ${data.analise.padroes.somaUltimo}`}
                />
                <PatternChip
                  label="Repetem do anterior"
                  value={`${data.analise.padroes.mediaRepetidas}`}
                  hint="média por concurso"
                />
                <PatternChip
                  label="Consecutivas"
                  value={`${data.analise.padroes.mediaConsecutivos}`}
                  hint="pares em sequência (ex. 24-25)"
                />
                {data.analise.padroes.mediaMoldura != null && (
                  <PatternChip
                    label="Moldura"
                    value={`${data.analise.padroes.mediaMoldura}`}
                    hint="dezenas na borda do volante"
                  />
                )}
                <PatternChip
                  label="Período"
                  value={`${data.totalConcursos}`}
                  hint="edições analisadas"
                />
              </div>

              <div className="grid gap-3 lg:grid-cols-3">
                {data.analise.sugestoes.map((s) => (
                  <SuggestionCard key={s.nome} sugestao={s} color={config.color} />
                ))}
              </div>

              {/* duplas e trios quentes */}
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {(
                  [
                    ["🔗 Duplas que mais saem juntas", data.analise.duplasQuentes],
                    ["🧩 Trios que mais saem juntos", data.analise.triosQuentes],
                  ] as const
                ).map(([titulo, combos]) => (
                  <div
                    key={titulo}
                    className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
                  >
                    <h3 className="mb-3 text-sm font-semibold">{titulo}</h3>
                    <div className="flex flex-wrap gap-2">
                      {combos.map((c) => (
                        <span
                          key={c.dezenas.join("-")}
                          className="flex items-center gap-1 rounded-full bg-zinc-100 py-1 pl-1 pr-2.5 dark:bg-zinc-800"
                        >
                          {c.dezenas.map((n) => (
                            <span
                              key={n}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white tabular-nums"
                              style={{ backgroundColor: config.color }}
                            >
                              {String(n).padStart(2, "0")}
                            </span>
                          ))}
                          <span className="text-xs tabular-nums text-zinc-500">
                            ×{c.vezes}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {/* palpite pelos padrões */}
                <div className="mt-4 rounded-xl border-2 p-4" style={{ borderColor: config.color }}>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">🧬 Palpite pelos padrões dos sorteios</h3>
                    <CopyButton dezenas={data.analise.palpitePadroes.dezenas} />
                  </div>
                  <p className="mb-3 text-xs text-zinc-400">
                    Jogo montado imitando o comportamento das últimas {data.totalConcursos}{" "}
                    edições: repetições do concurso anterior, proporção de pares e as
                    dezenas de melhor score. Padrão passado não garante resultado.
                  </p>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {data.analise.palpitePadroes.dezenas.map((n) => (
                      <span
                        key={n}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white tabular-nums"
                        style={{ backgroundColor: config.color }}
                      >
                        {String(n).padStart(2, "0")}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                    <span>
                      🔁 repete <strong>{data.analise.palpitePadroes.repetidasDoUltimo}</strong>{" "}
                      do último (média {data.analise.padroes.mediaRepetidas})
                    </span>
                    <span>
                      ⚖️ <strong>{data.analise.palpitePadroes.pares}</strong> pares (média{" "}
                      {data.analise.padroes.mediaPares})
                    </span>
                    <span>
                      ➕ soma <strong>{data.analise.palpitePadroes.soma}</strong> (média{" "}
                      {data.analise.padroes.mediaSoma})
                    </span>
                  </div>
                </div>
            </section>

            <PalpitesHistorico game={game} data={data} />

              </>
            )}

            {aba === "analise" && (
              <>
            {/* grade de frequência */}
            <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Frequência por dezena</h2>
                <span className="text-xs text-zinc-400">
                  {game === "lotofacil" && sort === "numero"
                    ? "formato real do volante · ponto cinza = miolo · clique para ver a evolução"
                    : "cor mais forte = saiu mais vezes · clique para ver a evolução"}
                </span>
              </div>
              <div
                className={
                  game === "lotofacil" && sort === "numero"
                    ? "mx-auto grid max-w-md grid-cols-5 gap-2"
                    : "grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10"
                }
              >
                {sortedStats.map((s) => {
                  const intensity = s.frequencia / maxFreq;
                  return (
                    <div
                      key={s.numero}
                      onClick={() =>
                        setDezenaSelecionada(
                          dezenaSelecionada === s.numero ? null : s.numero
                        )
                      }
                      className={`relative cursor-pointer overflow-hidden rounded-xl border p-2 text-center transition hover:scale-[1.04] ${
                        dezenaSelecionada === s.numero
                          ? "border-zinc-900 ring-2 ring-zinc-900/30 dark:border-zinc-100 dark:ring-zinc-100/30"
                          : "border-zinc-200 dark:border-zinc-800"
                      }`}
                      style={{
                        backgroundColor: `color-mix(in srgb, ${config.color} ${Math.round(
                          intensity * 40
                        )}%, transparent)`,
                      }}
                      title={`Dezena ${s.numero}: saiu ${s.frequencia}x em ${data.totalConcursos} (atraso ${s.atraso})`}
                    >
                      {game === "lotofacil" &&
                        sort === "numero" &&
                        MIOLO_LOTOFACIL.has(s.numero) && (
                          <span
                            aria-hidden
                            className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-zinc-400/60"
                          />
                        )}
                      <div className="text-lg font-bold tabular-nums">
                        {String(s.numero).padStart(2, "0")}
                      </div>
                      <div className="text-xs font-medium tabular-nums text-zinc-700 dark:text-zinc-200">
                        {s.percentual}%
                      </div>
                      <div className="text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
                        {s.frequencia}x
                      </div>
                      <div
                        className="absolute inset-x-0 bottom-0 h-1"
                        style={{
                          backgroundColor: config.color,
                          width: `${intensity * 100}%`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* evolução da dezena selecionada */}
              {dezenaSelecionada != null && (
                <div className="mt-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                  {(() => {
                    const stat = data.stats.find((s) => s.numero === dezenaSelecionada)!;
                    const cronologicos = [...data.draws].reverse(); // antigo -> recente
                    return (
                      <>
                        <div className="mb-3 flex flex-wrap items-center gap-3">
                          <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white tabular-nums"
                            style={{ backgroundColor: config.color }}
                          >
                            {String(dezenaSelecionada).padStart(2, "0")}
                          </span>
                          <span className="text-sm text-zinc-500">
                            saiu <strong>{stat.frequencia}x</strong> ({stat.percentual}%) ·
                            atraso <strong>{stat.atraso}</strong>
                          </span>
                          <button
                            onClick={() => setDezenaSelecionada(null)}
                            className="ml-auto text-xs text-zinc-400 underline"
                          >
                            fechar
                          </button>
                        </div>
                        <div className="flex flex-wrap items-end gap-1">
                          {cronologicos.map((draw) => {
                            const saiu = draw.dezenas.includes(dezenaSelecionada);
                            return (
                              <div key={draw.concurso} className="flex flex-col items-center gap-1">
                                <div
                                  title={`#${draw.concurso} (${draw.data}): ${saiu ? "saiu" : "não saiu"}`}
                                  className="h-8 w-5 rounded"
                                  style={{
                                    backgroundColor: saiu ? config.color : undefined,
                                  }}
                                >
                                  {!saiu && (
                                    <div className="h-full w-full rounded bg-zinc-200 dark:bg-zinc-800" />
                                  )}
                                </div>
                                <span className="text-[9px] tabular-nums text-zinc-400">
                                  {String(draw.concurso).slice(-2)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <p className="mt-2 text-[11px] text-zinc-400">
                          Linha do tempo do mais antigo (esquerda) ao mais recente (direita).
                        </p>
                        <TendenciaChart
                          numero={dezenaSelecionada}
                          draws={cronologicos}
                          color={config.color}
                        />
                      </>
                    );
                  })()}
                </div>
              )}
            </section>

            {/* ciclo das dezenas */}
            <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-1 text-lg font-semibold">🔄 Ciclo das dezenas</h2>
              <p className="mb-4 text-xs text-zinc-400">
                Um ciclo fecha quando todas as {config.max - config.min + 1} dezenas do
                volante saem ao menos uma vez. Apostadores acompanham as que faltam para
                fechar o ciclo atual — contado dentro do período analisado.
              </p>

              <div className="mb-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                  <p className="text-2xl font-bold tabular-nums">
                    {data.analise.ciclo.concursosNoCiclo}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    concursos no
                    <br />
                    ciclo atual
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                  <p className="text-2xl font-bold tabular-nums" style={{ color: config.color }}>
                    {data.analise.ciclo.faltam.length}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    dezenas faltando
                    <br />
                    para fechar
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                  <p className="text-2xl font-bold tabular-nums">
                    {data.analise.ciclo.mediaCiclo ?? "—"}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    média de concursos
                    <br />
                    por ciclo ({data.analise.ciclo.ciclosFechados} fechado
                    {data.analise.ciclo.ciclosFechados === 1 ? "" : "s"})
                  </p>
                </div>
              </div>

              {data.analise.ciclo.concursosNoCiclo === 0 ? (
                <p className="text-sm text-zinc-500">
                  ✅ O ciclo fechou exatamente no último concurso — um ciclo novo começa
                  no próximo sorteio, com todas as dezenas "faltando".
                </p>
              ) : data.analise.ciclo.faltam.length === 0 ? (
                <p className="text-sm text-zinc-500">✅ Ciclo fechado no período.</p>
              ) : (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">
                    Faltam sair no ciclo atual:
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {data.analise.ciclo.faltam.slice(0, 24).map((n) => (
                      <span
                        key={n}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white tabular-nums"
                        style={{ backgroundColor: config.color }}
                      >
                        {String(n).padStart(2, "0")}
                      </span>
                    ))}
                    {data.analise.ciclo.faltam.length > 24 && (
                      <span className="inline-flex h-8 items-center px-1 text-xs text-zinc-500">
                        +{data.analise.ciclo.faltam.length - 24}
                      </span>
                    )}
                  </div>
                  {data.analise.ciclo.ciclosFechados === 0 && (
                    <p className="mt-2 text-[11px] text-zinc-400">
                      Nenhum ciclo fechou dentro do período — aumente a quantidade de
                      concursos analisados para ver ciclos completos.
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* comparação de períodos */}
            <ComparacaoPeriodos
              game={game}
              count={count}
              quentesAtuais={data.quentes}
              color={config.color}
            />

            {/* probabilidades reais */}
            <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-1 text-lg font-semibold">🎲 Probabilidades reais</h2>
              <p className="mb-3 text-xs text-zinc-400">
                Matemática pura da aposta simples ({data.label}) — essas chances não mudam
                com histórico, palpite ou padrão. É contra isso que qualquer estratégia
                joga.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full max-w-md text-sm">
                  <thead className="text-left text-zinc-500">
                    <tr>
                      <th className="py-1.5 pr-4 font-medium">Faixa</th>
                      <th className="py-1.5 font-medium">Chance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.probabilidades.map((p) => (
                      <tr
                        key={p.descricao}
                        className="border-t border-zinc-100 dark:border-zinc-800"
                      >
                        <td className="py-1.5 pr-4">{p.descricao}</td>
                        <td className="py-1.5 tabular-nums">
                          1 em {p.umEm.toLocaleString("pt-BR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* quentes / frias */}
            <div className="mb-6 grid gap-4 md:grid-cols-2">
              <NumberPanel
                title={`🔥 Mais sorteadas (top ${config.drawn})`}
                numbers={data.quentes}
                pillClass="text-white"
                pillStyle={{ backgroundColor: config.color }}
              />
              <NumberPanel
                title={`🧊 Menos sorteadas (${config.drawn})`}
                numbers={data.frios}
                pillClass="bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              />
            </div>

              </>
            )}

            {aba === "resumo" && (
              <>
            {/* premiações do último concurso */}
            {data.premiacoes.length > 0 && (
              <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold">
                    🏆 Premiação do concurso #{data.ultimoConcurso}
                  </h2>
                  {data.localSorteio && (
                    <span className="text-xs text-zinc-400">
                      Sorteado em: {data.localSorteio}
                    </span>
                  )}
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-zinc-500">
                      <tr>
                        <th className="py-1.5 pr-4 font-medium">Faixa</th>
                        <th className="py-1.5 pr-4 font-medium">Ganhadores</th>
                        <th className="py-1.5 font-medium">Prêmio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.premiacoes.map((p) => (
                        <tr
                          key={p.descricao}
                          className="border-t border-zinc-100 dark:border-zinc-800"
                        >
                          <td className="py-1.5 pr-4">{p.descricao}</td>
                          <td className="py-1.5 pr-4 tabular-nums">
                            {p.ganhadores === 0 ? (
                              <span className="font-semibold text-amber-600 dark:text-amber-400">
                                Acumulou
                              </span>
                            ) : (
                              p.ganhadores.toLocaleString("pt-BR")
                            )}
                          </td>
                          <td className="py-1.5 tabular-nums">
                            {p.valorPremio > 0
                              ? p.valorPremio.toLocaleString("pt-BR", {
                                  style: "currency",
                                  currency: "BRL",
                                })
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {data.cidadesGanhadoras.length > 0 && (
                  <p className="mt-3 text-xs text-zinc-500">
                    🎉 Ganhadores da faixa principal:{" "}
                    {data.cidadesGanhadoras
                      .map((c) => `${c.municipio}/${c.uf} (${c.ganhadores})`)
                      .join(", ")}
                  </p>
                )}
              </section>
            )}

            {/* últimos resultados */}
            <section className="mb-6 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="border-b border-zinc-200 px-5 py-4 text-lg font-semibold dark:border-zinc-800">
                Últimos resultados
              </h2>

              {/* mobile: cards */}
              <div className="space-y-3 p-4 md:hidden">
                {data.draws.map((draw) => (
                  <div
                    key={draw.concurso}
                    className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
                  >
                    <div className="mb-2 flex flex-wrap items-baseline gap-x-2 text-sm">
                      <span className="font-semibold tabular-nums">#{draw.concurso}</span>
                      <span className="text-zinc-500 tabular-nums">{draw.data}</span>
                      {draw.extra && (
                        <span className="text-xs text-zinc-500">· {draw.extra}</span>
                      )}
                    </div>
                    <div className="mb-2 flex flex-wrap gap-1">
                      {draw.dezenas.map((n) => (
                        <span
                          key={n}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white tabular-nums"
                          style={{ backgroundColor: config.color }}
                        >
                          {String(n).padStart(2, "0")}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs tabular-nums text-zinc-500">
                      {draw.pares} pares · soma {draw.soma}
                      {draw.repetidasAnterior != null && <> · repete {draw.repetidasAnterior}</>}
                      {draw.consecutivos != null && draw.consecutivos > 0 && (
                        <> · {draw.consecutivos} seq</>
                      )}
                      {draw.moldura != null && <> · moldura {draw.moldura}</>}
                    </p>
                  </div>
                ))}
              </div>

              {/* desktop: tabela */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="text-left text-zinc-500">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Concurso</th>
                      <th className="px-3 py-2.5 font-medium">Data</th>
                      <th className="px-3 py-2.5 font-medium">Dezenas</th>
                      {data.draws.some((d) => d.extra) && (
                        <th className="px-3 py-2.5 font-medium">
                          {game === "timemania" ? "Time do Coração" : "Mês da Sorte"}
                        </th>
                      )}
                      <th className="px-3 py-2.5 font-medium">Padrões</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.draws.map((draw) => (
                      <tr
                        key={draw.concurso}
                        className="border-t border-zinc-100 dark:border-zinc-800"
                      >
                        <td className="px-5 py-2.5 font-medium tabular-nums">
                          #{draw.concurso}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-zinc-500">
                          {draw.data}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {draw.dezenas.map((n) => (
                              <span
                                key={n}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white tabular-nums"
                                style={{ backgroundColor: config.color }}
                              >
                                {String(n).padStart(2, "0")}
                              </span>
                            ))}
                          </div>
                        </td>
                        {data.draws.some((d) => d.extra) && (
                          <td className="whitespace-nowrap px-3 py-2.5 text-xs text-zinc-500">
                            {draw.extra ?? "—"}
                          </td>
                        )}
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums text-zinc-500">
                          {draw.pares} pares · soma {draw.soma}
                          {draw.repetidasAnterior != null && (
                            <> · repete {draw.repetidasAnterior}</>
                          )}
                          {draw.consecutivos != null && draw.consecutivos > 0 && (
                            <> · {draw.consecutivos} seq</>
                          )}
                          {draw.moldura != null && <> · moldura {draw.moldura}</>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

              </>
            )}

            {/* conferidor / simulador */}
            {aba === "conferir" && (
              <Conferidor
                key={game}
                game={game}
                draws={data.draws}
                initialPicks={picksCompartilhados}
                faixasPremiadas={data.probabilidades.map((p) => parseInt(p.descricao, 10))}
              />
            )}

            <p className="pb-8 text-center text-xs text-zinc-400">
              Sorteios são independentes: frequência passada não altera a chance real no
              próximo concurso. Estatística como curiosidade — jogue com responsabilidade.
            </p>
          </>
        )}
      </main>

      {/* navbar mobile fixa embaixo */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/95 backdrop-blur md:hidden dark:border-zinc-800 dark:bg-zinc-950/95"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-4">
          {ABAS.map(([key, label]) => {
            const [emoji, ...resto] = label.split(" ");
            const ativa = aba === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setAba(key);
                  window.scrollTo({ top: 0 });
                }}
                aria-current={ativa ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition ${
                  ativa ? "" : "text-zinc-400"
                }`}
                style={ativa ? { color: config.color } : undefined}
              >
                <span
                  className={`flex h-7 w-14 items-center justify-center rounded-full text-base transition ${
                    ativa ? "" : ""
                  }`}
                  style={
                    ativa
                      ? { backgroundColor: `color-mix(in srgb, ${config.color} 15%, transparent)` }
                      : undefined
                  }
                >
                  {emoji}
                </span>
                {resto.join(" ")}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

/** Linha de tendência: frequência móvel (janela de 5 concursos) da dezena */
function TendenciaChart({
  numero,
  draws,
  color,
}: {
  numero: number;
  draws: GameStats["draws"]; // do mais antigo para o mais recente
  color: string;
}) {
  const janela = Math.min(5, Math.max(2, Math.floor(draws.length / 2)));
  const presencas: number[] = draws.map((d) => (d.dezenas.includes(numero) ? 1 : 0));
  const pontos: { concurso: number; valor: number }[] = [];
  for (let i = janela - 1; i < presencas.length; i++) {
    const soma = presencas.slice(i - janela + 1, i + 1).reduce((a, b) => a + b, 0);
    pontos.push({ concurso: draws[i].concurso, valor: (soma / janela) * 100 });
  }
  if (pontos.length < 2) return null;

  const W = 600;
  const H = 120;
  const PAD = { top: 10, right: 12, bottom: 22, left: 40 };
  const x = (i: number) =>
    PAD.left + (i / (pontos.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / 100) * (H - PAD.top - PAD.bottom);
  const path = pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.valor)}`).join(" ");

  return (
    <div className="mt-4">
      <p className="mb-1 text-xs font-medium text-zinc-500">
        Tendência — frequência móvel (janela de {janela} concursos)
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full text-zinc-400"
        role="img"
        aria-label={`Tendência da dezena ${numero}`}
      >
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(v)}
              y2={y(v)}
              stroke="currentColor"
              strokeOpacity="0.15"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 6}
              y={y(v) + 3}
              textAnchor="end"
              fontSize="10"
              fill="currentColor"
            >
              {v}%
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        {pontos.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.valor)} r="8" fill="transparent">
            <title>{`#${p.concurso}: ${p.valor.toFixed(0)}% na janela`}</title>
          </circle>
        ))}
        <text x={PAD.left} y={H - 6} fontSize="10" fill="currentColor">
          #{pontos[0].concurso}
        </text>
        <text x={W - PAD.right} y={H - 6} textAnchor="end" fontSize="10" fill="currentColor">
          #{pontos[pontos.length - 1].concurso}
        </text>
      </svg>
    </div>
  );
}

/** Compara as dezenas quentes do período atual com outro período */
function ComparacaoPeriodos({
  game,
  count,
  quentesAtuais,
  color,
}: {
  game: GameKey;
  count: number;
  quentesAtuais: number[];
  color: string;
}) {
  const outroPeriodo = count <= 20 ? 50 : 10;
  const [quentesOutro, setQuentesOutro] = useState<number[] | null>(null);

  useEffect(() => {
    let ativo = true;
    setQuentesOutro(null);
    fetch(`/api/stats/${game}?count=${outroPeriodo}`)
      .then((r) => r.json())
      .then((d) => {
        if (ativo && d.quentes) setQuentesOutro(d.quentes);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [game, outroPeriodo]);

  if (!quentesOutro) return null;
  const comuns = quentesAtuais.filter((n) => quentesOutro.includes(n));

  const Chips = ({ nums, destaque }: { nums: number[]; destaque: number[] }) => (
    <div className="flex flex-wrap gap-1.5">
      {[...nums].sort((a, b) => a - b).map((n) => (
        <span
          key={n}
          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
            destaque.includes(n)
              ? "text-white"
              : "bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
          }`}
          style={destaque.includes(n) ? { backgroundColor: color } : undefined}
        >
          {String(n).padStart(2, "0")}
        </span>
      ))}
    </div>
  );

  return (
    <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-1 text-lg font-semibold">🆚 Comparação de períodos</h2>
      <p className="mb-4 text-xs text-zinc-400">
        As "quentes" mudam conforme o período — prova de que padrão de curto prazo é
        instável. Coloridas = aparecem nos dois períodos ({comuns.length} em comum).
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-500">
            Últimos {count} concursos
          </h3>
          <Chips nums={quentesAtuais} destaque={comuns} />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-500">
            Últimos {outroPeriodo} concursos
          </h3>
          <Chips nums={quentesOutro} destaque={comuns} />
        </div>
      </div>
    </section>
  );
}

interface PalpiteRegistro {
  /** Palpites gerados com dados ATÉ este concurso; o alvo da conferência é o seguinte */
  concurso: number;
  quando: string;
  palpites: { nome: string; dezenas: number[] }[];
}

/** Registra os palpites que o app gera e confere contra o sorteio seguinte — transparência total */
function PalpitesHistorico({ game, data }: { game: GameKey; data: GameStats }) {
  const config = GAMES[game];
  const storageKey = `loteria.palpites.${game}`;
  const [registros, setRegistros] = useState<PalpiteRegistro[]>([]);

  useEffect(() => {
    let lidos: PalpiteRegistro[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(raw)) {
        lidos = raw.filter(
          (r): r is PalpiteRegistro =>
            r != null && typeof r.concurso === "number" && Array.isArray(r.palpites)
        );
      }
    } catch {
      lidos = [];
    }
    // registra os palpites de hoje uma única vez por concurso
    if (!lidos.some((r) => r.concurso === data.ultimoConcurso)) {
      lidos = [
        ...lidos,
        {
          concurso: data.ultimoConcurso,
          quando: new Date().toISOString().slice(0, 10),
          palpites: [
            ...data.analise.sugestoes.map((s) => ({ nome: s.nome, dezenas: s.dezenas })),
            { nome: "Pelos padrões", dezenas: data.analise.palpitePadroes.dezenas },
          ],
        },
      ].slice(-30);
      try {
        localStorage.setItem(storageKey, JSON.stringify(lidos));
      } catch {
        // sem storage — histórico fica só na sessão
      }
    }
    setRegistros(lidos);
  }, [storageKey, data]);

  const universo = config.max - config.min + 1;
  const entradas = [...registros]
    .sort((a, b) => b.concurso - a.concurso)
    .map((r) => ({
      ...r,
      alvo: data.draws.find((d) => d.concurso === r.concurso + 1),
    }));
  const conferidas = entradas.filter((e) => e.alvo);

  let totalAcertos = 0;
  let totalEsperado = 0;
  let totalPalpites = 0;
  for (const e of conferidas) {
    for (const p of e.palpites) {
      totalAcertos += p.dezenas.filter((n) => e.alvo!.dezenas.includes(n)).length;
      totalEsperado += (p.dezenas.length * e.alvo!.dezenas.length) / universo;
      totalPalpites++;
    }
  }

  return (
    <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-1 text-lg font-semibold">📈 Palpites na prova</h2>
      <p className="mb-4 text-xs text-zinc-400">
        Transparência total: todo palpite que o app gera fica registrado neste navegador
        e é conferido automaticamente contra o sorteio seguinte. Compare com o esperado
        pelo puro acaso e tire suas conclusões.
      </p>

      {conferidas.length > 0 && totalPalpites > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-sm">
          <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
            <p className="text-2xl font-bold tabular-nums" style={{ color: config.color }}>
              {(totalAcertos / totalPalpites).toFixed(1)}
            </p>
            <p className="text-[11px] text-zinc-500">
              média de acertos
              <br />
              dos palpites do app
            </p>
          </div>
          <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
            <p className="text-2xl font-bold tabular-nums">
              {(totalEsperado / totalPalpites).toFixed(1)}
            </p>
            <p className="text-[11px] text-zinc-500">
              esperado pelo
              <br />
              puro acaso
            </p>
          </div>
        </div>
      )}

      {entradas.length === 0 ||
      (conferidas.length === 0 && entradas.length <= 1) ? (
        <p className="text-sm text-zinc-500">
          ⏳ Palpites de hoje registrados (gerados com dados até o concurso #
          {data.ultimoConcurso}). Volte depois do próximo sorteio para ver quantos pontos
          eles fizeram.
        </p>
      ) : (
        <div className="space-y-2">
          {entradas.slice(0, 6).map((e) => (
            <div
              key={e.concurso}
              className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
            >
              <p className="mb-1.5 text-xs text-zinc-500">
                Gerados com dados até <strong>#{e.concurso}</strong>
                {e.alvo ? (
                  <>
                    {" "}
                    → conferidos no <strong>#{e.alvo.concurso}</strong> ({e.alvo.data})
                  </>
                ) : e.concurso >= data.ultimoConcurso ? (
                  " → aguardando o próximo sorteio"
                ) : (
                  " → concurso seguinte fora do período analisado"
                )}
              </p>
              {e.alvo && (
                <div className="flex flex-wrap gap-1.5">
                  {e.palpites.map((p) => {
                    const acertos = p.dezenas.filter((n) =>
                      e.alvo!.dezenas.includes(n)
                    ).length;
                    const esperado = (p.dezenas.length * e.alvo!.dezenas.length) / universo;
                    const acima = acertos > esperado;
                    return (
                      <span
                        key={p.nome}
                        className={`rounded-full px-2.5 py-1 text-xs tabular-nums ${
                          acima
                            ? "font-semibold text-white"
                            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                        style={acima ? { backgroundColor: config.color } : undefined}
                        title={`esperado pelo acaso: ${esperado.toFixed(1)}`}
                      >
                        {p.nome}: {acertos}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

interface JogoSalvo {
  id: number;
  dezenas: number[];
}

function Conferidor({
  game,
  draws,
  initialPicks,
  faixasPremiadas,
}: {
  game: GameKey;
  draws: GameStats["draws"];
  initialPicks?: number[] | null;
  /** Quantidades de acertos que pagam prêmio neste jogo (ex. Lotofácil: 11..15) */
  faixasPremiadas: number[];
}) {
  const config = GAMES[game];
  const storageKey = `loteria.jogos.${game}`;
  const [picks, setPicks] = useState<number[]>(initialPicks ?? []);
  const [conferido, setConferido] = useState<number[] | null>(initialPicks ?? null);
  const [salvos, setSalvos] = useState<JogoSalvo[]>([]);
  const [linkCopiado, setLinkCopiado] = useState(false);

  useEffect(() => {
    try {
      const lidos = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      // descarta entradas corrompidas/formato antigo para não quebrar a renderização
      setSalvos(
        Array.isArray(lidos)
          ? lidos.filter(
              (j): j is JogoSalvo =>
                j != null &&
                typeof j.id === "number" &&
                Array.isArray(j.dezenas) &&
                j.dezenas.length > 0 &&
                j.dezenas.every((n: unknown) => typeof n === "number")
            )
          : []
      );
    } catch {
      setSalvos([]);
    }
  }, [storageKey]);

  async function compartilhar() {
    const url = `${window.location.origin}/?g=${game}&d=${picks
      .map((n) => String(n).padStart(2, "0"))
      .join("-")}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopiado(true);
      setTimeout(() => setLinkCopiado(false), 2000);
    } catch {
      // clipboard indisponível — ignora
    }
  }

  function toggle(n: number) {
    setConferido(null);
    setPicks((prev) =>
      prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n].sort((a, b) => a - b)
    );
  }

  function salvar() {
    if (picks.length === 0) return;
    const novos = [...salvos, { id: Date.now(), dezenas: picks }];
    setSalvos(novos);
    try {
      localStorage.setItem(storageKey, JSON.stringify(novos));
    } catch {
      // navegação privada / webview sem storage — jogo fica só na sessão
    }
  }

  function excluir(id: number) {
    const novos = salvos.filter((j) => j.id !== id);
    setSalvos(novos);
    try {
      localStorage.setItem(storageKey, JSON.stringify(novos));
    } catch {
      // sem storage disponível — ignora
    }
  }

  function acertos(dezenas: number[], draw: { dezenas: number[] }) {
    return dezenas.filter((n) => draw.dezenas.includes(n)).length;
  }

  function resumo(dezenas: number[]) {
    const porConcurso = draws.map((d) => acertos(dezenas, d));
    const melhor = Math.max(...porConcurso);
    const dist = new Map<number, number>();
    porConcurso.forEach((a) => dist.set(a, (dist.get(a) ?? 0) + 1));
    return { porConcurso, melhor, dist };
  }

  const numeros: number[] = [];
  for (let n = config.min; n <= config.max; n++) numeros.push(n);

  return (
    <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-1 text-lg font-semibold">✅ Conferidor & simulador</h2>
      <p className="mb-4 text-xs text-zinc-400">
        Marque suas dezenas e veja quantos pontos esse jogo teria feito em cada um dos
        últimos {draws.length} concursos. Salve jogos para conferir sempre que entrar
        (ficam só neste navegador).
      </p>

      <div className="mb-3 grid grid-cols-10 gap-1.5 sm:grid-cols-10 md:grid-cols-15 lg:grid-cols-20">
        {numeros.map((n) => {
          const marcado = picks.includes(n);
          return (
            <button
              key={n}
              onClick={() => toggle(n)}
              className={`flex h-9 items-center justify-center rounded-lg border text-sm font-bold tabular-nums transition ${
                marcado
                  ? "border-transparent text-white"
                  : "border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
              }`}
              style={marcado ? { backgroundColor: config.color } : undefined}
            >
              {String(n).padStart(2, "0")}
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-2 text-sm text-zinc-500">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
              picks.length >= config.drawn
                ? "text-white"
                : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
            }`}
            style={picks.length >= config.drawn ? { backgroundColor: config.color } : undefined}
          >
            {picks.length}/{config.drawn}
          </span>
          {picks.length === 0
            ? "toque nos números para montar seu jogo"
            : picks.length < config.drawn
              ? `faltam ${config.drawn - picks.length} para a aposta oficial`
              : "jogo completo — pode conferir"}
        </span>
        <div className="ml-auto flex gap-2">
          <button
            onClick={() => {
              setPicks([]);
              setConferido(null);
            }}
            disabled={picks.length === 0}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Limpar
          </button>
          <button
            onClick={salvar}
            disabled={picks.length === 0}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            💾 Salvar jogo
          </button>
          <button
            onClick={compartilhar}
            disabled={picks.length === 0}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {linkCopiado ? "Link copiado ✓" : "🔗 Compartilhar"}
          </button>
          <button
            onClick={() => setConferido(picks)}
            disabled={picks.length === 0}
            className="rounded-lg px-4 py-1.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
            style={{ backgroundColor: config.color }}
          >
            Conferir
          </button>
        </div>
      </div>

      {conferido && conferido.length > 0 && (
        <div
          className="mb-4 overflow-hidden rounded-2xl border-2 bg-white dark:bg-zinc-900"
          style={{ borderColor: config.color }}
        >
          {(() => {
            const r = resumo(conferido);
            const premiadas = new Set(faixasPremiadas);
            const concursosPremiados = r.porConcurso.filter((a) => premiadas.has(a)).length;
            const faixasPositivas = faixasPremiadas.filter((f) => f > 0);
            const menorFaixa = Math.min(...faixasPositivas);
            const pagaZero = premiadas.has(0);
            const media = r.porConcurso.reduce((a, b) => a + b, 0) / r.porConcurso.length;
            const maxVezes = Math.max(...r.dist.values());

            return (
              <>
                {/* cabeçalho */}
                <div className="px-4 py-3 text-white" style={{ backgroundColor: config.color }}>
                  <h3 className="font-semibold">Resultado do seu jogo</h3>
                  <p className="text-xs opacity-90">
                    {conferido.length} dezenas conferidas contra os últimos {draws.length}{" "}
                    concursos da {config.label}
                  </p>
                </div>

                <div className="p-4">
                  {/* números principais */}
                  <div className="mb-4 grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                      <p className="text-2xl font-bold tabular-nums">{r.melhor}</p>
                      <p className="text-[11px] text-zinc-500">
                        melhor resultado
                        <br />
                        (acertos em 1 concurso)
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                      <p
                        className="text-2xl font-bold tabular-nums"
                        style={concursosPremiados > 0 ? { color: config.color } : undefined}
                      >
                        {concursosPremiados}
                        <span className="text-sm font-normal text-zinc-400">
                          /{draws.length}
                        </span>
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        concursos em que
                        <br />
                        seria premiado 💰
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                      <p className="text-2xl font-bold tabular-nums">{media.toFixed(1)}</p>
                      <p className="text-[11px] text-zinc-500">
                        média de acertos
                        <br />
                        por concurso
                      </p>
                    </div>
                  </div>

                  <p className="mb-4 text-xs text-zinc-500">
                    ℹ️ Na {config.label}, ganha prêmio quem faz{" "}
                    <strong>{menorFaixa} ou mais acertos</strong>
                    {pagaZero && (
                      <>
                        {" "}
                        (e <strong>0 acertos</strong> também paga)
                      </>
                    )}
                    .
                    {conferido.length < config.drawn && (
                      <>
                        {" "}
                        Seu jogo tem menos dezenas que a aposta oficial ({config.drawn}),
                        então serve como referência.
                      </>
                    )}
                  </p>

                  {/* distribuição com barras */}
                  <div className="mb-4">
                    <h4 className="mb-2 text-sm font-semibold">
                      Quantas vezes você fez cada pontuação
                    </h4>
                    <div className="space-y-1.5">
                      {[...r.dist.entries()]
                        .sort((a, b) => b[0] - a[0])
                        .map(([hits, vezes]) => {
                          const premiado = premiadas.has(hits);
                          return (
                            <div key={hits} className="flex items-center gap-2 text-xs">
                              <span className="w-20 shrink-0 tabular-nums text-zinc-600 dark:text-zinc-300">
                                {hits} acerto{hits === 1 ? "" : "s"}
                              </span>
                              <div className="h-4 flex-1 overflow-hidden rounded bg-zinc-100 dark:bg-zinc-800">
                                <div
                                  className="h-full rounded"
                                  style={{
                                    width: `${(vezes / maxVezes) * 100}%`,
                                    backgroundColor: premiado ? config.color : "#a1a1aa",
                                  }}
                                />
                              </div>
                              <span className="w-24 shrink-0 tabular-nums text-zinc-500">
                                {vezes}x {premiado && "💰"}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-zinc-400">
                      Barras coloridas = pontuação que paga prêmio.
                    </p>
                  </div>

                  {/* concurso a concurso */}
                  <div className="mb-1">
                    <h4 className="mb-2 text-sm font-semibold">Concurso a concurso</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {draws.map((d, i) => {
                        const premiado = premiadas.has(r.porConcurso[i]);
                        return (
                          <span
                            key={d.concurso}
                            title={`#${d.concurso} (${d.data}): ${r.porConcurso[i]} acertos${premiado ? " — premiado!" : ""}`}
                            className={`rounded-md px-2 py-1 text-xs tabular-nums ${
                              premiado
                                ? "font-semibold text-white"
                                : "border border-zinc-200 text-zinc-500 dark:border-zinc-800"
                            }`}
                            style={premiado ? { backgroundColor: config.color } : undefined}
                          >
                            #{d.concurso}: {r.porConcurso[i]}
                            {premiado && " 💰"}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <MonteCarlo
                    dezenas={conferido}
                    draws={draws}
                    min={config.min}
                    max={config.max}
                  />
                </div>
              </>
            );
          })()}
        </div>
      )}

      {salvos.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-zinc-600 dark:text-zinc-300">
            Jogos salvos ({salvos.length})
          </h3>
          <div className="space-y-2">
            {salvos.map((jogo) => {
              const r = resumo(jogo.dezenas);
              const premiadoVezes = r.porConcurso.filter((a) =>
                faixasPremiadas.includes(a)
              ).length;
              return (
                <div
                  key={jogo.id}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
                >
                  <div className="flex flex-wrap gap-1">
                    {jogo.dezenas.map((n) => (
                      <span
                        key={n}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white tabular-nums"
                        style={{ backgroundColor: config.color }}
                      >
                        {String(n).padStart(2, "0")}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs text-zinc-500">
                    melhor: <strong>{r.melhor}</strong> acertos
                    {premiadoVezes > 0 && (
                      <>
                        {" "}
                        · <strong style={{ color: config.color }}>💰 {premiadoVezes}x premiado</strong>
                      </>
                    )}
                  </span>
                  <div className="ml-auto flex gap-2">
                    <button
                      onClick={() => {
                        setPicks(jogo.dezenas);
                        setConferido(jogo.dezenas);
                      }}
                      className="text-xs text-zinc-500 underline"
                    >
                      conferir
                    </button>
                    <button
                      onClick={() => excluir(jogo.id)}
                      className="text-xs text-red-500 underline"
                    >
                      excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

/** Compara o jogo do usuário com jogos aleatórios do mesmo tamanho, nos mesmos concursos */
function MonteCarlo({
  dezenas,
  draws,
  min,
  max,
}: {
  dezenas: number[];
  draws: GameStats["draws"];
  min: number;
  max: number;
}) {
  const [resultado, setResultado] = useState<{
    minhaMedia: number;
    mediaAleatoria: number;
    percentil: number;
  } | null>(null);

  // cálculo pesado adiado para depois do paint — dispositivos fracos travavam a aba
  useEffect(() => {
    setResultado(null);
    const id = setTimeout(() => {
      const SIMULACOES = 1000;
      // presença por concurso indexada pela dezena: consulta O(1) em vez de includes()
      const presencas = draws.map((d) => {
        const arr = new Uint8Array(max + 1);
        for (const n of d.dezenas) arr[n] = 1;
        return arr;
      });

      const mediaDe = (jogo: number[]) => {
        let total = 0;
        for (const presenca of presencas) {
          for (const n of jogo) total += presenca[n];
        }
        return total / draws.length;
      };

      const universo: number[] = [];
      for (let n = min; n <= max; n++) universo.push(n);

      const minhaMedia = mediaDe(dezenas);
      let abaixo = 0;
      let somaMedias = 0;
      const pool = [...universo];
      for (let s = 0; s < SIMULACOES; s++) {
        // Fisher-Yates parcial in-place: sorteia `dezenas.length` números sem repetição
        for (let i = 0; i < dezenas.length; i++) {
          const j = i + Math.floor(Math.random() * (pool.length - i));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const media = mediaDe(pool.slice(0, dezenas.length));
        somaMedias += media;
        if (media < minhaMedia) abaixo++;
      }
      setResultado({
        minhaMedia,
        mediaAleatoria: somaMedias / SIMULACOES,
        percentil: Math.round((abaixo / SIMULACOES) * 100),
      });
    }, 50);
    return () => clearTimeout(id);
  }, [dezenas, draws, min, max]);

  if (!resultado) {
    return (
      <div className="mt-3 rounded-lg bg-zinc-50 px-3 py-2.5 text-xs text-zinc-500 dark:bg-zinc-800/60">
        🎲 Calculando contra o acaso…
      </div>
    );
  }

  const leitura =
    resultado.percentil >= 95
      ? "muito acima do esperado — sorte pura, aproveite a história"
      : resultado.percentil <= 5
        ? "muito abaixo do esperado — azar puro, também acontece"
        : "dentro do esperado por sorte";

  return (
    <div className="mt-4 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
      <h4 className="mb-1 text-sm font-semibold">🎲 E se fosse na sorte?</h4>
      <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
        Comparamos seu jogo com <strong>1.000 jogos aleatórios</strong> do mesmo tamanho,
        nos mesmos concursos. Seu jogo fez média de{" "}
        <strong className="tabular-nums">{resultado.minhaMedia.toFixed(1)}</strong> acertos;
        os aleatórios fizeram{" "}
        <strong className="tabular-nums">{resultado.mediaAleatoria.toFixed(1)}</strong>. Isso
        coloca seu jogo à frente de{" "}
        <strong className="tabular-nums">{resultado.percentil}%</strong> dos jogos
        aleatórios — {leitura}.
      </p>
    </div>
  );
}

function CopyButton({ dezenas }: { dezenas: number[] }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = dezenas.map((n) => String(n).padStart(2, "0")).join(" ");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponível — ignora
    }
  }

  return (
    <button
      onClick={copy}
      className="shrink-0 rounded-md border border-zinc-300 px-2 py-0.5 text-xs text-zinc-500 transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      {copied ? "Copiado ✓" : "Copiar"}
    </button>
  );
}

function PatternChip({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/60">
      <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-400">
        {label}
      </p>
      <p className="text-lg font-bold tabular-nums">{value}</p>
      <p className="text-[11px] text-zinc-500">{hint}</p>
    </div>
  );
}

function SuggestionCard({
  sugestao,
  color,
}: {
  sugestao: { nome: string; descricao: string; dezenas: number[] };
  color: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = sugestao.dezenas.map((n) => String(n).padStart(2, "0")).join(" ");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponível (http sem https, permissão) — ignora
    }
  }

  return (
    <div className="flex flex-col rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h3 className="font-semibold">{sugestao.nome}</h3>
        <button
          onClick={copy}
          className="shrink-0 rounded-md border border-zinc-300 px-2 py-0.5 text-xs text-zinc-500 transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {copied ? "Copiado ✓" : "Copiar"}
        </button>
      </div>
      <p className="mb-3 text-xs text-zinc-400">{sugestao.descricao}</p>
      <div className="flex flex-wrap gap-1.5">
        {sugestao.dezenas.map((n) => (
          <span
            key={n}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white tabular-nums"
            style={{ backgroundColor: color }}
          >
            {String(n).padStart(2, "0")}
          </span>
        ))}
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: accent }}>
        {value}
      </p>
      <p className="text-xs text-zinc-500">{hint}</p>
    </div>
  );
}

function NumberPanel({
  title,
  numbers,
  pillClass,
  pillStyle,
}: {
  title: string;
  numbers: number[];
  pillClass?: string;
  pillStyle?: React.CSSProperties;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {numbers.map((n) => (
          <span
            key={n}
            className={`rounded-full px-2.5 py-1 text-sm font-bold tabular-nums ${pillClass ?? ""}`}
            style={pillStyle}
          >
            {String(n).padStart(2, "0")}
          </span>
        ))}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70"
          />
        ))}
      </div>
      <div className="mb-6 h-72 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-28 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="h-28 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      </div>
    </div>
  );
}
