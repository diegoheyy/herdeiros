import type { IdObra } from './natureza';
import type { Chao } from './lote';
import { FERRAMENTAS, type IdFerramenta } from './melhorias';
import type { Ponto } from './medidas';
import { FABRICAS, type IdFabrica } from './industria';
import { CULTURAS, CULTURAS_COM_LICENCA, FASES, FEITOS, TODAS_AS_CULTURAS, type FaseDaPlanta, type IdCultura } from './planta';
import { TRALHAS, type IdTralha } from './tralha';

/**
 * FIGURAS
 *
 * A arte chega como uma ou mais folhas (PNG ou WebP) e um índice em JSON. O jogo não sabe se a
 * figura foi desenhada ou fotografada de um modelo 3D: só conhece o nome e os recortes. Há dois tipos:
 *
 * - **fixa** (`parada`, `animada`, `variada`): o que fica no lugar. Chão, planta, tralha, casa, mão.
 * - **móvel** (`movel`): o que anda ou vira. Gente, bicho, veículo. Tem sequências ("andando"), e
 *   cada sequência tem os seus quadros em cada direção.
 *
 * Onde: `public/figuras/indice.json`, com as folhas ao lado. Quem faz: `arte/mvp/`.
 *
 * Exemplo de `indice.json`:
 * ```json
 * {
 *   "formato": 1,
 *   "folhas": [
 *     { "arquivo": "folha-1.webp", "largura": 2048, "altura": 2048, "pixelsPorQuadrado": 256 }
 *   ],
 *   "figuras": {
 *     "planta/alface/3": {
 *       "modo": "parada",
 *       "folha": 0,
 *       "quadros": [{ "x": 0, "y": 0, "largura": 200, "altura": 160, "apoio": { "x": 100, "y": 130 } }]
 *     },
 *     "movel/galinha": {
 *       "modo": "movel",
 *       "folha": 0,
 *       "sequencias": {
 *         "parada": {
 *           "msPorQuadro": 400,
 *           "direcoes": {
 *             "SE": [{ "x": 200, "y": 0, "largura": 90, "altura": 100, "apoio": { "x": 45, "y": 92 } }],
 *             "SO": [{ "x": 290, "y": 0, "largura": 90, "altura": 100, "apoio": { "x": 45, "y": 92 } }],
 *             "NO": [{ "x": 380, "y": 0, "largura": 90, "altura": 100, "apoio": { "x": 45, "y": 92 } }],
 *             "NE": [{ "x": 470, "y": 0, "largura": 90, "altura": 100, "apoio": { "x": 45, "y": 92 } }]
 *           }
 *         }
 *       }
 *     }
 *   }
 * }
 * ```
 *
 * Para desenhar:
 * ```ts
 * const quadro = escolherQuadro(figura, { ms, sequencia: 'andando', direcao: direcaoDoPasso(1, 0) });
 * ```
 */
export interface IndiceDeFiguras {
  readonly formato: 1;
  readonly folhas: readonly Folha[];
  /** Pode faltar figura: quem desenha usa uma forma lisa no lugar. */
  readonly figuras: Readonly<Partial<Record<NomeDaFigura, Figura>>>;
}

export interface Folha {
  /** Nome do arquivo, na mesma pasta do índice. */
  readonly arquivo: string;
  readonly largura: number;
  readonly altura: number;
  /**
   * Quantos pixels da folha tem a largura de um quadrado do chão: 256, na exportação em 2x do
   * `docs/ESTILO.md`. O jogo desenha com escala `LARGURA_DO_QUADRADO / pixelsPorQuadrado`.
   */
  readonly pixelsPorQuadrado: number;
  /** Só enfeite em movimento: o jogo pode abrir sem ela e baixar depois. Enquanto não chega, fica sem o enfeite. */
  readonly depois?: true;
  /** Os ajudantes: só se baixa quando há algum. */
  readonly gente?: true;
  /** Vaca, porco, abelha e o que é deles: só se baixa quando há bicho. */
  readonly bichos?: true;
  /** A casa grande, o caminhão e os detalhes (`sede`), ou o descanso dos ajudantes: só se baixa quando a fazenda usa. `campo` é o que é da Etapa 5. */
  readonly grupo?: 'sede' | 'descanso' | 'campo' | 'fabricas' | 'natureza';
}

