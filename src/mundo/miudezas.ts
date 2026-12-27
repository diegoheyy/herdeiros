import { ALTURA_DO_QUADRADO as A, LARGURA_DO_QUADRADO as L } from '../contratos';
import { Empacotador } from './empacotador';

/**
 * Coisas miúdas que são do mapa e não da arte: farelo que pula, marca do quadrado, algarismo da
 * placa. São formas simples, desenhadas uma vez ao abrir. O que é figura de verdade
 * vem de `public/figuras/`.
 */
const TRACO = '#4a342a';
const DOBRO = 2;

export const ALGARISMOS = '0123456789.,milbtr+' as const;
const MIUDEZAS = ['vazio', 'alvo', 'brilho', 'folhinha', 'talo', 'torrao', 'semente', 'gota', 'moeda', 'poeira', 'rastro', 'foice', 'quintal1', 'quintal2', 'meu', 'colher', 'faisca', 'ovoPronto', 'arrumar', 'semSalario', 'nuvem', 'anel0', 'anel1', 'anel2', 'anel3', 'anel4', 'anel5', 'anel6', 'anel7', 'anel8', 'anel9', 'anel10', 'anel11'] as const;
export type NomeDaMiudeza = (typeof MIUDEZAS)[number] | `letra/${string}`;

export interface Miudeza {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
  readonly apoio: { readonly x: number; readonly y: number };
}

type Desenha = (c: CanvasRenderingContext2D) => void;

function anel(passo: number): [[number, number, number, number], Desenha] {
  return [
    [-27, -27, 27, 27],
    (c) => {
      c.beginPath();
      c.arc(0, 0, 23, 0, Math.PI * 2);
      tracar(c, '#fbf5e8', 4);
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + ((passo + 0.6) / 12) * Math.PI * 2);
      c.closePath();
      tracar(c, '#7fa35a', 0);
    },
  ];
}

function tracar(c: CanvasRenderingContext2D, cor: string, w = 1.6, traco = TRACO): void {
  c.fillStyle = cor;
  c.fill();
  if (w === 0) return;
  c.strokeStyle = traco;
  c.lineWidth = w;
  c.lineJoin = c.lineCap = 'round';
  c.stroke();
}

function losango(c: CanvasRenderingContext2D, recuo: number): void {
  c.beginPath();
  c.moveTo(0, -A / 2 + recuo / 2);
  c.lineTo(L / 2 - recuo, 0);
  c.lineTo(0, A / 2 - recuo / 2);
  c.lineTo(-L / 2 + recuo, 0);
  c.closePath();
}

function gotaDe(c: CanvasRenderingContext2D, larga: number, alta: number): void {
  c.beginPath();
  c.moveTo(0, -alta);
  c.bezierCurveTo(larga, -alta * 0.2, larga, alta * 0.55, 0, alta * 0.55);
  c.bezierCurveTo(-larga, alta * 0.55, -larga, -alta * 0.2, 0, -alta);
}

function folhaDe(c: CanvasRenderingContext2D, larga: number, comprida: number): void {
  c.beginPath();
  c.moveTo(-comprida, 0);
  c.quadraticCurveTo(0, -larga * 2, comprida, 0);
  c.quadraticCurveTo(0, larga * 2, -comprida, 0);
}

/**
 * A foice na luva, para quando a folha da arte não baixa. O dedo do jogador é a origem: a lâmina fica em volta dele, e a
 * mão acima e à direita, para não ser tapada.
 */
