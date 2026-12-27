/**
 * DESENHOS PROVISÓRIOS, só para as figuras que ainda não vieram em `public/figuras/`.
 *
 * Usa o mesmo traço da prova de arte aprovada (`arte/prova/`) e entrega o mesmo tipo de índice que a
 * arte de verdade: o resto do mundo não sabe a diferença. Este arquivo só é baixado se faltar alguma
 * figura. Com a arte completa, pode ser apagado junto com `src/mao/provisoria.ts`.
 */
import '../../arte/prova/comum/cena.js';
import '../../arte/prova/comum/traco.js';
import '../../arte/prova/v1-vetor/figuras.js';
import {
  CULTURAS,
  FASES,
  FERRAMENTAS,
  LARGURA_DO_QUADRADO,
  type Figura,
  type FaseDaPlanta,
  type Folha,
  type IdCultura,
  type IdTralha,
  type IndiceDeFiguras,
  type NomeDaFigura,
  type Quadro,
  type Recorte,
} from '../contratos';
import { desenharMao } from '../mao/provisoria';
import { Empacotador } from './empacotador';

export type Pt = [number, number];
type Cor = string;
interface Forma {
  cor?: Cor | Cor[];
  w?: number;
  r?: number;
  trem?: number;
  curva?: boolean;
  traco?: Cor;
  sombra?: Pt[][];
  luz?: Pt[][];
  curvaS?: boolean;
  dentro?: () => void;
}
/** A caneta de `arte/prova/comum/traco.js`. */
export interface Traco {
  c: CanvasRenderingContext2D;
  r: () => number;
  forma(pts: Pt[], o?: Forma): Pt[];
  linha(pts: Pt[], o?: Forma & { falha?: number }): Pt[];
  mancha(pts: Pt[], cor: Cor, o?: Forma): void;
  uniao(lista: Pt[][], o?: Forma): void;
  folha(x: number, y: number, ang: number, len: number, larg: number, cor: Cor, o?: { k?: number; w?: number; nervura?: boolean; cai?: number }): void;
  treme(pts: Pt[], fecha: boolean, amp?: number): Pt[];
  caminho(pts: Pt[]): void;
  risca(pts: Pt[], w: number, cor: Cor, fecha: boolean): void;
}
type Desenha = (t: Traco, x: number, y: number, o?: Record<string, unknown>) => void;
export interface Prova {
  CENA: { P(x: number, y: number, z?: number): Pt; COR: Record<string, Cor>; CASA: { x: number; y: number; w: number; d: number }; ZH: number };
  T: {
    sombra(c: Cor, k?: number): Cor;
    luz(c: Cor, k?: number): Cor;
    varia(c: Cor, r: () => number, q?: number): Cor;
    elipse(cx: number, cy: number, rx: number, ry?: number, rot?: number, a0?: number, a1?: number, n?: number): Pt[];
    curva(pts: Pt[], fecha: boolean, k?: number): Pt[];
    casco(pts: Pt[]): Pt[];
  };
  Traco: new (c: CanvasRenderingContext2D, semente: number) => Traco;
  FIG1: {
    F: Record<string, Desenha> & { rama(t: Traco, x: number, y: number, k: number, r: () => number): void };
    S: Record<string, (x: number, y: number, o?: Record<string, unknown>) => Pt[]>;
    util: {
      circ(x: number, y: number, r: number, z?: number, n?: number): Pt[];
      caixa(t: Traco, x: number, y: number, z: number, dx: number, dy: number, dz: number, cor: Cor, o?: object): void;
      sCaixa(x: number, y: number, dx: number, dy: number, h: number, z?: number): Pt[];
      sCil(x: number, y: number, r: number, h: number): Pt[];
    };
  };
}
const prova = window as unknown as Prova;
const { P, COR: C, CASA } = prova.CENA;
const { sombra, varia, elipse } = prova.T;
const { F, S, util } = prova.FIG1;

