import type { Chao } from './lote';
import { FERRAMENTAS, type IdFerramenta } from './melhorias';
import { CULTURAS, FASES, type FaseDaPlanta, type IdCultura } from './planta';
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
export const SEQUENCIAS = ['parada', 'andando', 'ciscando', 'comendo', 'comFome', 'paradaVazia', 'andandoVazia'] as const;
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
] as const;

export const MOVEIS = ['galinha', 'caminhonete'] as const;

export type NomeDaFigura =
  | `terra/${TerraDesenhada}`
  | `planta/${IdCultura}/${FaseDaPlanta}`
  | `tralha/${IdTralha}`
  | `mao/${IdFerramenta | 'racao' | 'foice'}`
  | `cenario/${(typeof CENARIO)[number] | (typeof CENARIO_DO_COMECO_NOVO)[number]}`
  | `movel/${(typeof MOVEIS)[number]}`;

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
export const FIGURAS_DO_COMECO_NOVO: readonly NomeDaFigura[] = [
  ...CENARIO_DO_COMECO_NOVO.map((c) => `cenario/${c}` as const),
  'mao/racao',
  'mao/foice',
];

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
