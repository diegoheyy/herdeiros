import type { IdCultura } from './planta';

/**
 * CASA
 *
 * 1 barraco, 2 casinha, 3 casa com varanda. O tamanho libera culturas e vagas de galinha.
 *
 * Exemplo:
 * ```ts
 * regras.casaLibera(estado.casa).culturas; // ['alface'] no barraco
 * regras.proximaCasa(estado);              // { nivel: 2, preco: ... }, ou null na maior
 * ```
 */
export const NIVEIS_DA_CASA = [1, 2, 3] as const;
export type NivelDaCasa = (typeof NIVEIS_DA_CASA)[number];

export interface OQueACasaLibera {
  /** Tudo que se pode plantar com esta casa, e não só o que ela trouxe de novo. */
  readonly culturas: readonly IdCultura[];
  /** Quantas galinhas cabem. */
  readonly galinhas: number;
}