/** Tudo em unidades do mundo, com a origem no apoio da figura. */
interface Desenho {
  /** Até onde o desenho pode ir: esquerda, cima, direita, baixo. As sobras são aparadas. */
  readonly caixa: readonly [number, number, number, number];
  readonly quadros: readonly ((t: Traco) => void)[];
  readonly sombra?: Pt[] | ((quadro: number) => Pt[]);
  readonly msPorQuadro?: number;
  readonly movel?: true;
}

// ---------- chão ----------
const LOSANGO = (a: number, z = 0): Pt[] => [P(-a, -a, z), P(a, -a, z), P(a, a, z), P(-a, a, z)];
const CRU = { curva: false, r: 0, trem: 0 };

function grama(t: Traco, base = '#d6ddb4'): void {
  t.mancha(LOSANGO(0.515), base, CRU);
}

function limpo(variante: number): (t: Traco) => void {
  return (t) => {
    grama(t);
    t.c.save();
    t.caminho(LOSANGO(0.515));
    t.c.clip();
    for (let i = 0; i < 2; i++) {
      const q = P(t.r() - 0.5, t.r() - 0.5);
      t.mancha(elipse(q[0], q[1], 26 + t.r() * 16, 9 + t.r() * 6), i ? '#cfd8a9' : '#dfe4c2', { ...CRU, trem: 2 });
    }
    t.c.restore();
    // Só as duas beiras de baixo, e fraquinho: dá para contar os quadrados sem virar xadrez.
    t.linha([P(-0.46, 0.5), P(0.46, 0.5)], { w: 1.1, cor: '#bdc896', falha: 0.04 });
    t.linha([P(0.5, -0.46), P(0.5, 0.46)], { w: 1.1, cor: '#bdc896', falha: 0.04 });
    if (variante > 1) F['tufo']!(t, variante === 2 ? -0.2 : 0.22, variante === 2 ? 0.15 : -0.1, { k: 0.6, cor: '#a9b77e' });
  };
}

function terra(molhada: boolean): (t: Traco) => void {
  const [cor, escuro, claro] = molhada ? ['#7f5d49', '#6b4c3c', '#8f6c55'] : ['#a37c5c', '#8a664d', '#b89070'];
  return (t) => {
    grama(t, '#cfd6a8');
    const h = 0.09;
    util.caixa(t, -0.44, -0.44, 0, 0.88, 0.88, h, cor, { topo: cor, esq: escuro, dir: sombra(escuro), w: 2, wi: 1.1, r: 5 });
    // Três sulcos ao longo de x, com o lombo mais claro.
    for (const b of [-0.27, 0.01, 0.29]) {
      t.linha([P(-0.38, b - 0.075, h), P(0.38, b - 0.075, h)], { w: 5, cor: claro, trem: 0.6 });
      t.linha([P(-0.39, b, h), P(0.39, b, h)], { w: 2.6, cor: escuro, trem: 0.8 });
    }
    for (let i = 0; i < 9; i++) {
      const q = P(t.r() * 0.74 - 0.37, t.r() * 0.74 - 0.37, h);
      t.mancha(elipse(q[0], q[1], 2.4 + t.r() * 1.4, 1.5 + t.r()), i % 2 ? escuro : claro, CRU);
    }
  };
}

// ---------- mato: do mais ralo ao mais alto ----------
// Moita compacta de propósito: há uma por quadrado, e a sobra larga de cada uma seria pintada muitas vezes.
const TALO = { nervura: false, w: 1.15 };

function matoRalo(quantos: number): (t: Traco) => void {
  return (t) => {
    for (let i = 0; i < quantos; i++) {
      const [x, y] = [t.r() * 0.7 - 0.35, t.r() * 0.7 - 0.35];
      F['tufo']!(t, x, y, { k: 0.75 + t.r() * 0.4, cor: t.r() < 0.6 ? '#a9a56c' : '#96a068' });
    }
  };
}

function moita(lista: readonly (readonly [number, number, number, number])[]): (t: Traco) => void {
  return (t) => {
    for (const [x, y, k, tp] of [...lista].sort((a, b) => a[0] + a[1] - b[0] - b[1])) F['mato']!(t, x, y, { k, tp });
  };
}