/** Um pedaço da folha, em pixels dela. */
export interface Recorte {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
  /**
   * Onde a figura toca o chão, em pixels contados do canto do recorte. Pode ter fração e cair fora.
   * Na figura fixa, vai no centro do quadrado; na móvel, no ponto em que ela está; na mão, no dedo
   * do jogador. É de cada recorte: assim dá para aparar as sobras sem a figura pular ao andar.
   */
  readonly apoio: { readonly x: number; readonly y: number };
}

export interface Quadro extends Recorte {
  /**
   * Forma da sombra no chão, opaca. O jogo desenha todas as sombras numa camada só, por baixo das
   * figuras e com a cor e a transparência do estilo, para duas sombras não somarem.
   */
  readonly sombra?: Recorte;
  /**
   * Pedaços desenhados por cima deste quadro, na ordem, cada um com o seu apoio no mesmo ponto. É assim que
   * a roda da caminhonete gira sem repetir o carro inteiro na folha. Quem não os desenhar vê a figura parada.
   */
  readonly sobre?: readonly Recorte[];
}

export type Figura = FiguraFixa | FiguraMovel;

export interface FiguraFixa {
  /**
   * `parada`: um quadro só. `animada`: passa os quadros em ordem e recomeça.
   * `variada`: cada lugar do mapa usa um dos quadros, sempre o mesmo.
   */
  readonly modo: 'parada' | 'animada' | 'variada';
  /** Posição em `folhas`. */
  readonly folha: number;
  /** Obrigatório em `animada`. */
  readonly msPorQuadro?: number;
  readonly quadros: readonly Quadro[];
}

export interface FiguraMovel {
  readonly modo: 'movel';
  readonly folha: number;
  /** `parada` existe sempre: é o que aparece quando falta a sequência pedida. */
  readonly sequencias: { readonly parada: Sequencia } & Readonly<Partial<Record<NomeDaSequencia, Sequencia>>>;
}

export interface Sequencia {
  readonly msPorQuadro: number;
  /** `true`: toca uma vez e fica no último quadro. Sem isto, recomeça. */
  readonly umaVez?: boolean;
  /** As quatro de `DIRECOES_DO_CHAO` são obrigatórias; as outras quatro, opcionais. */
  readonly direcoes: Readonly<Partial<Record<Direcao, readonly Quadro[]>>>;
}

/**
 * Acrescentar um nome aqui não quebra nada: figura sem a sequência usa `parada`.
 * `paradaVazia` e `andandoVazia` são a caminhonete sem carga; `parada` e `andando`, com ela.
 */
export const SEQUENCIAS = ['parada', 'andando', 'ciscando', 'comendo', 'comFome', 'paradaVazia', 'andandoVazia', 'vender', 'limpar', 'plantar', 'colher', 'galinhas', 'descansando', 'sinuca', 'cafe', 'balanco'] as const;
export type NomeDaSequencia = (typeof SEQUENCIAS)[number];

