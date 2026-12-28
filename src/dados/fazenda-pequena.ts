import { NIVEL_DO_CAMINHAO, type NivelDaCasa, type OQueACasaLibera } from '../contratos';

/**
 * FAZENDA PEQUENA: os quartos do lote (0, 0) e a casa.
 *
 * Os preços se encaixam de propósito, para sempre haver um próximo objetivo perto e um de cada tipo:
 * quarto, quarto, casinha, quarto, lote vizinho (`lotes.ts`), casa com varanda.
 */

/** O 2º, o 3º e o 4º quarto, na ordem em que se compra, seja qual for o lugar. */
export const PRECO_DOS_QUARTOS = [80, 120, 175] as const;

/** Preço para chegar a cada tamanho. */
export const PRECO_DA_CASA: Readonly<Record<number, number>> = { 2: 160, 3: 780 };

/**
 * Do nível 4 em diante o preço é potência, como o dos lotes:
 * PRECO x ((nivel - 3 + FOLGA) / (1 + FOLGA)) ^ SUBIDA
 */
export const PRECO_DO_SOBRADO = 9000;
export const SUBIDA_DA_CASA = 1.7;
export const FOLGA_DA_CASA = 0.95;

/**
 * Do nível 6 em diante a venda vale mais: MAXIMO x n / (n + MEIO), com n = nível - 5. O primeiro dá 2%, cada um
 * dá menos que o anterior, e o total nunca passa do máximo.
 */
export const BONUS_MAXIMO_DA_CASA = 0.5;
export const BONUS_PELA_METADE = 24;
export const bonusDaCasa = (casa: NivelDaCasa): number => {
  const n = Math.max(0, casa - NIVEL_DO_CAMINHAO);
  return (BONUS_MAXIMO_DA_CASA * n) / (n + BONUS_PELA_METADE);
};

export const CASA_LIBERA: Readonly<Record<number, OQueACasaLibera>> = {
  1: { culturas: ['alface'], galinhas: 1 },
  2: { culturas: ['alface', 'cenoura'], galinhas: 4 },
  3: { culturas: ['alface', 'cenoura', 'milho'], galinhas: 8 },
};
/** Da casa com varanda em diante, libera o mesmo. */
export const casaLibera = (casa: NivelDaCasa): OQueACasaLibera => CASA_LIBERA[Math.min(3, casa)]!;
