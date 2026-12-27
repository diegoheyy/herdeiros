import type { Chao } from './lote';
import { FERRAMENTAS, type IdFerramenta } from './melhorias';
import { CULTURAS, FASES, type FaseDaPlanta, type IdCultura } from './planta';
import { TRALHAS, type IdTralha } from './tralha';

/**
 * FIGURAS
 *
 * A arte chega como uma ou mais folhas (PNG ou WebP) e um índice em JSON. O jogo não sabe se a
 * figura foi desenhada, fotografada de um modelo 3D ou gerada: só conhece o nome e o recorte.
 *
 * Onde: `public/figuras/indice.json`, com as folhas ao lado. Quem faz: chat Arte do MVP.
 *
 * Exemplo de `indice.json`:
 * ```json
 * {
 *   "formato": 1,
 *   "folhas": [
 *     { "arquivo": "folha-1.webp", "largura": 2048, "altura": 2048, "pixelsPorQuadrado": 128 }
 *   ],
 *   "figuras": {
 *     "planta/alface/3": {
 *       "folha": 0,
 *       "modo": "animada",
 *       "msPorQuadro": 250,
 *       "ancora": { "x": 64, "y": 80 },
 *       "quadros": [
 *         { "x": 0, "y": 0, "largura": 128, "altura": 112 },
 *         { "x": 128, "y": 0, "largura": 128, "altura": 112 }
 *       ]
 *     }
 *   }
 * }
 * ```
 */
export interface IndiceDeFiguras {
  readonly formato: 1;
  readonly folhas: readonly Folha[];
  /** Pode faltar figura: quem desenha usa um desenho provisório no lugar. */
  readonly figuras: Readonly<Partial<Record<NomeDaFigura, Figura>>>;
}

export interface Folha {
  /** Nome do arquivo, na mesma pasta do índice. */
  readonly arquivo: string;
  readonly largura: number;
  readonly altura: number;
  /**
   * Quantos pixels da folha tem a largura de um quadrado do chão. O jogo desenha com escala
   * `LARGURA_DO_QUADRADO / pixelsPorQuadrado`: 128 serve para tela de celular, que tem o dobro de pontos.
   */
  readonly pixelsPorQuadrado: number;
}

export interface Recorte {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

export interface Figura {
  /** Posição em `folhas`. */
  readonly folha: number;
  /**
   * Ponto da figura, em pixels do recorte, que fica no CENTRO do quadrado do chão (no caso da mão,
   * na ponta do dedo do jogador). Pode cair fora do recorte. Vale para todos os quadros.
   */
  readonly ancora: { readonly x: number; readonly y: number };
  /**
   * `parada`: um quadro só. `animada`: passa os quadros em ordem e recomeça.
   * `variada`: cada lugar do mapa usa um dos quadros, sempre o mesmo (use `sortear`).
   */
  readonly modo: 'parada' | 'animada' | 'variada';
  /** Obrigatório em `animada`. */
  readonly msPorQuadro?: number;
  readonly quadros: readonly Recorte[];
}

/** Os 4 estados da terra desenhados. `molhado` é `preparado` com `regras.estaMolhada`. */
export type TerraDesenhada = Chao | 'molhado';

export const CENARIO = [
  'cercaX',
  'cercaY',
  'porteira',
  'casinha',
  'caminhonete',
  'placa',
  'galinha',
  'fumaca',
] as const;

export type NomeDaFigura =
  | `terra/${TerraDesenhada}`
  | `planta/${IdCultura}/${FaseDaPlanta}`
  | `tralha/${IdTralha}`
  | `mao/${IdFerramenta}`
  | `cenario/${(typeof CENARIO)[number]}`;

const TERRAS: readonly TerraDesenhada[] = ['mato', 'limpo', 'preparado', 'molhado'];

/** Tudo que a etapa 1 precisa. É a lista de tarefas da Arte do MVP. */
export const FIGURAS_DA_ETAPA_1: readonly NomeDaFigura[] = [
  ...TERRAS.map((t) => `terra/${t}` as const),
  ...CULTURAS.flatMap((c) => FASES.map((f) => `planta/${c}/${f}` as const)),
  ...TRALHAS.map((t) => `tralha/${t}` as const),
  ...FERRAMENTAS.map((f) => `mao/${f}` as const),
  ...CENARIO.map((c) => `cenario/${c}` as const),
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
    if (figura.quadros.length === 0) problemas.push(`${nome}: sem nenhum quadro`);
    if (figura.modo === 'parada' && figura.quadros.length > 1) problemas.push(`${nome}: parada, mas com vários quadros`);
    if (figura.modo === 'animada' && !(figura.msPorQuadro && figura.msPorQuadro > 0)) {
      problemas.push(`${nome}: animada sem msPorQuadro`);
    }
    figura.quadros.forEach((q, i) => {
      const cabe =
        q.x >= 0 && q.y >= 0 && q.largura > 0 && q.altura > 0 &&
        q.x + q.largura <= folha.largura && q.y + q.altura <= folha.altura;
      if (!cabe) problemas.push(`${nome}: o quadro ${i} sai da folha`);
    });
  }
  return problemas;
}
