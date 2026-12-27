import { sortear, type NomeDaSequencia, type Ponto } from '../contratos';

/** Quintal das galinhas: atrás da caminhonete, longe da parede. */
export const QUINTAL = { x: 5.4, y: 4.4, largura: 5, altura: 3.4 };
export const GALINHAS = 3;

/** Cada galinha tem uma vida em turnos de 6 s: anda até um lugar, cisca um pouco e escolhe outro. */
const TURNO_MS = 6000;
const ANDANDO = 0.45;

export function ondeAnda(galinha: number, ms: number): { lugar: Ponto; sequencia: NomeDaSequencia; anda: Ponto } {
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