// ---------- plantas ----------
const COVAS: readonly Pt[] = [
  [-0.22, -0.24],
  [0.24, -0.22],
  [-0.24, 0.2],
  [0.22, 0.24],
];
const ALTO = 0.09;
const TOM: Record<IdCultura, Cor> = { alface: '#b8cf86', cenoura: '#9dba78', milho: '#a9bd70' };

function planta(cultura: IdCultura, fase: FaseDaPlanta): (t: Traco) => void {
  return (t) => {
    COVAS.forEach(([x, y], i) => {
      const [X, Y] = P(x, y, ALTO);
      if (fase === 0) {
        t.forma([[X - 9, Y + 2], [X - 5, Y - 5], [X + 4, Y - 6], [X + 9, Y + 1], [X, Y + 5]], { cor: '#b98f6d', curva: true, w: 1.3 });
        t.mancha(elipse(X, Y - 3, 2.6, 1.8), '#f0dfae', CRU);
        return;
      }
      if (fase === 1) {
        const alto = cultura === 'milho' ? 24 : 17;
        for (const u of [-1, 1]) t.folha(X, Y, -Math.PI / 2 + u * 0.55, alto, 4.4, varia(TOM[cultura], t.r, 8), { k: u * 0.5, w: 1.2, nervura: false });
        if (cultura === 'milho') t.folha(X, Y, -Math.PI / 2, 27, 3.4, TOM.milho, { w: 1.2, nervura: false });
        return;
      }
      if (cultura === 'alface') F['alface']!(t, x, y, { z: ALTO, k: fase === 2 ? 0.62 : 0.98 });
      else if (cultura === 'cenoura') {
        if (fase === 2) F.rama(t, X, Y, 0.72, t.r);
        else F['cenoura']!(t, x, y, { z: ALTO, k: 1.05 });
      } else if (fase === 3) F['milho']!(t, x, y, { z: ALTO, k: 0.96, i });
      else peDeMilhoVerde(t, X, Y, i);
    });
  };
}

function peDeMilhoVerde(t: Traco, X: number, Y: number, i: number): void {
  const [H, s] = [58, i % 2 ? 1 : -1];
  t.forma([[X - 3, Y], [X - 2, Y - H], [X + 2, Y - H], [X + 3, Y]], { cor: '#b4c07c', r: 1, w: 1.5 });
  for (const [h, a, len] of [[0.15, s * 0.95, 30], [0.4, -s * 0.8, 32], [0.65, s * 0.7, 28], [0.9, -s * 0.45, 26], [0.98, s * 0.15, 24]] as const) {
    t.folha(X, Y - H * h, -Math.PI / 2 + a, len, 5.4, varia(a > 0 ? C['folha']! : C['folhaClara']!, t.r, 8), { k: a * 0.35, cai: 0.22, w: 1.25 });
  }
}

// ---------- tralha ----------
const TRALHA: Record<IdTralha, readonly [desenho: (t: Traco) => void, sombra: Pt[]]> = {
  lata: [(t) => { F['lata']!(t, -0.1, -0.12, {}); F['lata']!(t, 0.2, 0.12, { d: 1 }); }, util.sCil(0.05, 0, 0.24, 0.12)],
  pneu: [(t) => F['pneu']!(t, 0, 0), S['pneu']!(0, 0)],
  tabua: [(t) => F['tabuas']!(t, 0, 0), util.sCaixa(-0.4, -0.2, 0.8, 0.5, 0.06)],
  telha: [(t) => F['telhas']!(t, -0.05, -0.05), util.sCaixa(-0.35, -0.3, 0.7, 0.6, 0.05)],
  garrafa: [(t) => { F['garrafa']!(t, -0.12, -0.05, {}); F['garrafa']!(t, 0.22, 0.12, { d: 1 }); }, util.sCil(0.02, 0, 0.16, 0.25)],
  balde: [(t) => F['balde']!(t, 0, 0, {}), S['balde']!(0, 0)],
  caixote: [(t) => F['caixote']!(t, 0, 0), S['caixote']!(0, 0)],
  bota: [(t) => F['bota']!(t, 0, 0.05), util.sCil(0, 0.05, 0.13, 0.25)],
  arame: [arame, util.sCil(0, 0, 0.3, 0.08)],
  tijolo: [(t) => F['tijolos']!(t, -0.08, -0.05), util.sCaixa(-0.32, -0.2, 0.7, 0.45, 0.08)],
  panela: [panela, util.sCil(0, 0, 0.23, 0.2)],
  jornal: [(t) => { F['papel']!(t, -0.15, -0.1); F['papel']!(t, 0.2, 0.14); }, util.sCil(0, 0, 0.28, 0.06)],
  toco: [toco, util.sCil(0, 0, 0.29, 0.3)],
  pedra: [(t) => { F['pedra']!(t, -0.05, -0.08, { k: 2.1 }); F['pedra']!(t, 0.26, 0.14, { k: 1.1 }); }, util.sCil(0, 0, 0.27, 0.12)],
  roda: [(t) => F['roda']!(t, 0, 0), S['roda']!(0, 0)],
};