function foice(c: CanvasRenderingContext2D): void {
  c.lineJoin = c.lineCap = 'round';
  // Cabo, por trás dos dedos.
  for (const [cor, w] of [[TRACO, 15], ['#c8a076', 10]] as const) {
    c.beginPath();
    c.moveTo(24, -38);
    c.lineTo(66, -106);
    c.strokeStyle = cor;
    c.lineWidth = w;
    c.stroke();
  }
  // Lâmina: fio claro por dentro da curva.
  c.beginPath();
  c.moveTo(34, -46);
  c.bezierCurveTo(2, -88, -80, -66, -74, 18);
  c.bezierCurveTo(-58, -30, -18, -48, 20, -28);
  c.closePath();
  tracar(c, '#b4bfc2', 2.6);
  c.beginPath();
  c.moveTo(16, -33);
  c.bezierCurveTo(-18, -50, -54, -36, -69, 0);
  c.strokeStyle = '#eef2ee';
  c.lineWidth = 4;
  c.stroke();
  // Punho azul, palma, três dedos por cima do cabo e o polegar.
  c.save();
  c.translate(48, -76);
  c.rotate(0.55);
  c.beginPath();
  c.roundRect(24, -19, 23, 38, 6);
  tracar(c, '#9bb9c2', 2.6);
  c.beginPath();
  c.roundRect(-16, -27, 45, 54, 21);
  tracar(c, '#fbf1da', 2.6);
  for (const y of [-24, -7, 10]) {
    c.beginPath();
    c.roundRect(-25, y, 33, 16.5, 8);
    tracar(c, '#fbf1da', 2.2);
  }
  c.beginPath();
  c.moveTo(-8, 25);
  c.quadraticCurveTo(14, 24, 25, 12);
  c.strokeStyle = '#dccdb8';
  c.lineWidth = 5;
  c.stroke();
  c.restore();
}

/** Gramado do quintal: verde mais fechado, com tufos de grama e uma pedrinha. */
function quintal(tufos: readonly (readonly [number, number])[], pedra: readonly [number, number]): readonly [readonly [number, number, number, number], Desenha] {
  return [
    [-L / 2 - 2, -A / 2 - 1, L / 2 + 2, A / 2 + 1],
    (c) => {
      losango(c, -3);
      c.fillStyle = '#b9c795';
      c.fill();
      c.strokeStyle = '#8a9a66';
      c.lineWidth = 2;
      c.lineCap = 'round';
      for (const [x, y] of tufos) {
        for (const lado of [-1, 0, 1]) {
          c.beginPath();
          c.moveTo(x + lado * 3, y);
          c.lineTo(x + lado * 6, y - (lado ? 6 : 9));
          c.stroke();
        }
      }
      c.beginPath();
      c.ellipse(pedra[0], pedra[1], 4, 2.6, 0, 0, Math.PI * 2);
      tracar(c, '#e9e1c8', 1.2, '#8a9a66');
    },
  ];
}

/** Balão de aviso, com a ponta no apoio. */
function balao(dentro: Desenha): readonly [readonly [number, number, number, number], Desenha] {
  return [
    [-28, -60, 28, 4],
    (c) => {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-8, -10);
      c.arc(0, -30, 23, Math.PI * 0.62, Math.PI * 2.38);
      c.lineTo(8, -10);
      c.closePath();
      tracar(c, '#fff3c4', 3);
      dentro(c);
    },
  ];
}

