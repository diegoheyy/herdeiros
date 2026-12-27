import type { NivelDaCasa, OQueACasaLibera } from '../contratos';

/**
 * FAZENDA PEQUENA: os quartos do lote (0, 0) e a casa.
 *
 * Os preços se encaixam de propósito, para sempre haver um próximo objetivo perto e um de cada tipo:
 * quarto, quarto, casinha, quarto, lote vizinho (`lotes.ts`), casa com varanda.
 */

/** O 2º, o 3º e o 4º quarto, na ordem em que se compra, seja qual for o lugar. */
export const PRECO_DOS_QUARTOS = [80, 120, 175] as const;

/** Preço para chegar a cada tamanho. */
export const PRECO_DA_CASA: Readonly<Record<Exclude<NivelDaCasa, 1>, number>> = { 2: 160, 3: 780 };

export const CASA_LIBERA: Readonly<Record<NivelDaCasa, OQueACasaLibera>> = {
  1: { culturas: ['alface'], galinhas: 1 },
  2: { culturas: ['alface', 'cenoura'], galinhas: 4 },
  3: { culturas: ['alface', 'cenoura', 'milho'], galinhas: 8 },
};
