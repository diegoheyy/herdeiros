import { ALTURA_DO_QUADRADO as A, LARGURA_DO_QUADRADO as L } from '../contratos';
import { Empacotador } from './empacotador';

/**
 * Coisas miúdas que são do mapa e não da arte: farelo que pula, marca do quadrado, algarismo da
 * placa, mancha do campo. São formas simples, desenhadas uma vez ao abrir. O que é figura de verdade
 * vem de `public/figuras/`.
 */
const TRACO = '#4a342a';
const DOBRO = 2;

export const ALGARISMOS = '0123456789.,milbtr+' as const;
const MIUDEZAS = ['vazio', 'alvo', 'mancha', 'brilho', 'folhinha', 'talo', 'torrao', 'semente', 'gota', 'moeda', 'capim'] as const;
export type NomeDaMiudeza = (typeof MIUDEZAS)[number] | `letra/${string}`;

export interface Miudeza {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
  readonly apoio: { readonly x: number; readonly y: number };
}

type Desenha = (c: CanvasRenderingContext2D) => void;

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
  mancha: [
    [-104, -44, 104, 44],
    (c) => {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5);
        c.lineTo(Math.cos(a) * 90 * k, Math.sin(a) * 36 * k);
      }
      tracar(c, '#ffffff', 0);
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
  capim: [
    [-20, -20, 20, 4],
    (c) => {
      c.strokeStyle = '#b7ad78';
      c.lineWidth = 1.7;
      c.lineCap = 'round';
      for (const u of [-0.8, -0.3, 0.3, 0.8]) {
        c.beginPath();
        c.moveTo(u * 5, 0);
        c.quadraticCurveTo(u * 8, -7, u * 13, -13 + Math.abs(u) * 4);
        c.stroke();
      }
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
