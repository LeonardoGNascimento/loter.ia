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
  /** Time do Coração (Timemania) ou Mês da Sorte (Dia de Sorte) */
  extra?: string | null;
  /** Quantidade de dezenas pares do concurso (calculado) */
  pares?: number;
  /** Soma das dezenas do concurso (calculado) */
  soma?: number;
  /** Dezenas repetidas em relação ao concurso anterior; null quando não há anterior no período */
  repetidasAnterior?: number | null;
  /** Pares de dezenas consecutivas no concurso, ex. 24-25 (calculado) */
  consecutivos?: number;
  /** Dezenas na moldura do volante 5x5 — só Lotofácil (calculado) */
  moldura?: number | null;
}

export interface Premiacao {
  descricao: string;
  ganhadores: number;
  valorPremio: number;
}

export interface CidadeGanhadora {
  municipio: string;
  uf: string;
  ganhadores: number;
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
  /** Média de pares consecutivos (ex. 24-25) por concurso */
  mediaConsecutivos: number;
  /** Média de dezenas na moldura do volante 5x5 — null para jogos que não são Lotofácil */
  mediaMoldura: number | null;
}

export interface PalpitePadroes {
  dezenas: number[];
  /** Quantas dezenas do palpite vieram do último concurso */
  repetidasDoUltimo: number;
  pares: number;
  soma: number;
}

export interface Combinacao {
  dezenas: number[];
  vezes: number;
}

export interface Ciclo {
  /** Dezenas que ainda não saíram no ciclo atual */
  faltam: number[];
  /** Concursos decorridos no ciclo atual (dentro do período analisado) */
  concursosNoCiclo: number;
  /** Duração média (em concursos) dos ciclos fechados no período */
  mediaCiclo: number | null;
  /** Quantos ciclos fecharam dentro do período */
  ciclosFechados: number;
}

export interface Analise {
  padroes: Padroes;
  sugestoes: Sugestao[];
  palpitePadroes: PalpitePadroes;
  /** Duplas de dezenas que mais saíram juntas no período */
  duplasQuentes: Combinacao[];
  /** Trios de dezenas que mais saíram juntos no período */
  triosQuentes: Combinacao[];
  /** Ciclo das dezenas: até todas as dezenas do volante saírem ao menos 1 vez */
  ciclo: Ciclo;
}

export interface FaixaProb {
  descricao: string;
  /** Chance de "1 em umEm" na aposta simples */
  umEm: number;
}

export interface ProximoConcurso {
  data: string | null;
  valorEstimado: number | null;
  acumulado: boolean;
}

export interface GameStats {
  game: GameKey;
  label: string;
  totalConcursos: number;
  ultimoConcurso: number;
  proximo: ProximoConcurso | null;
  /** Premiações por faixa do último concurso */
  premiacoes: Premiacao[];
  /** Cidades com ganhadores da faixa principal no último concurso */
  cidadesGanhadoras: CidadeGanhadora[];
  /** Local do último sorteio */
  localSorteio: string | null;
  /** Probabilidades matemáticas da aposta simples, por faixa */
  probabilidades: FaixaProb[];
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
  dataProximoConcurso?: string;
  valorEstimadoProximoConcurso?: number;
  acumulado?: boolean;
  nomeTimeCoracaoMesSorte?: string | null;
  localSorteio?: string;
  nomeMunicipioUFSorteio?: string;
  listaRateioPremio?: {
    descricaoFaixa: string;
    numeroDeGanhadores: number;
    valorPremio: number;
  }[];
  listaMunicipioUFGanhadores?: { municipio: string; uf: string; ganhadores: number }[];
}

interface FallbackResponse {
  concurso: number;
  data: string;
  dezenas: string[];
  dataProximoConcurso?: string;
  valorEstimadoProximoConcurso?: number;
  acumulou?: boolean;
  timeCoracao?: string | null;
  mesSorte?: string | null;
  local?: string;
  premiacoes?: { descricao: string; ganhadores: number; valorPremio: number }[];
  localGanhadores?: { municipio: string; uf: string; ganhadores: number }[];
}

/** Draw do concurso mais recente carrega também dados do próximo sorteio e premiações */
type LatestDraw = Draw & {
  proximo?: ProximoConcurso;
  premiacoes?: Premiacao[];
  cidadesGanhadoras?: CidadeGanhadora[];
  localSorteio?: string | null;
};