const DESENHOS: Record<(typeof MIUDEZAS)[number], readonly [caixa: readonly [number, number, number, number], desenha: Desenha]> = {
  vazio: [[-1, -1, 1, 1], () => {}],
  alvo: [
    [-L / 2, -A / 2, L / 2, A / 2],
    (c) => {
      c.lineJoin = 'round';
      losango(c, 9);
      c.fillStyle = '#fff6da55';
      c.fill();
      c.strokeStyle = '#7a5a43aa';
      c.lineWidth = 5.5;
      c.stroke();
      c.strokeStyle = '#fffaf0';
      c.lineWidth = 3;
      c.stroke();
    },
  ],
  quintal1: quintal([[-22, -4], [18, 9], [4, -16]], [30, -6]),
  quintal2: quintal([[-6, 12], [26, -2], [-30, 2]], [-8, -10]),
  /** A borda leve da terra que é do jogador. */
  meu: [
    [-L / 2, -A / 2, L / 2, A / 2],
    (c) => {
      losango(c, 3);
      c.lineJoin = 'round';
      c.strokeStyle = '#7a5a4366';
      c.lineWidth = 2;
      c.stroke();
    },
  ],
  colher: balao((c) => {
    // O cesto.
    c.beginPath();
    c.arc(0, -36, 9, Math.PI, 0);
    c.strokeStyle = TRACO;
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.moveTo(-14, -36);
    c.lineTo(14, -36);
    c.lineTo(9, -20);
    c.lineTo(-9, -20);
    c.closePath();
    tracar(c, '#c8a076', 2.4);
  }),
  ovoPronto: balao((c) => {
    c.beginPath();
    c.ellipse(0, -31, 10, 13, 0, 0, Math.PI * 2);
    tracar(c, '#ffffff', 2.4);
  }),
  faisca: [
    [-16, -16, 16, 16],
    (c) => {
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const [a, r] = [(i * Math.PI) / 4, i % 2 ? 4 : 14];
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      tracar(c, '#ffe27a', 1.8);
    },
  ],
  /** Ajudante parado sem moeda para receber. */
  semSalario: [
    [-84, -66, 84, 4],
    (c) => {
      c.beginPath();
      c.roundRect(-80, -62, 160, 46, 16);
      tracar(c, '#fbd9c9', 3);
      c.beginPath();
      c.moveTo(-9, -17);
      c.lineTo(0, -2);
      c.lineTo(9, -17);
      tracar(c, '#fbd9c9', 3);
      c.beginPath();
      c.arc(-58, -39, 14, 0, Math.PI * 2);
      tracar(c, '#f2c14e', 3);
      c.fillStyle = TRACO;
      c.font = "700 22px 'Trebuchet MS', Arial, sans-serif";
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Sem salário', 16, -38);
    },
  ],
  /** "Arrumar", com um martelo. */
  arrumar: [
    [-80, -66, 80, 4],
    (c) => {
      c.beginPath();
      c.roundRect(-76, -62, 152, 46, 16);
      tracar(c, '#ffe9a3', 3);
      c.beginPath();
      c.moveTo(-10, -17);
      c.lineTo(0, -2);
      c.lineTo(10, -17);
      tracar(c, '#ffe9a3', 3);
      c.save();
      c.translate(-52, -39);
      c.rotate(-0.6);
      c.beginPath();
      c.roundRect(-3, -6, 6, 26, 2);
      tracar(c, '#c8a076', 2);
      c.beginPath();
      c.roundRect(-13, -14, 26, 11, 3);
      tracar(c, '#b4bfc2', 2);
      c.restore();
      c.font = '800 24px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillStyle = TRACO;
      c.fillText('Arrumar', 18, -31);
    },
  ],
  /** O relógio do que leva tempo: enche em doze passos. */
  anel0: anel(0),
  anel1: anel(1),
  anel2: anel(2),
  anel3: anel(3),
  anel4: anel(4),
  anel5: anel(5),
  anel6: anel(6),
  anel7: anel(7),
  anel8: anel(8),
  anel9: anel(9),
  anel10: anel(10),
  anel11: anel(11),
  /** Um floco de fumaça de obra. */
  nuvem: [
    [-44, -34, 44, 32],
    (c) => {
      for (const [cor, sobra] of [['#b3a590', 2.5], ['#f4eee0', 0]] as const) {
        c.fillStyle = cor;
        for (const [x, y, r] of [[-20, 6, 20], [0, -8, 25], [22, 4, 19], [2, 10, 20]] as const) {
          c.beginPath();
          c.arc(x, y, r + sobra, 0, Math.PI * 2);
          c.fill();
        }
      }
    },
  ],
  brilho: [
    [-L / 2 - 4, -A / 2 - 4, L / 2 + 4, A / 2 + 4],
    (c) => {
      losango(c, 2);
      tracar(c, '#fffbe6', 0);
    },
  ],
  folhinha: [[-16, -10, 16, 10], (c) => (folhaDe(c, 5, 11), tracar(c, '#aebb78', 1.4))],
  talo: [[-20, -8, 20, 8], (c) => (folhaDe(c, 2.6, 15), tracar(c, '#d2c188', 1.3))],
  torrao: [
    [-12, -10, 12, 10],
    (c) => {
      c.beginPath();
      c.ellipse(0, 0, 7.5, 6, 0.3, 0, Math.PI * 2);
      tracar(c, '#a37c5c', 1.6);
    },
  ],
  semente: [
    [-8, -8, 8, 8],
    (c) => {
      c.beginPath();
      c.ellipse(0, 0, 5, 3.6, 0.5, 0, Math.PI * 2);
      tracar(c, '#f0d79a', 1.4);
    },
  ],
  gota: [[-9, -14, 9, 10], (c) => (gotaDe(c, 6, 11), tracar(c, '#a9cfdb', 1.4, '#5f8794'))],
  poeira: [
    [-16, -14, 16, 14],
    (c) => {
      c.beginPath();
      c.ellipse(0, 0, 13, 10.5, 0, 0, Math.PI * 2);
      tracar(c, '#f6ecd6', 1.4, '#c9b48f');
    },
  ],
  /** O risco claro que a lâmina deixa no ar. */
  rastro: [
    [-66, -30, 66, 16],
    (c) => {
      c.beginPath();
      c.moveTo(-62, 8);
      c.quadraticCurveTo(0, -46, 62, 8);
      c.quadraticCurveTo(0, -22, -62, 8);
      tracar(c, '#fffdf0', 0);
    },
  ],
  foice: [[-84, -124, 104, 26], foice],
  moeda: [
    [-18, -18, 18, 18],
    (c) => {
      c.beginPath();
      c.arc(0, 0, 14, 0, Math.PI * 2);
      tracar(c, '#efc65f', 2.4);
      c.beginPath();
      c.arc(0, 0, 8.5, 0, Math.PI * 2);
      tracar(c, '#f9e08c', 1.3, '#b98a3f');
    },
  ],
};

