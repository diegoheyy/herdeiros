import { sortear, type NomeDaSequencia, type Ponto, type SituacaoDaGalinha } from '../contratos';

/** Quintal das galinhas: na frente do ninho e do cocho, e longe de onde a traseira da caminhonete varre. */
export const QUINTAL = { x: 4.4, y: 6.35, largura: 5.9, altura: 1.45 };
/** Quantas se desenham ao mesmo tempo. A fazenda pode ter mais: o galinheiro diz o total. */
export const GALINHAS = 12;

/**
 * Cada galinha só anda no seu canto do quintal, com uma folga até o do lado: nunca passam uma por cima da outra,
 * nem por baixo do ninho, do cocho ou do galinheiro. As primeiras ficam com os cantos do meio.
 */
const COLUNAS = 6;
const CANTOS = [2, 3, 8, 9, 1, 4, 7, 10, 0, 5, 6, 11];
const [LARGO, ALTO, FOLGA_X, FOLGA_Y] = [QUINTAL.largura / COLUNAS, QUINTAL.altura / 2, 0.2, 0.12];

function noCanto(galinha: number, u: number, v: number): Ponto {
  const canto = CANTOS[galinha % GALINHAS]!;
  return {
    x: QUINTAL.x + (canto % COLUNAS) * LARGO + FOLGA_X + u * (LARGO - 2 * FOLGA_X),
    y: QUINTAL.y + Math.floor(canto / COLUNAS) * ALTO + FOLGA_Y + v * (ALTO - 2 * FOLGA_Y),
  };
}

/** Os três lugares em que se bica DENTRO do comedouro, e para onde a galinha olha em cada um. */
const NO_COMEDOURO: readonly { lugar: Ponto; anda: Ponto }[] = [
  { lugar: { x: 8.4, y: 5.55 }, anda: { x: 1, y: 0 } },
  { lugar: { x: 9.45, y: 6.15 }, anda: { x: 0, y: -1 } },
  { lugar: { x: 10.35, y: 5.3 }, anda: { x: -1, y: 0 } },
];

/** Cada galinha tem uma vida em turnos de 6 s: anda até um lugar, cisca um pouco e escolhe outro. */
const TURNO_MS = 6000;
const ANDANDO = 0.45;

export interface OndeAndaAGalinha {
  readonly lugar: Ponto;
  readonly sequencia: NomeDaSequencia;
  readonly anda: Ponto;
}

export function ondeAnda(galinha: number, ms: number, situacao: SituacaoDaGalinha | 'comendo' = 'chocando'): OndeAndaAGalinha {
  // No cocho cabem três; as outras bicam o chão, cada uma no seu canto.
  if (situacao === 'comendo') {
    return galinha < NO_COMEDOURO.length ? { ...NO_COMEDOURO[galinha]!, sequencia: 'comendo' } : { lugar: noCanto(galinha, 0.5, 0.5), anda: { x: 1, y: 0 }, sequencia: 'comendo' };
  }
  // Com fome, murcha e parada, virada para o cocho vazio.
  if (situacao === 'comFome') return { lugar: noCanto(galinha, 0.5, 0.5), anda: { x: 1, y: 0 }, sequencia: 'comFome' };
  const tempo = ms / TURNO_MS + galinha * 0.37;
  const turno = Math.floor(tempo);
  const parte = tempo - turno;
  const parada = (n: number): Ponto => noCanto(galinha, sortear(77, galinha, n, 0), sortear(77, galinha, n, 1));
  const [de, ate] = [parada(turno), parada(turno + 1)];
  const k = Math.min(1, parte / ANDANDO);
  return {
    lugar: { x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k },
    sequencia: parte < ANDANDO ? 'andando' : sortear(77, galinha, turno, 2) < 0.7 ? 'ciscando' : 'parada',
    anda: { x: ate.x - de.x, y: ate.y - de.y },
  };
}
