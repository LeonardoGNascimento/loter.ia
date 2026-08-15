export type GameKey =
  | "lotofacil"
  | "megasena"
  | "quina"
  | "lotomania"
  | "duplasena"
  | "diadesorte"
  | "timemania";

export interface GameConfig {
  key: GameKey;
  label: string;
  /** Menor dezena do volante */
  min: number;
  /** Maior dezena do volante */
  max: number;
  /** Quantidade de dezenas sorteadas por concurso */
  drawn: number;
  /** Cor tema (tailwind-friendly hex) */
  color: string;
}

export const GAMES: Record<GameKey, GameConfig> = {
  lotofacil: { key: "lotofacil", label: "Lotofácil", min: 1, max: 25, drawn: 15, color: "#930989" },
  megasena: { key: "megasena", label: "Mega-Sena", min: 1, max: 60, drawn: 6, color: "#209869" },
  quina: { key: "quina", label: "Quina", min: 1, max: 80, drawn: 5, color: "#260085" },
  lotomania: { key: "lotomania", label: "Lotomania", min: 0, max: 99, drawn: 20, color: "#f78100" },
  duplasena: { key: "duplasena", label: "Dupla Sena", min: 1, max: 50, drawn: 6, color: "#a61324" },
  diadesorte: { key: "diadesorte", label: "Dia de Sorte", min: 1, max: 31, drawn: 7, color: "#cb852b" },
  timemania: { key: "timemania", label: "Timemania", min: 1, max: 80, drawn: 10, color: "#007a33" },
};

export interface Draw {
  concurso: number;
  data: string;
  dezenas: number[];
}

export interface NumberStat {
  numero: number;
  /** Quantas vezes saiu nas últimas N edições */
  frequencia: number;
  /** % de concursos em que o número apareceu */
  percentual: number;
  /** Concursos desde a última aparição (0 = saiu no último) */
  atraso: number;
}

export interface Sugestao {
  nome: string;
  descricao: string;
  dezenas: number[];
}

export interface Padroes {
  /** Média de dezenas pares por concurso */
  mediaPares: number;
  /** Média da soma das dezenas por concurso */
  mediaSoma: number;
  /** Soma do concurso mais recente */
  somaUltimo: number;
  /** Média de dezenas repetidas em relação ao concurso anterior */
  mediaRepetidas: number;
}

export interface Analise {
  padroes: Padroes;
  sugestoes: Sugestao[];
}

export interface GameStats {
  game: GameKey;
  label: string;
  totalConcursos: number;
  ultimoConcurso: number;
  draws: Draw[];
  stats: NumberStat[];
  quentes: number[];
  frios: number[];
  analise: Analise;
}

const CAIXA_API = "https://servicebus2.caixa.gov.br/portaldeloterias/api";
// espelho comunitário — a Caixa devolve 403 para IPs de datacenter/fora do Brasil
const FALLBACK_API = "https://loteriascaixa-api.herokuapp.com/api";

interface CaixaResponse {
  numero: number;
  dataApuracao: string;
  listaDezenas: string[];
}

interface FallbackResponse {
  concurso: number;
  data: string;
  dezenas: string[];
}

async function fetchFromCaixa(game: GameKey, concurso?: number): Promise<Draw> {
  const url = concurso ? `${CAIXA_API}/${game}/${concurso}` : `${CAIXA_API}/${game}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      // WAF da Caixa recusa clients sem User-Agent de navegador
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
    },
    // cache de 10 min — resultados não mudam a cada request
    next: { revalidate: 600 },
  });
  if (!res.ok) {
    throw new Error(`Caixa API ${res.status} para ${game} concurso ${concurso ?? "latest"}`);
  }
  const json = (await res.json()) as CaixaResponse;
  return {
    concurso: json.numero,
    data: json.dataApuracao,
    dezenas: json.listaDezenas.map(Number),
  };
}

async function fetchFromFallback(game: GameKey, concurso?: number): Promise<Draw> {
  const url = `${FALLBACK_API}/${game}/${concurso ?? "latest"}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 600 },
  });
  if (!res.ok) {
    throw new Error(
      `API de loterias ${res.status} para ${game} concurso ${concurso ?? "latest"}`
    );
  }
  const json = (await res.json()) as FallbackResponse;
  return {
    concurso: json.concurso,
    data: json.data,
    dezenas: json.dezenas.map(Number),
  };
}

async function fetchConcurso(game: GameKey, concurso?: number): Promise<Draw> {
  try {
    return await fetchFromCaixa(game, concurso);
  } catch {
    // Caixa bloqueada (403 em VPS estrangeira) ou fora do ar — usa o espelho
    return fetchFromFallback(game, concurso);
  }
}

export async function fetchLastDraws(game: GameKey, count: number): Promise<Draw[]> {
  const latest = await fetchConcurso(game);
  const previousNumbers: number[] = [];
  for (let n = latest.concurso - 1; n > latest.concurso - count && n > 0; n--) {
    previousNumbers.push(n);
  }
  const previous = await Promise.all(previousNumbers.map((n) => fetchConcurso(game, n)));
  return [latest, ...previous];
}