/** normaliza "BOTAFOGO         /SP" -> "BOTAFOGO /SP"; Caixa manda bytes nulos em jogos sem extra */
function limpaTexto(valor?: string | null): string | null {
  const limpo = valor
    ?.replace(/[\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return limpo || null;
}

async function fetchFromCaixa(game: GameKey, concurso?: number): Promise<LatestDraw> {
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
    extra: limpaTexto(json.nomeTimeCoracaoMesSorte),
    proximo: {
      data: json.dataProximoConcurso ?? null,
      valorEstimado: json.valorEstimadoProximoConcurso ?? null,
      acumulado: json.acumulado ?? false,
    },
    premiacoes: (json.listaRateioPremio ?? []).map((p) => ({
      descricao: p.descricaoFaixa,
      ganhadores: p.numeroDeGanhadores,
      valorPremio: p.valorPremio,
    })),
    cidadesGanhadoras: (json.listaMunicipioUFGanhadores ?? []).map((c) => ({
      municipio: c.municipio,
      uf: c.uf,
      ganhadores: c.ganhadores,
    })),
    localSorteio: limpaTexto(
      [json.localSorteio, json.nomeMunicipioUFSorteio].filter(Boolean).join(" — ")
    ),
  };
}

async function fetchFromFallback(game: GameKey, concurso?: number): Promise<LatestDraw> {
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
    extra: limpaTexto(json.timeCoracao ?? json.mesSorte),
    proximo: {
      data: json.dataProximoConcurso ?? null,
      valorEstimado: json.valorEstimadoProximoConcurso ?? null,
      acumulado: json.acumulou ?? false,
    },
    premiacoes: (json.premiacoes ?? []).map((p) => ({
      descricao: p.descricao,
      ganhadores: p.ganhadores,
      valorPremio: p.valorPremio,
    })),
    cidadesGanhadoras: (json.localGanhadores ?? []).map((c) => ({
      municipio: c.municipio,
      uf: c.uf,
      ganhadores: c.ganhadores,
    })),
    localSorteio: limpaTexto(json.local),
  };
}

async function fetchConcurso(game: GameKey, concurso?: number): Promise<LatestDraw> {
  try {
    return await fetchFromCaixa(game, concurso);
  } catch {
    // Caixa bloqueada (403 em VPS estrangeira) ou fora do ar — usa o espelho
    return fetchFromFallback(game, concurso);
  }
}

export async function fetchLastDraws(game: GameKey, count: number): Promise<LatestDraw[]> {
  const latest = await fetchConcurso(game);
  const previousNumbers: number[] = [];
  for (let n = latest.concurso - 1; n > latest.concurso - count && n > 0; n--) {
    previousNumbers.push(n);
  }
  // em lotes de 25 para não estourar rate limit com períodos grandes (até 100)
  const previous: LatestDraw[] = [];
  for (let i = 0; i < previousNumbers.length; i += 25) {
    const lote = previousNumbers.slice(i, i + 25);
    previous.push(...(await Promise.all(lote.map((n) => fetchConcurso(game, n)))));
  }
  return [latest, ...previous];
}

// ---- probabilidades matemáticas (hipergeométrica) ----

/** aposta simples: quantas dezenas o apostador marca, quantas são sorteadas e faixas premiadas */
const PROB_CONFIG: Record<GameKey, { marcadas: number; sorteadas: number; faixas: number[] }> = {
  lotofacil: { marcadas: 15, sorteadas: 15, faixas: [15, 14, 13, 12, 11] },
  megasena: { marcadas: 6, sorteadas: 6, faixas: [6, 5, 4] },
  quina: { marcadas: 5, sorteadas: 5, faixas: [5, 4, 3, 2] },
  lotomania: { marcadas: 50, sorteadas: 20, faixas: [20, 19, 18, 17, 16, 15, 0] },
  duplasena: { marcadas: 6, sorteadas: 6, faixas: [6, 5, 4, 3] },
  diadesorte: { marcadas: 7, sorteadas: 7, faixas: [7, 6, 5, 4] },
  timemania: { marcadas: 10, sorteadas: 7, faixas: [7, 6, 5, 4, 3] },
};

function combinacoes(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let resultado = 1;
  for (let i = 0; i < k; i++) {
    resultado = (resultado * (n - i)) / (i + 1);
  }
  return resultado;
}