function arame(t: Traco): void {
  for (const [r, dy, w] of [[31, 0, 2.4], [26, -4, 2], [30, -7, 2], [23, -10, 1.8]] as const) {
    const anel = elipse(0, dy - 3, r, r * 0.5, 0.06);
    t.linha([...anel, anel[0]!], { w: w + 1.6 });
    t.linha([...anel, anel[0]!], { w: w - 0.2, cor: '#b7a79a' });
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const [x, y] = [Math.cos(a) * 30, Math.sin(a) * 15 - 5];
    t.linha([[x - 4, y - 5], [x + 4, y + 4]], { w: 1.7 });
    t.linha([[x + 4, y - 5], [x - 4, y + 4]], { w: 1.7 });
  }
}

function panela(t: Traco): void {
  const [cor, y] = ['#9db0b5', -2];
  t.forma([[24, y - 24], [58, y - 32], [59, y - 26], [26, y - 16]], { cor: '#5d5c63', r: 3, w: 2 });
  t.forma([[-25, y - 22], [25, y - 22], [22, y + 4], [12, y + 11], [-12, y + 11], [-22, y + 4]], {
    cor, r: 7, sombra: [[[4, y - 30], [30, y - 30], [30, y + 14], [8, y + 14]]],
    dentro: () => t.mancha(elipse(-10, y + 2, 9, 6), C['ferrugem']!, CRU),
  });
  t.forma(elipse(0, y - 22, 26, 11), { cor: '#cbd7d8', r: 0, w: 2 });
  t.forma(elipse(0, y - 21, 20, 7.5), { cor: '#6f6b6e', r: 0, w: 1.3 });
}

function toco(t: Traco): void {
  const cor = '#a98468';
  t.forma([[-29, -26], [29, -26], [28, -4], [42, 5], [26, 9], [12, 15], [-4, 11], [-20, 14], [-28, 5], [-43, 3], [-29, -6]], {
    cor, r: 4, sombra: [[[6, -30], [50, -30], [50, 20], [10, 20]]],
  });
  for (const x of [-16, -3, 10]) t.linha([[x, -12], [x + 2, 5]], { w: 1.2, falha: 0.05 });
  t.forma(elipse(0, -27, 29, 13), { cor: '#e0c39a', r: 0, w: 2 });
  for (const k of [0.68, 0.36]) t.linha(elipse(2, -27, 29 * k, 13 * k), { w: 1.2, cor: '#a98560' });
  t.linha([[2, -27], [18, -34]], { w: 1.3 });
  for (const u of [-0.5, 0.1, 0.6]) t.folha(-30, 4, -Math.PI / 2 + u, 24, 3.4, '#a0ad77', { k: u * 0.5, ...TALO });
}

// ---------- cenário ----------
const cx = CASA.x + CASA.w / 2;
const cy = CASA.y + CASA.d / 2;
const paraOCentroDaCasa = P(-cx, -cy);

function casinha(t: Traco): void {
  t.c.translate(...paraOCentroDaCasa);
  const uniao = t.uniao.bind(t);
  // A fumaça da prova vem junto com a casa; aqui ela é figura à parte.
  t.uniao = (lista, o) => {
    if (o?.cor !== '#fdf6e6') uniao(lista, o);
  };
  F['casa']!(t, 0, 0, {});
}

