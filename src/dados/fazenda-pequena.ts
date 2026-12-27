import type { NivelDaCasa, OQueACasaLibera } from '../contratos';

/**
 * COMEÇO NOVO: fazenda pequena, quartos e casa. Só vale para `criarRegras({ comecoNovo: true })`,
 * menos o que a casa libera, que vale sempre.
 */

/** Dá para nove alfaces. */
export const MOEDAS_NO_COMECO_NOVO = 18;

/** O 2º, o 3º e o 4º quarto, na ordem em que se compra, seja qual for o lugar. */
export const PRECO_DOS_QUARTOS = [60, 120, 200] as const;

/** Preço para chegar a cada tamanho. */
export const PRECO_DA_CASA: Readonly<Record<Exclude<NivelDaCasa, 1>, number>> = { 2: 160, 3: 700 };

export const CASA_LIBERA: Readonly<Record<NivelDaCasa, OQueACasaLibera>> = {
  1: { culturas: ['alface'], galinhas: 1 },
  2: { culturas: ['alface', 'cenoura'], galinhas: 4 },
  3: { culturas: ['alface', 'cenoura', 'milho'], galinhas: 8 },
};
