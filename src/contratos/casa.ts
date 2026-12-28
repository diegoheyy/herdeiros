import type { IdCultura } from './planta';

/**
 * CASA
 *
 * 1 barraco, 2 casinha, 3 casa com varanda, 4 sobrado, 5 casarão (vem o caminhão). Do 6 em diante, sem limite: cada
 * nível soma um detalhe em volta e vale um pouco mais na venda. Até o 3, libera culturas e vagas de galinha.
 *
 * Exemplo:
 * ```ts
 * regras.casaLibera(estado.casa).culturas; // ['alface'] no barraco
 * regras.proximaCasa(estado);              // { nivel: 2, preco: ... }
 * ```
 */
export type NivelDaCasa = number;
export const NIVEL_DO_SOBRADO = 4;
export const NIVEL_DO_CAMINHAO = 5;
/** Detalhes em volta do casarão: um por nível a partir do 6. Depois do último, mudam de cor. */
export const DETALHES_DA_CASA = 10;

export interface OQueACasaLibera {
  /** Tudo que se pode plantar com esta casa, e não só o que ela trouxe de novo. */
  readonly culturas: readonly IdCultura[];
  /** Quantas galinhas cabem. */
  readonly galinhas: number;
}
