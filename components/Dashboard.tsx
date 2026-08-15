"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { GAMES, GameKey, GameStats } from "@/lib/lottery";

const COUNT_OPTIONS = [10, 15, 20, 30, 50];
type SortMode = "numero" | "frequencia";

export default function Dashboard() {
  const router = useRouter();
  const [game, setGame] = useState<GameKey>("lotofacil");
  const [count, setCount] = useState(10);
  const [sort, setSort] = useState<SortMode>("numero");
  const [data, setData] = useState<GameStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
            <button
              onClick={handleLogout}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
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
                {data.proximo.acumulado && (
                  <span className="ml-auto rounded-full bg-white/20 px-3 py-1 text-sm font-bold">
                    💰 ACUMULOU
                  </span>
                )}
              </div>
            )}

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

            {/* análise e possíveis números */}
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
            </section>

            {/* grade de frequência */}
            <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Frequência por dezena</h2>
                <span className="text-xs text-zinc-400">
                  cor mais forte = saiu mais vezes
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
                {sortedStats.map((s) => {
                  const intensity = s.frequencia / maxFreq;
                  return (
                    <div
                      key={s.numero}
                      className="relative overflow-hidden rounded-xl border border-zinc-200 p-2 text-center transition hover:scale-[1.04] dark:border-zinc-800"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${config.color} ${Math.round(
                          intensity * 40
                        )}%, transparent)`,
                      }}
                      title={`Dezena ${s.numero}: saiu ${s.frequencia}x em ${data.totalConcursos} (atraso ${s.atraso})`}
                    >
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

            {/* últimos resultados */}
            <section className="mb-6 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="border-b border-zinc-200 px-5 py-4 text-lg font-semibold dark:border-zinc-800">
                Últimos resultados
              </h2>

              {/* análise de padrões dos sorteios */}
              <div className="border-b border-zinc-200 p-5 dark:border-zinc-800">
                <div className="rounded-xl border-2 p-4" style={{ borderColor: config.color }}>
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
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-zinc-500">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Concurso</th>
                      <th className="px-3 py-2.5 font-medium">Data</th>
                      <th className="px-3 py-2.5 font-medium">Dezenas</th>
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
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums text-zinc-500">
                          {draw.pares} pares · soma {draw.soma}
                          {draw.repetidasAnterior != null && (
                            <> · repete {draw.repetidasAnterior}</>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <p className="pb-8 text-center text-xs text-zinc-400">
              Sorteios são independentes: frequência passada não altera a chance real no
              próximo concurso. Estatística como curiosidade — jogue com responsabilidade.
            </p>
          </>
        )}
      </main>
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