const FONTE = '800 30px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function desenharMiudezas(): { tela: HTMLCanvasElement; miudezas: ReadonlyMap<NomeDaMiudeza, Miudeza> } {
  const folha = new Empacotador(1024);
  const guardados = new Map<NomeDaMiudeza, ReturnType<Empacotador['guardar']>>();
  for (const nome of MIUDEZAS) guardados.set(nome, folha.guardar(...DESENHOS[nome][0], DOBRO, DESENHOS[nome][1]));
  for (const letra of ALGARISMOS) {
    guardados.set(
      `letra/${letra}`,
      folha.guardar(-18, -30, 18, 12, DOBRO, (c) => {
        c.font = FONTE;
        c.textAlign = 'center';
        c.fillStyle = TRACO;
        c.fillText(letra, 0, 0);
      }),
    );
  }
  const { tela, lugar } = folha.fechar();
  return { tela, miudezas: new Map([...guardados].map(([nome, { id, apoio }]) => [nome, { ...lugar(id), apoio }])) };
}

export const PIXELS_POR_QUADRADO = L * DOBRO;

/** 950 → "950", 12345 → "12.345", 1234567 → "1,2 mi". Cabe na placa. */
export function precoCurto(moedas: number): string {
  if (moedas < 100_000) return String(Math.round(moedas)).replace(/\B(?=(\d{3})+$)/g, '.');
  for (const [valor, nome] of [[1e12, 'tri'], [1e9, 'bi'], [1e6, 'mi'], [1e3, 'mil']] as const) {
    if (moedas < valor) continue;
    if (moedas >= 1e15) break;
    const n = moedas / valor;
    // Para baixo: a placa nunca mostra mais do que custa por arredondar "999,99 mil" para "1000 mil".
    return `${(n < 100 ? Math.floor(n * 10) / 10 : Math.floor(n)).toString().replace('.', ',')} ${nome}`;
  }
  return '999+ tri';
}