export function computeProbabilidades(game: GameKey): FaixaProb[] {
  const config = GAMES[game];
  const prob = PROB_CONFIG[game];
  const universo = config.max - config.min + 1;
  const totais = combinacoes(universo, prob.sorteadas);

  return prob.faixas.map((acertos) => {
    // P(acertos) = C(marcadas, acertos) * C(universo - marcadas, sorteadas - acertos) / C(universo, sorteadas)
    const favoraveis =
      combinacoes(prob.marcadas, acertos) *
      combinacoes(universo - prob.marcadas, prob.sorteadas - acertos);
    return {
      descricao: `${acertos} acerto${acertos === 1 ? "" : "s"}`,
      umEm: Math.round(totais / favoraveis),
    };
  });
}

// ---- duplas e trios que mais saem juntos ----

function topCombinacoes(draws: Draw[], tamanho: 2 | 3, limite: number): Combinacao[] {
  const contagem = new Map<string, number>();
  for (const draw of draws) {
    const dezenas = [...draw.dezenas].sort((a, b) => a - b);
    for (let i = 0; i < dezenas.length; i++) {
      for (let j = i + 1; j < dezenas.length; j++) {
        if (tamanho === 2) {
          const chave = `${dezenas[i]}-${dezenas[j]}`;
          contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
        } else {
          for (let k = j + 1; k < dezenas.length; k++) {
            const chave = `${dezenas[i]}-${dezenas[j]}-${dezenas[k]}`;
            contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
          }
        }
      }
    }
  }
  return [...contagem.entries()]
    .map(([chave, vezes]) => ({ dezenas: chave.split("-").map(Number), vezes }))
    .sort(
      (a, b) =>
        b.vezes - a.vezes ||
        a.dezenas[0] - b.dezenas[0] ||
        a.dezenas[1] - b.dezenas[1]
    )
    .slice(0, limite);
}

export function computeStats(game: GameKey, draws: LatestDraw[]): GameStats {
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

  const drawsDetalhados = draws.map((draw, index) => {
    const anterior = draws[index + 1];
    // remove os campos que só valem para o último concurso (viram campos de topo do GameStats)
    const { proximo: _p, premiacoes: _pr, cidadesGanhadoras: _c, localSorteio: _l, ...base } = draw;
    return {
      ...base,
      pares: draw.dezenas.filter((n) => n % 2 === 0).length,
      soma: draw.dezenas.reduce((acc, n) => acc + n, 0),
      repetidasAnterior: anterior
        ? draw.dezenas.filter((n) => anterior.dezenas.includes(n)).length
        : null,
      consecutivos: contaConsecutivos(draw.dezenas),
      moldura: contaMoldura(game, draw.dezenas),
    };
  });

  return {
    game,
    label: config.label,
    totalConcursos: total,
    ultimoConcurso: draws[0].concurso,
    proximo: draws[0].proximo ?? null,
    premiacoes: draws[0].premiacoes ?? [],
    cidadesGanhadoras: draws[0].cidadesGanhadoras ?? [],
    localSorteio: draws[0].localSorteio ?? null,
    probabilidades: computeProbabilidades(game),
    draws: drawsDetalhados,
    stats,
    quentes,
    frios,
    analise: computeAnalise(config, draws, stats),
  };
}

/** Pares consecutivos no concurso (24-25 conta 1; 1-2-3 conta 2) */
export function contaConsecutivos(dezenas: number[]): number {
  const ordenadas = [...dezenas].sort((a, b) => a - b);
  let count = 0;
  for (let i = 0; i < ordenadas.length - 1; i++) {
    if (ordenadas[i + 1] === ordenadas[i] + 1) count++;
  }
  return count;
}

// miolo do volante 5x5 da Lotofácil; moldura = as outras 16 dezenas
const MIOLO_LOTOFACIL = new Set([7, 8, 9, 12, 13, 14, 17, 18, 19]);

/** Dezenas na moldura do volante — só faz sentido na Lotofácil (5x5) */
export function contaMoldura(game: GameKey, dezenas: number[]): number | null {
  if (game !== "lotofacil") return null;
  return dezenas.filter((n) => !MIOLO_LOTOFACIL.has(n)).length;
}

