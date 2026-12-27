import { sortear, type NomeDaSequencia, type Ponto, type SituacaoDaGalinha } from '../contratos';

/** Quintal das galinhas: na frente do ninho e do comedouro, longe da parede. */
export const QUINTAL = { x: 5.2, y: 6.1, largura: 5.2, altura: 1.65 }; // abaixo de y = 7,8: a traseira da caminhonete varre ali
/** Quantas se desenham ao mesmo tempo. A fazenda pode ter mais: o galinheiro diz o total. */
export const GALINHAS = 12;

/** Os três lugares em que se bica DENTRO do comedouro, e para onde a galinha olha em cada um. */
const NO_COMEDOURO: readonly { lugar: Ponto; anda: Ponto }[] = [
  { lugar: { x: 8.4, y: 5.55 }, anda: { x: 1, y: 0 } },
  { lugar: { x: 9.45, y: 6.45 }, anda: { x: 0, y: -1 } },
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
  if (situacao === 'comendo') return { ...NO_COMEDOURO[galinha % NO_COMEDOURO.length]!, sequencia: 'comendo' };
  // Com fome, murcha e parada perto do comedouro vazio.
  if (situacao === 'comFome') {
    return { lugar: { x: 8.35 - (galinha % 4) * 0.75, y: 5.75 + Math.floor(galinha / 4) * 0.6 }, anda: { x: 1, y: 0 }, sequencia: 'comFome' };
  }
  const tempo = ms / TURNO_MS + galinha * 0.37;
  const turno = Math.floor(tempo);
  const parte = tempo - turno;
  const parada = (n: number): Ponto => ({
    x: QUINTAL.x + sortear(77, galinha, n, 0) * QUINTAL.largura,
    y: QUINTAL.y + ((galinha + sortear(77, galinha, n, 1)) / GALINHAS) * QUINTAL.altura, // cada uma na sua faixa: não se atropelam
  });
  const [de, ate] = [parada(turno), parada(turno + 1)];
  const k = Math.min(1, parte / ANDANDO);
  return {
    lugar: { x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k },
    sequencia: parte < ANDANDO ? 'andando' : sortear(77, galinha, turno, 2) < 0.7 ? 'ciscando' : 'parada',
    anda: { x: ate.x - de.x, y: ate.y - de.y },
  };
}