function fumaca(passo: number, de: number): (t: Traco) => void {
  // Boca da chaminé da casa da prova, contada do centro da casa.
  const [X, Y] = P(CASA.x + 0.7 - cx, CASA.y + CASA.d / 2 - 0.13 - cy, 2.6 + 0.46);
  return (t) => {
    const bolas: Pt[][] = [];
    for (let i = 0; i < 4; i++) {
      const k = (i + passo / de) / 4; // cada bola sobe até o lugar da próxima: o ciclo não dá salto
      const r = 15 * Math.sin(Math.PI * Math.min(1, 0.18 + k * 0.82)) + 1;
      bolas.push(elipse(X + 5 + 44 * k * k + 4 * Math.sin(k * 9), Y - 12 - 74 * k, r, r * 0.85));
    }
    t.uniao(bolas, { cor: '#fdf6e6', w: 1.6, traco: '#c5b19d', r: 0, trem: 0.4 });
  };
}

function cerca(ao: 'x' | 'y', k: number): (t: Traco) => void {
  const ponta = (a: number): Pt => (ao === 'x' ? [a, 0] : [0, a]);
  return (t) => {
    F['cercaTramo']!(t, ...ponta(-0.5), { b: ponta(0.5), velha: true, k, frente: ao });
    F['mourao']!(t, ...ponta(-0.5), { velha: true, k });
  };
}

function porteira(t: Traco): void {
  F['mouraoPorteira']!(t, 0, -1, {});
  const tabua = (z: number, cai = 0): void => {
    const [A, B] = [P(0, -0.9, z), P(0, 0.9, z - cai)];
    t.forma([[A[0], A[1] - 5], [B[0], B[1] - 5], [B[0], B[1] + 5], [A[0], A[1] + 5]], { cor: '#c99f73', r: 1.5, w: 2 });
  };
  tabua(0.2, -0.5);
  for (const z of [0.18, 0.44, 0.72]) tabua(z);
  F['mouraoPorteira']!(t, 0, 1, {});
}

function placa(t: Traco): void {
  t.forma([[-5, 2], [-4, -50], [5, -50], [6, 2], [0, 5]], { cor: '#b9a184', r: 1.5, sombra: [[[1, 8], [2, -52], [12, -52], [12, 8]]], curvaS: false });
  t.forma([[-63, -86], [58, -92], [64, -91], [66, -50], [60, -46], [-60, -40], [-65, -44]], {
    cor: '#f3e4c6', r: 3,
    dentro: () => {
      t.mancha([[-70, -50], [70, -56], [70, -38], [-70, -36]], '#e2cda6', CRU);
      t.linha([[-60, -74], [-22, -77]], { w: 1, cor: '#d2b98e' });
      t.linha([[30, -56], [60, -58]], { w: 1, cor: '#c3a878' });
    },
  });
  for (const [x, y] of [[-56, -79], [57, -84], [-55, -48], [57, -54]] as const) t.mancha(elipse(x, y, 2, 2), C['traco']!, CRU);
  for (const u of [-0.7, -0.1, 0.5]) t.folha(-6, 4, -Math.PI / 2 + u, 26, 3.6, '#b9ba83', { k: u * 0.5, ...TALO });
}

function galinha(lado: 1 | -1, quadro: number, ciscando = false): (t: Traco) => void {
  return (t) => {
    // A da prova olha para a esquerda: para a direita, é o espelho dela. O passo é um balanço curto.
    t.c.scale(-lado, 1);
    if (quadro % 2) t.c.rotate(ciscando ? -0.3 : -0.07);
    F['galinha']!(t, 0, 0, { v: 1 });
  };
}