function computePadroes(game: GameKey, draws: Draw[]): Padroes {
  const total = draws.length;
  let somaPares = 0;
  let somaSomas = 0;
  let somaRepetidas = 0;
  let somaConsecutivos = 0;
  let somaMoldura = 0;

  draws.forEach((draw, index) => {
    somaPares += draw.dezenas.filter((n) => n % 2 === 0).length;
    somaSomas += draw.dezenas.reduce((acc, n) => acc + n, 0);
    somaConsecutivos += contaConsecutivos(draw.dezenas);
    somaMoldura += contaMoldura(game, draw.dezenas) ?? 0;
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
    mediaConsecutivos: Number((somaConsecutivos / total).toFixed(1)),
    mediaMoldura:
      game === "lotofacil" ? Number((somaMoldura / total).toFixed(1)) : null,
  };
}

function computeAnalise(config: GameConfig, draws: Draw[], stats: NumberStat[]): Analise {
  const padroes = computePadroes(config.key, draws);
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

  return {
    padroes,
    sugestoes,
    palpitePadroes: gerarPalpitePadroes(config, draws, padroes, porScore),
    duplasQuentes: topCombinacoes(draws, 2, 8),
    triosQuentes: topCombinacoes(draws, 3, 8),
    ciclo: computeCiclo(config, draws),
  };
}

/**
 * Ciclo das dezenas: um ciclo fecha quando todas as dezenas do volante saíram
 * ao menos uma vez. Contado dentro do período analisado (do concurso mais
 * antigo para o mais recente), então períodos curtos podem não fechar ciclo.
 */
function computeCiclo(config: GameConfig, draws: Draw[]): Ciclo {
  const universo = config.max - config.min + 1;
  const cronologicos = [...draws].reverse(); // antigo -> recente
  let vistos = new Set<number>();
  let inicioCiclo = 0;
  const duracoes: number[] = [];

  cronologicos.forEach((draw, i) => {
    for (const n of draw.dezenas) vistos.add(n);
    if (vistos.size === universo) {
      duracoes.push(i - inicioCiclo + 1);
      vistos = new Set();
      inicioCiclo = i + 1;
    }
  });

  const faltam: number[] = [];
  for (let n = config.min; n <= config.max; n++) {
    if (!vistos.has(n)) faltam.push(n);
  }

  return {
    faltam,
    concursosNoCiclo: cronologicos.length - inicioCiclo,
    mediaCiclo: duracoes.length
      ? Number((duracoes.reduce((a, b) => a + b, 0) / duracoes.length).toFixed(1))
      : null,
    ciclosFechados: duracoes.length,
  };
}

/**
 * Monta um jogo que imita os padrões históricos do período:
 * - repete do último concurso a média histórica de repetições
 * - busca a média histórica de dezenas pares
 * - dentro dessas regras, prioriza as dezenas de maior score (frequência + atraso)
 */
function gerarPalpitePadroes(
  config: GameConfig,
  draws: Draw[],
  padroes: Padroes,
  porScore: (NumberStat & { score: number })[]
): PalpitePadroes {
  const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
  const ultimo = new Set(draws[0].dezenas);
  const alvoRepetidas = clamp(Math.round(padroes.mediaRepetidas), 0, config.drawn);
  const alvoPares = clamp(Math.round(padroes.mediaPares), 0, config.drawn);

  const doUltimo = porScore.filter((s) => ultimo.has(s.numero));
  const foraUltimo = porScore.filter((s) => !ultimo.has(s.numero));

  const escolhidas = [
    ...doUltimo.slice(0, alvoRepetidas),
    ...foraUltimo.slice(0, config.drawn - alvoRepetidas),
  ];
  // universo pequeno pode não ter dezenas "de fora" suficientes — completa com o que sobrar
  for (const s of porScore) {
    if (escolhidas.length === config.drawn) break;
    if (!escolhidas.includes(s)) escolhidas.push(s);
  }

  // ajuste de paridade: troca a pior dezena do lado excedente pela melhor do lado faltante,
  // sempre entre dezenas do mesmo grupo (dentro/fora do último) para não quebrar as repetições
  const contaPares = () => escolhidas.filter((s) => s.numero % 2 === 0).length;
  for (let guard = 0; guard < config.drawn && contaPares() !== alvoPares; guard++) {
    const excessoDePares = contaPares() > alvoPares;
    const sai = [...escolhidas]
      .reverse()
      .find((s) => (s.numero % 2 === 0) === excessoDePares);
    if (!sai) break;
    const grupo = ultimo.has(sai.numero) ? doUltimo : foraUltimo;
    const entra = grupo.find(
      (s) => !escolhidas.includes(s) && (s.numero % 2 === 0) !== excessoDePares
    );
    if (!entra) break;
    escolhidas.splice(escolhidas.indexOf(sai), 1, entra);
  }

  const dezenas = escolhidas.map((s) => s.numero).sort((a, b) => a - b);
  return {
    dezenas,
    repetidasDoUltimo: dezenas.filter((n) => ultimo.has(n)).length,
    pares: dezenas.filter((n) => n % 2 === 0).length,
    soma: dezenas.reduce((acc, n) => acc + n, 0),
  };
}
