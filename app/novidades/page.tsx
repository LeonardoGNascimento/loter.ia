import Link from "next/link";

export const metadata = {
  title: "Novidades — loter.ia",
  description: "O que foi lançado no loter.ia",
};

interface Release {
  data: string;
  titulo: string;
  emoji: string;
  itens: string[];
}

const RELEASES: Release[] = [
  {
    data: "15/08/2026",
    titulo: "Análises avançadas e app instalável",
    emoji: "🔬",
    itens: [
      "Duplas e trios que mais saem juntos no período",
      "Probabilidades reais: a chance matemática de cada faixa da aposta simples",
      "Contra o acaso: seu jogo comparado com 2.000 jogos aleatórios nos mesmos concursos",
      "Comparação de períodos: as dezenas quentes de agora vs um período maior",
      "Compartilhar jogo por link: mande seu jogo para um amigo conferir",
      "Contagem regressiva para o próximo sorteio",
      "Volante 5×5 real na Lotofácil, com marcação do miolo",
      "Gráfico de tendência da dezena selecionada",
      "Período de análise ampliado para até 100 concursos",
      "Instale o loter.ia como app no celular (PWA)",
      "Correção: conferir jogos não trava mais em celulares mais simples",
      "Novo layout com abas: Resumo, Análise, Palpites e Conferir — tudo no seu lugar",
      "Conferidor repaginado: veja em quantos concursos seria premiado, gráfico de pontuações e comparação com a sorte explicadinha",
      "Barra de navegação fixa embaixo no celular, como nos apps",
      "Ciclo das dezenas: veja quais dezenas faltam sair para fechar o ciclo atual",
      "Palpites na prova: o app registra os palpites que gera e confere sozinho contra o sorteio seguinte — compare com o acaso",
    ],
  },
  {
    data: "15/08/2026",
    titulo: "Conferidor, premiações e muito mais",
    emoji: "🚀",
    itens: [
      "Conferidor & simulador: marque suas dezenas e veja quantos pontos faria em cada um dos últimos concursos",
      "Jogos salvos: guarde seus jogos no navegador e confira sempre que entrar",
      "Premiação do último concurso: ganhadores por faixa, valores e cidades ganhadoras",
      "Próximo sorteio: data, prêmio estimado e selo de ACUMULOU",
      "Linha do tempo por dezena: clique em qualquer número da grade e veja em quais concursos ele saiu",
      "Novos padrões: dezenas consecutivas e moldura do volante (Lotofácil)",
      "Time do Coração (Timemania) e Mês da Sorte (Dia de Sorte) nos resultados",
      "Histórico de resultados adaptado para celular",
      "Página de novidades — esta aqui 😉",
    ],
  },
  {
    data: "15/08/2026",
    titulo: "Palpite pelos padrões",
    emoji: "🧬",
    itens: [
      "Análise de padrões dos sorteios: média de pares, soma das dezenas e repetições do concurso anterior",
      "Palpite gerado imitando os padrões históricos do período",
      "Assinatura de padrões em cada concurso da tabela de resultados",
      "Botão de mostrar/ocultar senha na tela de acesso",
      "Fonte de dados reserva: se a API da Caixa ficar fora do ar, o app continua funcionando",
    ],
  },
  {
    data: "14/08/2026",
    titulo: "Nasce o loter.ia",
    emoji: "🍀",
    itens: [
      "Análise de frequência das dezenas de 7 jogos: Lotofácil, Mega-Sena, Quina, Lotomania, Dupla Sena, Dia de Sorte e Timemania",
      "Período configurável: últimos 10 a 50 concursos",
      "Grade de frequência com percentual, contagem e mapa de calor na cor de cada jogo",
      "Dezenas mais e menos sorteadas do período",
      "Três sugestões de jogo prontas para copiar: mais sorteadas, mais atrasadas e equilibrada",
      "Acesso privado por senha única",
      "Dados oficiais da Caixa, sempre atualizados",
    ],
  },
];

export default function NovidadesPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-xl">
            🍀
          </div>
          <span className="text-lg font-bold">
            loter<span className="text-violet-400">.ia</span>
          </span>
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900"
        >
          ← Voltar
        </Link>
      </nav>

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Novidades</h1>
        <p className="mt-2 text-zinc-400">
          Tudo que foi lançado no loter.ia, do mais recente para o mais antigo.
        </p>

        <div className="mt-10 space-y-10">
          {RELEASES.map((release, index) => (
            <article
              key={index}
              className="relative border-l-2 border-zinc-800 pl-6"
            >
              <span className="absolute -left-[13px] top-0 flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-sm ring-2 ring-zinc-800">
                {release.emoji}
              </span>
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                {release.data}
              </p>
              <h2 className="mt-1 text-xl font-bold">{release.titulo}</h2>
              <ul className="mt-3 space-y-2">
                {release.itens.map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm text-zinc-300">
                    <span className="mt-0.5 shrink-0 text-violet-400">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <p className="mt-14 text-center text-xs text-zinc-500">
          Sorteios são aleatórios e independentes — o loter.ia mostra estatística
          histórica, não previsão. Jogue com responsabilidade.
        </p>
      </main>
    </div>
  );
}
