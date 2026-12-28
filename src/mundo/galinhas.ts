import { DO_GALINHEIRO, aqui } from './arrumacao';
import { sortear, type NomeDaSequencia, type Ponto, type SituacaoDaGalinha } from '../contratos';

/** O terreiro das galinhas: na frente do ninho e do cocho, contado do galinheiro. */
const TERREIRO = DO_GALINHEIRO.terreiro;
/** Quantas se desenham ao mesmo tempo. A fazenda pode ter mais: o galinheiro diz o total. */
export const GALINHAS = 12;

/**
 * Cada galinha só anda no seu canto do terreiro, com uma folga até o do lado: nunca passam uma por cima da outra,
 * nem por baixo do ninho, do cocho ou do galinheiro. As primeiras ficam com os cantos do meio.
 */
const COLUNAS = 6;
const CANTOS = [2, 3, 8, 9, 1, 4, 7, 10, 0, 5, 6, 11];
const [LARGO, ALTO, FOLGA_X, FOLGA_Y] = [TERREIRO.largura / COLUNAS, TERREIRO.altura / 2, 0.2, 0.12];

function noCanto(galinha: number, u: number, v: number): Ponto {
  const canto = CANTOS[galinha % GALINHAS]!;
  return {
    x: aqui.galinheiro.x + TERREIRO.x + (canto % COLUNAS) * LARGO + FOLGA_X + u * (LARGO - 2 * FOLGA_X),
    y: aqui.galinheiro.y + TERREIRO.y + Math.floor(canto / COLUNAS) * ALTO + FOLGA_Y + v * (ALTO - 2 * FOLGA_Y),
  };
}

/** Os três lugares em que se bica DENTRO do comedouro, contados dele, e para onde a galinha olha em cada um. */
const NO_COMEDOURO: readonly { lugar: Ponto; anda: Ponto }[] = [
  { lugar: { x: -1.1, y: -0.05 }, anda: { x: 1, y: 0 } },
  { lugar: { x: -0.05, y: 0.55 }, anda: { x: 0, y: -1 } },
  { lugar: { x: 0.85, y: -0.3 }, anda: { x: -1, y: 0 } },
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
    const no = NO_COMEDOURO[galinha];
    const { x, y } = aqui.galinheiro;
    return no ? { lugar: { x: x + DO_GALINHEIRO.cocho.x + no.lugar.x, y: y + DO_GALINHEIRO.cocho.y + no.lugar.y }, anda: no.anda, sequencia: 'comendo' } : { lugar: noCanto(galinha, 0.5, 0.5), anda: { x: 1, y: 0 }, sequencia: 'comendo' };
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