/** Para onde a figura olha NA TELA, em volta do relógio. L é leste, direita; S é para baixo. */
export const DIRECOES = ['L', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'] as const;
export type Direcao = (typeof DIRECOES)[number];

/** As que seguem os lados do quadrado: x cresce para SE, y cresce para SO. */
export const DIRECOES_DO_CHAO = ['SE', 'SO', 'NO', 'NE'] as const satisfies readonly Direcao[];

/** Direção de quem anda `dx`, `dy` quadrados: `direcaoDoPasso(1, 0)` é `'SE'`. */
export function direcaoDoPasso(dx: number, dy: number): Direcao {
  const oitavos = Math.round(Math.atan2(dx + dy, dx - dy) / (Math.PI / 4));
  return DIRECOES[(oitavos + 8) % 8]!;
}

export interface PedidoDeQuadro {
  /** Há quanto tempo a figura está nisso. */
  readonly ms: number;
  /** De 0 até quase 1, para `variada`. Use `sortear` com o endereço do quadrado. */
  readonly variacao?: number;
  /** Só para `movel`. Sem elas: `parada`, olhando para SE. */
  readonly sequencia?: NomeDaSequencia;
  readonly direcao?: Direcao;
}

/** O quadro a desenhar agora. Faltando a direção pedida, usa a mais próxima que existir. */
export function escolherQuadro(figura: Figura, pedido: PedidoDeQuadro): Quadro {
  if (figura.modo !== 'movel') {
    const { quadros, modo, msPorQuadro = Infinity } = figura;
    if (modo === 'variada') return quadros[Math.floor((pedido.variacao ?? 0) * quadros.length)]!;
    return naVez(quadros, modo === 'animada' ? msPorQuadro : Infinity, pedido.ms, false);
  }
  const sequencia = figura.sequencias[pedido.sequencia ?? 'parada'] ?? figura.sequencias.parada;
  const pedida = DIRECOES.indexOf(pedido.direcao ?? 'SE');
  for (const desvio of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const quadros = sequencia.direcoes[DIRECOES[(pedida + desvio + 8) % 8]!];
    if (quadros?.length) return naVez(quadros, sequencia.msPorQuadro, pedido.ms, sequencia.umaVez ?? false);
  }
  throw new Error('Figura móvel sem nenhuma direção: passe o índice por conferirIndice');
}

function naVez(quadros: readonly Quadro[], msPorQuadro: number, ms: number, umaVez: boolean): Quadro {
  const passo = Math.floor(Math.max(0, ms) / msPorQuadro);
  return quadros[umaVez ? Math.min(passo, quadros.length - 1) : passo % quadros.length]!;
}

/**
 * O chão desenhado. `mato` é só o capim, sem chão: por baixo dele vai `seco`. `molhado` é `preparado`
 * com `regras.estaMolhada`. A estrada tem um sulco de roda por quadrado: duas fileiras fazem uma.
 */
const TERRAS = ['mato', 'seco', 'limpo', 'preparado', 'molhado', 'estradaX', 'estradaY'] as const;
export type TerraDesenhada = Chao | (typeof TERRAS)[number];

export const CENARIO = [
  'cercaX',
  'cercaY',
  /** A do jogador. `cercaX` e `cercaY` são a velha, dos lotes à venda. */
  'cercaNovaX',
  'cercaNovaY',
  'porteira',
  'casinha',
  'placa',
  'fumaca',
] as const;

/**
 * A sede da segunda volta (`docs/ETAPA-1-AJUSTES.md`). As três casas têm o mesmo apoio e a boca da chaminé
 * no mesmo ponto: `fumaca` serve para todas. O número do ninho é quantos ovos se vê: 3 vale por 3 ou mais.
 */
export const CENARIO_DO_COMECO_NOVO = [
  'barraco',
  'casaVaranda',
  'galinheiroVelho',
  'galinheiro',
  'ninho0',
  'ninho1',
  'ninho2',
  'ninho3',
  'comedouroVazio',
  'comedouroCheio',
  /** Um ovo sozinho, grande: para o botão e o efeito de recolher. No mapa, usar menor (o do ninho tem 0,63 dele). */
  'ovo',
  /** O que cai a cada golpe da foice, deitado para a direita. Para o outro lado, espelhar em x. */
  'capimCortado',
  /** Só o mourão da frente, no mesmo apoio da `porteira`: por cima da caminhonete, com a porteira inteira por baixo. */
  'porteiraFrente',
  /** O risco que `cavaloDePau` deixa no chão, com o apoio na vaga. Aparece durante a manobra e some aos poucos. */
  'marcaDePneu',
  /** Nuvem de terra, 3 variações, com o apoio no chão. Crescer e apagar é do jogo. */
  'poeira',
] as const;

/** Etapa 2: o quadro de pedidos ao lado da porteira e o paiol, que cresce com as melhorias. */
export const CENARIO_DA_ETAPA_2 = ['quadro', 'paiol1', 'paiol2', 'paiol3'] as const;

export const MOVEIS = ['galinha', 'caminhonete'] as const;

/**
 * A casa do nível 4 em diante e o descanso dos ajudantes, em folhas à parte (`grupo`) que só baixam quando a
 * fazenda usa. Os `detalheN` têm três cores; `detalhe3` (as luzes) tem o apoio da casa.
 */
export const CENARIO_DA_SEDE_GRANDE = ['sobrado', 'casarao', 'detalhe1', 'detalhe2', 'detalhe3', 'detalhe4', 'detalhe5', 'detalhe6', 'detalhe7', 'detalhe8', 'detalhe9', 'detalhe10', 'mesaCafe', 'sinuca', 'banquinho', 'cadeiraBalanco'] as const;
export const MOVEIS_DA_SEDE_GRANDE = ['caminhao', 'caminhaoGirando', 'descanso1', 'descanso2', 'descanso3'] as const;

/** O que se vê dentro do cesto. */
export const ITENS_DO_CESTO = [...TODAS_AS_CULTURAS, 'ovo', 'leite', 'trufa', 'mel', 'laranja', 'banana', ...FEITOS] as const;
export type ItemDoCesto = (typeof ITENS_DO_CESTO)[number];

const CENARIO_DOS_BICHOS = ['abrigoCurral', 'abrigoChiqueiro', 'lama', 'cocho', 'cochoCheio', 'colmeia', 'esterqueira', 'alojamento'] as const;

const CENARIO_DO_CAMPO = [
  'laranja0', 'laranja1', 'laranja2', 'laranja3', 'banana0', 'banana1', 'banana2', 'banana3',
  'abrigoCurralGrande', 'abrigoChiqueiroGrande', 'esterqueiraGrande',
] as const;

/** As obras da Etapa 7, e as pás do cata-vento, com o mesmo apoio dele. */
export const CENARIO_DA_NATUREZA = ['poco', 'caixaDagua', 'irrigador', 'placaDeSol', 'catavento', 'pasDoCatavento', 'bateria'] as const;
export const FIGURA_DA_OBRA = { poco: 'cenario/poco', caixa: 'cenario/caixaDagua', irrigador: 'cenario/irrigador', placa: 'cenario/placaDeSol', catavento: 'cenario/catavento', bateria: 'cenario/bateria' } as const satisfies Readonly<Record<IdObra, string>>;

export type NomeDaFigura =
  | `cenario/${(typeof CENARIO_DA_NATUREZA)[number]}`
  | `cenario/${IdFabrica | 'pas'}`
  | 'movel/trator'
  | 'movel/carreta'
  /** A estrada do jogador: 16 quadros, o número é a soma de para onde continua (1 = +x, 2 = +y, 4 = -x, 8 = -y). */
  | 'terra/trilha'
  | `cenario/${(typeof CENARIO_DO_CAMPO)[number]}`
  | `terra/${TerraDesenhada | 'adubado'}`
  | `planta/${IdCultura}/${FaseDaPlanta}`
  | `tralha/${IdTralha}`
  | `mao/${IdFerramenta | 'racao' | 'cestoFundo' | 'cestoFrente'}`
  | `colheita/${ItemDoCesto}`
  | `cenario/${(typeof CENARIO)[number] | (typeof CENARIO_DO_COMECO_NOVO)[number] | (typeof CENARIO_DA_ETAPA_2)[number]}`
  | `cenario/${(typeof CENARIO_DOS_BICHOS)[number]}`
  | 'movel/vaca'
  | 'movel/porco'
  | 'movel/abelha'
  | `movel/${(typeof MOVEIS)[number] | 'caminhoneteGirando' | `ajudante${1 | 2 | 3}`}`
  | `cenario/${(typeof CENARIO_DA_SEDE_GRANDE)[number]}`
  | `movel/${(typeof MOVEIS_DA_SEDE_GRANDE)[number]}`;

/** Tudo que a etapa 1 precisa. É a lista de tarefas da Arte do MVP. */
export const FIGURAS_DA_ETAPA_1: readonly NomeDaFigura[] = [
  ...TERRAS.map((t) => `terra/${t}` as const),
  ...CULTURAS.flatMap((c) => FASES.map((f) => `planta/${c}/${f}` as const)),
  ...TRALHAS.map((t) => `tralha/${t}` as const),
  ...FERRAMENTAS.map((f) => `mao/${f}` as const),
  ...CENARIO.map((c) => `cenario/${c}` as const),
  ...MOVEIS.map((m) => `movel/${m}` as const),
];

/** O que a segunda volta acrescenta. Lista à parte enquanto `comecoNovo` está desligado: o jogo de hoje não a exige. */
const DAS_PRIMEIRAS_ETAPAS = TODAS_AS_CULTURAS.filter((c) => c !== 'cafe');
export const FIGURAS_DO_COMECO_NOVO: readonly NomeDaFigura[] = [
  ...CENARIO_DO_COMECO_NOVO.map((c) => `cenario/${c}` as const),
  'mao/racao',
  'mao/cestoFundo',
  'mao/cestoFrente',
  ...[...DAS_PRIMEIRAS_ETAPAS, 'ovo' as const].map((i) => `colheita/${i}` as const),
  'movel/caminhoneteGirando',
];

export const FIGURAS_DA_ETAPA_2: readonly NomeDaFigura[] = [
  ...CULTURAS_COM_LICENCA.filter((c) => c !== 'cafe').flatMap((c) => FASES.map((f) => `planta/${c}/${f}` as const)),
  ...CENARIO_DA_ETAPA_2.map((c) => `cenario/${c}` as const),
];

/** Os ajudantes: o mesmo corpo com três roupas. */
export const FIGURAS_DA_ETAPA_3: readonly NomeDaFigura[] = ['movel/ajudante1', 'movel/ajudante2', 'movel/ajudante3'];

/** Os bichos e o que é deles (Etapa 4), em folha à parte. */
export const FIGURAS_DA_ETAPA_4: readonly NomeDaFigura[] = [
  'movel/vaca',
  'movel/porco',
  'movel/abelha',
  ...CENARIO_DOS_BICHOS.map((c) => `cenario/${c}` as const),
  'terra/adubado',
  'colheita/leite',
  'colheita/trufa',
  'colheita/mel',
];

/** Setores e estradas (Etapa 5), em folhas à parte (grupo `campo`). */
export const FIGURAS_DA_ETAPA_5: readonly NomeDaFigura[] = [
  'movel/trator',
  'movel/carreta',
  'terra/trilha',
  ...CENARIO_DO_CAMPO.map((c) => `cenario/${c}` as const),
  'colheita/laranja',
  'colheita/banana',
];

/** Fábricas, café e o que elas fazem (Etapa 6), em folhas à parte (grupo `fabricas`). */
export const FIGURAS_DA_ETAPA_6: readonly NomeDaFigura[] = [
  ...FABRICAS.map((f) => `cenario/${f}` as const),
  /** As pás do moinho, com o mesmo apoio dele. */
  'cenario/pas',
  ...FASES.map((f) => `planta/cafe/${f}` as const),
  ...(['cafe', ...FEITOS] as const).map((i) => `colheita/${i}` as const),
];

/** Água e energia (Etapa 7), em folha à parte (grupo `natureza`). */
export const FIGURAS_DA_ETAPA_7: readonly NomeDaFigura[] = CENARIO_DA_NATUREZA.map((c) => `cenario/${c}` as const);

/** Onde sai a fumaça de cada fábrica, em px do zoom 1 a partir do apoio (o meio dela). O moinho não tem. */
export const BOCA_DA_FABRICA: Readonly<Partial<Record<IdFabrica, Ponto>>> = {
  engenho: { x: 100, y: -186 },
  cozinha: { x: 74, y: -158 },
  forno: { x: 67, y: -186 },
  torrefacao: { x: -1, y: -210 },
};

export interface PecaNoCesto {
  readonly item: ItemDoCesto;
  /** Em px do zoom 1, a partir do apoio da mão. */
  readonly x: number;
  readonly y: number;
  /** Em radianos. */
  readonly giro: number;
}

/** x, y, giro. Na ordem em que enchem: cinco no fundo, cinco no meio, quatro no monte. */
const LUGARES_NO_CESTO = [
  [-3, -36, -0.15], [-21, -40, -0.4], [19, -39, 0.35], [6, -45, 0.2], [-13, -48, -0.2],
  [25, -46, 0.4], [-26, -49, -0.45], [0, -50, 0.1], [15, -52, 0.3], [-14, -55, -0.25],
  [23, -57, 0.3], [2, -60, -0.05], [-22, -61, -0.3], [12, -64, 0.2],
] as const;
const CAMADAS_DO_CESTO = [5, 10, LUGARES_NO_CESTO.length];

/**
 * O que desenhar no cesto, na ordem: `mao/cestoFundo`, estas peças (`colheita/...`) e `mao/cestoFrente` por cima,
 * tudo no mesmo apoio. Vazio, não vem nada. As três primeiras unidades aparecem uma a uma; dali em diante, o monte
 * cresce com a parte ocupada de `cabe`, com cada cultura na proporção em que está.
 */
export function arrumarNoCesto(cesto: Readonly<Partial<Record<ItemDoCesto, number>>>, cabe: number): readonly PecaNoCesto[] {
  const total = ITENS_DO_CESTO.reduce((soma, item) => soma + (cesto[item] ?? 0), 0);
  if (total <= 0) return [];
  const quantas = Math.min(LUGARES_NO_CESTO.length, Math.max(Math.min(total, 3), Math.ceil((total / cabe) * LUGARES_NO_CESTO.length)));
  const postas: Partial<Record<ItemDoCesto, number>> = {};
  const pecas = LUGARES_NO_CESTO.slice(0, quantas).map(([x, y, giro], i) => {
    // Vai a cultura que está mais longe da parte que lhe cabe.
    const falta = (item: ItemDoCesto) => ((cesto[item] ?? 0) / total) * (i + 1) - (postas[item] ?? 0);
    const item = ITENS_DO_CESTO.reduce((a, b) => (falta(b) > falta(a) + 1e-9 ? b : a));
    postas[item] = (postas[item] ?? 0) + 1;
    return { item, x, y, giro, camada: CAMADAS_DO_CESTO.findIndex((ate) => i < ate) };
  });
  return pecas.sort((a, b) => a.camada - b.camada || a.y - b.y).map(({ item, x, y, giro }) => ({ item, x, y, giro }));
}

/** Quanto dura a manobra, em ms. */
export const CAVALO_DE_PAU_MS = 1100;
/** Onde o eixo do giro fica à frente do meio do carro, e quanto ela escorrega até a vaga. Em quadrados. */
const EIXO_DO_GIRO = 0.6;
const ESCORREGA = 1.6;
/** Quanto mais alto, mais ela escorrega no começo. */
const FREADA = 2.6;
/** Em partes da manobra: até aqui ela pega velocidade, e dali ela trava. */
const EMBALOU = 0.22;
const TRAVOU = 0.62;

/**
 * CAVALO DE PAU: a caminhonete chega olhando NO, puxa o freio de mão, a traseira escapa por trás, ela vira 180 graus
 * escorregando e para na vaga olhando SE. `k` vai de 0 a 1. O lugar é em quadrados a partir da vaga; `volta` é para
 * onde ela olha, em voltas no sentido do relógio a partir de SE (0,5 é NO, 0,25 é SO, 0 é SE), e serve em `quadroDoGiro`.
 *
 * ```ts
 * const { x, y, volta } = cavaloDePau(passou / CAVALO_DE_PAU_MS);
 * const quadro = quadroDoGiro(indice.figuras['movel/caminhoneteGirando'] as FiguraFixa, volta);
 * ```
 */
export function cavaloDePau(k: number): Ponto & { readonly volta: number } {
  const t = Math.min(1, Math.max(0, k));
  const tudo = 1 - EMBALOU / 2 - (1 - TRAVOU) / 2;
  const andou = t < EMBALOU ? (t * t) / 2 / EMBALOU : t < TRAVOU ? t - EMBALOU / 2 : tudo - (1 - t) ** 2 / 2 / (1 - TRAVOU);
  const volta = 0.5 * (1 - andou / tudo);
  const [cos, sen] = [Math.cos(volta * 2 * Math.PI), Math.sin(volta * 2 * Math.PI)];
  return { x: EIXO_DO_GIRO * (1 - cos) + ESCORREGA * (1 - t) ** FREADA, y: -EIXO_DO_GIRO * sen, volta };
}

/** O quadro do giro para `volta`, de `cavaloDePau`. Os quadros vão de NO até SE, passando por SO. */
export function quadroDoGiro(figura: FiguraFixa, volta: number): Quadro {
  const ultimo = figura.quadros.length - 1;
  return figura.quadros[Math.min(ultimo, Math.max(0, Math.round((1 - volta * 2) * ultimo)))]!;
}

/** Lista os problemas de um índice, em português. Lista vazia quer dizer que está bom. */
export function conferirIndice(
  indice: IndiceDeFiguras,
  exigidas: readonly NomeDaFigura[] = [],
): readonly string[] {
  const problemas: string[] = [];
  for (const nome of exigidas) if (!indice.figuras[nome]) problemas.push(`falta a figura ${nome}`);

  for (const [nome, figura] of Object.entries(indice.figuras)) {
    const folha = indice.folhas[figura.folha];
    if (!folha) {
      problemas.push(`${nome}: a folha ${figura.folha} não existe`);
      continue;
    }
    const conferirQuadros = (onde: string, quadros: readonly Quadro[]) => {
      if (quadros.length === 0) problemas.push(`${onde}: sem nenhum quadro`);
      quadros.forEach((quadro, i) => {
        if (!cabe(quadro, folha)) problemas.push(`${onde}: o quadro ${i} sai da folha`);
        if (quadro.sombra && !cabe(quadro.sombra, folha)) problemas.push(`${onde}: a sombra do quadro ${i} sai da folha`);
        if (quadro.sobre?.some((r) => !cabe(r, folha))) problemas.push(`${onde}: um pedaço por cima do quadro ${i} sai da folha`);
      });
    };

    if (figura.modo !== 'movel') {
      conferirQuadros(nome, figura.quadros);
      if (figura.modo === 'parada' && figura.quadros.length > 1) problemas.push(`${nome}: parada, mas com vários quadros`);
      if (figura.modo === 'animada' && !(Number(figura.msPorQuadro) > 0)) problemas.push(`${nome}: animada sem msPorQuadro`);
      continue;
    }
    if (!figura.sequencias.parada) problemas.push(`${nome}: falta a sequência parada`);
    for (const [sequencia, { msPorQuadro, direcoes }] of Object.entries(figura.sequencias)) {
      if (!(msPorQuadro > 0)) problemas.push(`${nome} ${sequencia}: sem msPorQuadro`);
      for (const d of DIRECOES_DO_CHAO) if (!direcoes[d]) problemas.push(`${nome} ${sequencia}: falta a direção ${d}`);
      for (const [d, quadros] of Object.entries(direcoes)) conferirQuadros(`${nome} ${sequencia} ${d}`, quadros);
    }
  }
  return problemas;
}

function cabe(r: Recorte, folha: Folha): boolean {
  return r.x >= 0 && r.y >= 0 && r.largura > 0 && r.altura > 0 && r.x + r.largura <= folha.largura && r.y + r.altura <= folha.altura;
}
