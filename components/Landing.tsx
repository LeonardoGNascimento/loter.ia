import Link from "next/link";
import { GAMES } from "@/lib/lottery";

// mini-grade ilustrativa do hero (dados estáticos, só visual)
const MOCK_CELLS = [
  { n: 1, p: 70 }, { n: 2, p: 60 }, { n: 3, p: 70 }, { n: 4, p: 80 }, { n: 5, p: 70 },
  { n: 6, p: 60 }, { n: 7, p: 30 }, { n: 8, p: 60 }, { n: 9, p: 80 }, { n: 10, p: 40 },
  { n: 11, p: 70 }, { n: 12, p: 60 }, { n: 13, p: 70 }, { n: 14, p: 70 }, { n: 15, p: 40 },
];

const MOCK_SUGESTAO = [4, 9, 13, 14, 20, 24, 25];

export default function Landing() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="relative">
        {/* nav */}
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-xl shadow-lg shadow-violet-600/30">
              🍀
            </div>
            <span className="text-lg font-bold">
              loter
              <span className="text-violet-400">
                .ia
              </span>
            </span>
          </div>
          <Link
            href="/login"
            className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900"
          >
            Entrar
          </Link>
        </nav>

        {/* hero */}
        <header className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-12 lg:grid-cols-2 lg:pt-20">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 text-xs font-medium text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Dados oficiais da Caixa, sempre atualizados
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Estatística de verdade para{" "}
              <span className="text-violet-400">
                suas apostas
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-zinc-400">
              O loter.ia analisa as últimas edições da Lotofácil, Mega-Sena e mais 5
              jogos: frequência de cada dezena, padrões dos concursos e combinações
              prontas para copiar.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110"
              >
                Entrar com senha
              </Link>
              <a
                href="#como-funciona"
                className="rounded-xl px-5 py-3 text-sm font-medium text-zinc-300 transition hover:text-white"
              >
                Como funciona ↓
              </a>
            </div>
            <p className="mt-6 text-xs text-zinc-500">
              Acesso privado — peça a senha para quem administra.
            </p>
          </div>

          {/* mockup */}
          <div className="relative">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-2xl shadow-black/50 backdrop-blur">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#930989] px-3 py-1 text-xs font-semibold text-white">
                    Lotofácil
                  </span>
                  <span className="text-xs text-zinc-500">últimas 10 edições</span>
                </div>
                <span className="text-xs text-zinc-500">#3762</span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {MOCK_CELLS.map((c) => (
                  <div
                    key={c.n}
                    className="rounded-lg border border-zinc-800 p-1.5 text-center"
                    style={{
                      backgroundColor: `rgba(147, 9, 137, ${(c.p / 100) * 0.5})`,
                    }}
                  >
                    <div className="text-sm font-bold tabular-nums">
                      {String(c.n).padStart(2, "0")}
                    </div>
                    <div className="text-[10px] tabular-nums text-zinc-400">{c.p}%</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-300">
                    🎯 Sugestão equilibrada
                  </span>
                  <span className="rounded-md border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-400">
                    Copiar
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {MOCK_SUGESTAO.map((n) => (
                    <span
                      key={n}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#930989] text-xs font-bold text-white tabular-nums"
                    >
                      {String(n).padStart(2, "0")}
                    </span>
                  ))}
                  <span className="inline-flex h-7 items-center px-1 text-xs text-zinc-500">
                    +8
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* jogos */}
        <section className="border-y border-zinc-900 bg-zinc-950/60 py-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4">
            {Object.values(GAMES).map((g) => (
              <span key={g.key} className="flex items-center gap-2 text-sm text-zinc-400">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: g.color }}
                />
                {g.label}
              </span>
            ))}
          </div>
        </section>

        {/* recursos */}
        <section className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">
            Tudo que os números contam
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-zinc-400">
            Escolha o jogo e o período — o loter.ia faz a leitura das edições na hora.
          </p>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <FeatureCard
              emoji="📊"
              title="Frequência por dezena"
              text="Grade completa do volante com percentual de presença, contagem e atraso de cada dezena. Mapa de calor na cor do jogo."
            />
            <FeatureCard
              emoji="🧮"
              title="Padrões das edições"
              text="Média de pares por concurso, soma das dezenas e quantas repetem do sorteio anterior — os padrões que todo apostador acompanha."
            />
            <FeatureCard
              emoji="🎯"
              title="Possíveis números"
              text="Três combinações prontas: mais sorteadas, mais atrasadas e equilibrada (frequência + atraso). Um clique para copiar."
            />
          </div>
        </section>

        {/* como funciona */}
        <section id="como-funciona" className="border-t border-zinc-900 bg-zinc-950/60">
          <div className="mx-auto max-w-6xl px-4 py-20">
            <h2 className="text-center text-3xl font-bold tracking-tight">
              Como funciona
            </h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <Step
                n="1"
                title="Escolha o jogo"
                text="Lotofácil, Mega-Sena, Quina, Lotomania, Dupla Sena, Dia de Sorte ou Timemania."
              />
              <Step
                n="2"
                title="Defina o período"
                text="De 10 a 50 concursos — os resultados vêm direto da API oficial da Caixa."
              />
              <Step
                n="3"
                title="Veja a análise"
                text="Frequências, padrões e três sugestões de jogo prontas para copiar."
              />
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="mx-auto max-w-6xl px-4 py-20 text-center">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900 px-6 py-14">
            <h2 className="text-3xl font-bold tracking-tight">
              Pronto para olhar os números de outro jeito?
            </h2>
            <p className="mx-auto mt-3 max-w-md text-zinc-400">
              Acesso privado por senha única. Entre e explore as estatísticas.
            </p>
            <Link
              href="/login"
              className="mt-8 inline-block rounded-xl bg-violet-600 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110"
            >
              Entrar com senha
            </Link>
          </div>
        </section>

        {/* rodapé */}
        <footer className="border-t border-zinc-900">
          <div className="mx-auto max-w-6xl px-4 py-10 text-center">
            <p className="mx-auto max-w-2xl rounded-xl border border-amber-900/40 bg-amber-950/30 px-4 py-3 text-xs text-amber-200/90">
              ⚠️ Sorteios são aleatórios e independentes. O loter.ia mostra estatística
              histórica, não previsão — nenhuma combinação tem chance maior que outra.
              Jogue com responsabilidade. Proibido para menores de 18 anos.
            </p>
            <p className="mt-6 text-xs text-zinc-600">
              loter.ia — dados públicos da Caixa Econômica Federal. Sem vínculo com a
              Caixa.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}

function FeatureCard({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 transition hover:border-zinc-700">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600/20 text-2xl">
        {emoji}
      </div>
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      <p className="text-sm leading-relaxed text-zinc-400">{text}</p>
    </div>
  );
}

function Step({ n, title, text }: { n: string; title: string; text: string }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-lg font-bold text-white shadow-lg shadow-violet-600/30">
        {n}
      </div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <p className="mx-auto max-w-xs text-sm text-zinc-400">{text}</p>
    </div>
  );
}