function desenhos(): Partial<Record<NomeDaFigura, Desenho>> {
  const lista: Partial<Record<NomeDaFigura, Desenho>> = {
    'terra/limpo': { caixa: [-70, -44, 70, 44], quadros: [0, 1, 2, 3].map(limpo) },
    'terra/preparado': { caixa: [-70, -48, 70, 44], quadros: [terra(false)] },
    'terra/molhado': { caixa: [-70, -48, 70, 44], quadros: [terra(true)] },
    'terra/mato': {
      caixa: [-110, -120, 110, 60],
      quadros: [
        matoRalo(2),
        matoRalo(4),
        moita([[0.05, 0.05, 0.6, 0]]),
        moita([[0, 0.05, 0.75, 1]]),
        moita([[0, 0.05, 0.9, 2]]),
        moita([[-0.1, -0.06, 0.85, 0], [0.13, 0.12, 0.6, 3]]),
        moita([[0, 0, 1.08, 1]]),
        moita([[-0.06, -0.08, 1.1, 2], [0.12, 0.14, 0.72, 0]]),
      ],
      sombra: (i) => (i < 2 ? [] : util.circ(0.1, -0.03, 0.2 + i * 0.02)),
    },
    'cenario/cercaX': { caixa: [-60, -80, 60, 50], quadros: [1, 4, 6, 9].map((k) => cerca('x', k)), sombra: S['mourao']!(-0.5, 0) },
    'cenario/cercaY': { caixa: [-60, -80, 60, 50], quadros: [2, 5, 7, 8].map((k) => cerca('y', k)), sombra: S['mourao']!(0, -0.5) },
    'cenario/porteira': { caixa: [-100, -140, 100, 60], quadros: [porteira], sombra: util.sCaixa(-0.05, -1, 0.1, 2, 0.5) },
    'cenario/casinha': {
      caixa: [-260, -330, 280, 150],
      quadros: [casinha],
      sombra: S['casa']!(0, 0).map(([x, y]): Pt => [x + paraOCentroDaCasa[0], y + paraOCentroDaCasa[1]]),
    },
    'cenario/placa': { caixa: [-80, -110, 80, 20], quadros: [placa], sombra: util.sCaixa(-0.04, -0.04, 0.08, 0.08, 1) },
    'cenario/fumaca': { caixa: [-260, -420, 280, 0], quadros: Array.from({ length: 8 }, (_, i) => fumaca(i, 8)), msPorQuadro: 170 },
    'movel/caminhonete': {
      caixa: [-190, -150, 190, 130],
      quadros: [(t) => F['caminhonete']!(t, -1.42, -0.62)],
      sombra: S['caminhonete']!(-1.42, -0.62),
      movel: true,
    },
  };
  for (const cultura of CULTURAS) {
    for (const fase of FASES) {
      lista[`planta/${cultura}/${fase}`] = {
        caixa: [-90, -170, 90, 50],
        quadros: [planta(cultura, fase)],
        ...(fase > 1 && { sombra: util.sCaixa(-0.34, -0.34, 0.68, 0.68, cultura === 'milho' ? 0.35 : 0.12) }),
      };
    }
  }
  for (const [tipo, [desenho, forma]] of Object.entries(TRALHA)) {
    lista[`tralha/${tipo as IdTralha}`] = { caixa: [-100, -110, 100, 60], quadros: [desenho], sombra: forma };
  }
  for (const f of FERRAMENTAS) {
    lista[`mao/${f}`] = { caixa: [-110, -230, 220, 90], quadros: [(t) => desenharMao(prova, t, f)] };
  }
  return lista;
}

