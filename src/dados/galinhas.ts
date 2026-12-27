import type { IdRacao, RendeRacao } from '../contratos';

/**
 * GALINHAS
 *
 * A conta que importa, por refeição: ovos x VENDA_DO_OVO, menos o que a comida renderia vendida.
 * Tem de sobrar o bastante para pagar o toque a mais (levar a comida e recolher o ovo), senão a
 * galinha é enfeite. E não pode sobrar demais, senão a horta vira só ração: o que segura é o tempo
 * de cada refeição e as vagas da casa, porque galinha não cresce com a terra.
 */
export const VENDA_DO_OVO = 18;

export const RENDE_RACAO: Readonly<Record<IdRacao, RendeRacao>> = {
  /** Para quem está jogando: volta logo. */
  alface: { ovos: 1, segundos: 45 },
  /** Rende mais por refeição e demora mais: boa para antes de sair do jogo. */
  milho: { ovos: 5, segundos: 240 },
};

/** Preço da próxima galinha = PRECO_DA_GALINHA x (1 + SUBIDA_DA_GALINHA) ^ (compradas até agora). */
export const PRECO_DA_GALINHA = 60;
export const SUBIDA_DA_GALINHA = 0.3;