export function computeStats(game: GameKey, draws: Draw[]): GameStats {
  const config = GAMES[game];
  const total = draws.length;
  const stats: NumberStat[] = [];

  for (let numero = config.min; numero <= config.max; numero++) {
    let frequencia = 0;
    let atraso = total; // nunca saiu no período
    draws.forEach((draw, index) => {
      if (draw.dezenas.includes(numero)) {
        frequencia++;
        // draws[0] é o mais recente
        if (index < atraso) atraso = index;
      }
    });
    stats.push({
      numero,
      frequencia,
      percentual: Number(((frequencia / total) * 100).toFixed(1)),
      atraso: frequencia === 0 ? total : atraso,
    });
  }

  const ranked = [...stats].sort(
    (a, b) => b.frequencia - a.frequencia || a.numero - b.numero
  );
  const quentes = ranked.slice(0, config.drawn).map((s) => s.numero);
  const frios = ranked
    .slice(-config.drawn)
    .map((s) => s.numero)
    .sort((a, b) => a - b);

  return {
    game,
    label: config.label,
    totalConcursos: total,
    ultimoConcurso: draws[0].concurso,
    draws,
    stats,
    quentes,
    frios,
    analise: computeAnalise(config, draws, stats),
  };
}

function computePadroes(draws: Draw[]): Padroes {
  const total = draws.length;
  let somaPares = 0;
  let somaSomas = 0;
  let somaRepetidas = 0;

  draws.forEach((draw, index) => {
    somaPares += draw.dezenas.filter((n) => n % 2 === 0).length;
    somaSomas += draw.dezenas.reduce((acc, n) => acc + n, 0);
    // compara com o concurso anterior (draws está do mais novo para o mais antigo)
    const anterior = draws[index + 1];
    if (anterior) {
      somaRepetidas += draw.dezenas.filter((n) => anterior.dezenas.includes(n)).length;
    }
  });

  return {
    mediaPares: Number((somaPares / total).toFixed(1)),
    mediaSoma: Math.round(somaSomas / total),
    somaUltimo: draws[0].dezenas.reduce((acc, n) => acc + n, 0),
    mediaRepetidas:
      total > 1 ? Number((somaRepetidas / (total - 1)).toFixed(1)) : 0,
  };
}

function computeAnalise(config: GameConfig, draws: Draw[], stats: NumberStat[]): Analise {
  const padroes = computePadroes(draws);
  const maxFreq = Math.max(...stats.map((s) => s.frequencia), 1);
  const maxAtraso = Math.max(...stats.map((s) => s.atraso), 1);

  const porFrequencia = [...stats].sort(
    (a, b) => b.frequencia - a.frequencia || a.atraso - b.atraso || a.numero - b.numero
  );
  // só quem realmente está sem sair; na Lotofácil sobram poucas (15 de 25 saem por concurso),
  // então completa com as MENOS sorteadas — nunca com dezenas que acabaram de sair muito
  const atrasadasReais = stats
    .filter((s) => s.atraso > 0)
    .sort((a, b) => b.atraso - a.atraso || a.frequencia - b.frequencia || a.numero - b.numero);
  const complementoFrias = stats
    .filter((s) => s.atraso === 0)
    .sort((a, b) => a.frequencia - b.frequencia || a.numero - b.numero);
  const porAtraso = [...atrasadasReais, ...complementoFrias];
  // score combinado: dezena que sai muito E está sem sair há alguns concursos
  const porScore = [...stats]
    .map((s) => ({
      ...s,
      score: 0.6 * (s.frequencia / maxFreq) + 0.4 * (s.atraso / maxAtraso),
    }))
    .sort((a, b) => b.score - a.score || a.numero - b.numero);

  // equilibrada: pega por score mantendo a proporção de pares próxima da média histórica
  const paresAlvo = Math.round(padroes.mediaPares);
  const equilibrada: number[] = [];
  let pares = 0;
  for (const s of porScore) {
    if (equilibrada.length === config.drawn) break;
    const ehPar = s.numero % 2 === 0;
    const faltam = config.drawn - equilibrada.length;
    const paresFaltam = paresAlvo - pares;
    if (ehPar && paresFaltam <= 0) continue; // já tem pares demais
    if (!ehPar && faltam <= paresFaltam) continue; // precisa reservar vagas para pares
    equilibrada.push(s.numero);
    if (ehPar) pares++;
  }
  // se o filtro par/ímpar não fechou o jogo, completa pelos melhores scores restantes
  for (const s of porScore) {
    if (equilibrada.length === config.drawn) break;
    if (!equilibrada.includes(s.numero)) equilibrada.push(s.numero);
  }

  const sugestoes: Sugestao[] = [
    {
      nome: "Mais sorteadas",
      descricao: `As ${config.drawn} dezenas que mais saíram no período`,
      dezenas: porFrequencia.slice(0, config.drawn).map((s) => s.numero).sort((a, b) => a - b),
    },
    {
      nome: "Mais atrasadas",
      descricao: `Dezenas há mais tempo sem sair, completadas pelas menos sorteadas`,
      dezenas: porAtraso.slice(0, config.drawn).map((s) => s.numero).sort((a, b) => a - b),
    },
    {
      nome: "Equilibrada",
      descricao: `Frequência + atraso, respeitando a média de ${paresAlvo} pares por concurso`,
      dezenas: [...equilibrada].sort((a, b) => a - b),
    },
  ];

  return { padroes, sugestoes };
}