/** Desenha as que faltam e devolve no mesmo formato da arte de verdade, com a folha já pronta. */
export function desenharProvisorias(faltam: readonly NomeDaFigura[]): { indice: IndiceDeFiguras; tela: HTMLCanvasElement } {
  const DOBRO = 2; // como na exportação do ESTILO.md
  const folhas = new Empacotador();
  const todos = desenhos();
  const prontos: { nome: NomeDaFigura; desenho: Desenho; quadros: { corpo: PedacoGuardado; sombra: PedacoGuardado | null }[] }[] = [];

  for (const nome of faltam) {
    if (nome === 'movel/galinha') continue; // abaixo, porque tem sequências
    const desenho = todos[nome];
    if (!desenho) continue;
    prontos.push({
      nome,
      desenho,
      quadros: desenho.quadros.map((desenhar, i) => {
        const pontos = typeof desenho.sombra === 'function' ? desenho.sombra(i) : desenho.sombra;
        return { corpo: guardar(folhas, desenho.caixa, DOBRO, desenhar, i), sombra: pontos?.length ? guardarSombra(folhas, pontos, DOBRO) : null };
      }),
    });
  }
  const passos = faltam.includes('movel/galinha')
    ? {
        SE: [0, 1].map((q) => guardar(folhas, [-60, -70, 60, 30], DOBRO, galinha(1, q), 1)),
        SO: [0, 1].map((q) => guardar(folhas, [-60, -70, 60, 30], DOBRO, galinha(-1, q), 1)),
        ciscaSE: [0, 1].map((q) => guardar(folhas, [-60, -70, 60, 30], DOBRO, galinha(1, q, true), 1)),
        ciscaSO: [0, 1].map((q) => guardar(folhas, [-60, -70, 60, 30], DOBRO, galinha(-1, q, true), 1)),
        sombra: guardarSombra(folhas, S['galinha']!(0, 0), DOBRO),
      }
    : null;

  const { tela, lugar } = folhas.fechar();
  const recorte = (p: PedacoGuardado): Recorte => {
    const l = lugar(p.id);
    return { x: l.x, y: l.y, largura: l.largura, altura: l.altura, apoio: p.apoio };
  };
  const quadro = (corpo: PedacoGuardado, s: PedacoGuardado | null): Quadro => ({ ...recorte(corpo), ...(s && { sombra: recorte(s) }) });

  const figuras: Partial<Record<NomeDaFigura, Figura>> = {};
  for (const { nome, desenho, quadros } of prontos) {
    const lista = quadros.map((q) => quadro(q.corpo, q.sombra));
    if (desenho.movel) {
      figuras[nome] = { modo: 'movel', folha: 0, sequencias: { parada: { msPorQuadro: 1000, direcoes: { SE: lista, SO: lista, NO: lista, NE: lista } } } };
    } else if (desenho.msPorQuadro) {
      figuras[nome] = { modo: 'animada', folha: 0, msPorQuadro: desenho.msPorQuadro, quadros: lista };
    } else figuras[nome] = { modo: lista.length > 1 ? 'variada' : 'parada', folha: 0, quadros: lista };
  }
  if (passos) {
    const lados = (se: PedacoGuardado[], so: PedacoGuardado[]) => {
      const [direita, esquerda] = [se.map((q) => quadro(q, passos.sombra)), so.map((q) => quadro(q, passos.sombra))];
      return { SE: direita, NE: direita, SO: esquerda, NO: esquerda };
    };
    figuras['movel/galinha'] = {
      modo: 'movel',
      folha: 0,
      sequencias: {
        parada: { msPorQuadro: 1000, direcoes: lados([passos.SE[0]!], [passos.SO[0]!]) },
        andando: { msPorQuadro: 180, direcoes: lados(passos.SE, passos.SO) },
        ciscando: { msPorQuadro: 320, direcoes: lados(passos.ciscaSE, passos.ciscaSO) },
      },
    };
  }
  const folha: Folha = {
    arquivo: 'provisoria',
    largura: tela.width,
    altura: tela.height,
    pixelsPorQuadrado: LARGURA_DO_QUADRADO * DOBRO,
  };
  return { indice: { formato: 1, folhas: [folha], figuras }, tela };
}

interface PedacoGuardado {
  readonly id: number;
  readonly apoio: { readonly x: number; readonly y: number };
}

function guardar(
  folhas: Empacotador,
  [esquerda, cima, direita, baixo]: Desenho['caixa'],
  escala: number,
  desenhar: (t: Traco) => void,
  semente: number,
): PedacoGuardado {
  return folhas.guardar(esquerda, cima, direita, baixo, escala, (c) => desenhar(new prova.Traco(c, 3 + semente * 7)));
}

function guardarSombra(folhas: Empacotador, pontos: Pt[], escala: number): PedacoGuardado {
  const xs = pontos.map((p) => p[0]);
  const ys = pontos.map((p) => p[1]);
  return folhas.guardar(Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2, escala, (c) => {
    c.fillStyle = '#6d5a78'; // a cor da sombra no ESTILO.md; o mapa só a deixa transparente
    c.beginPath();
    pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
  });
}
