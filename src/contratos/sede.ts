import type { ChaveQuarto } from './gente';
import type { EnderecoQuadrado } from './medidas';

/**
 * QUINTAL E PRÉDIOS DA CASA
 *
 * O lote da casa não cresce sozinho: o jogador junta a ele pedaços (quartos de 6 x 6) da própria terra. Ali não se
 * planta, nenhum ajudante trabalha, e cabem prédios, fábricas, árvores e caixas. Os prédios da casa que podem mudar
 * de lugar ocupam 3 x 3 e vão para qualquer terra livre do jogador, de graça.
 *
 * ```ts
 * jogo.executar({ tipo: 'aumentarQuintal', em, quartos: ['-1,-1:1'] });
 * jogo.executar({ tipo: 'mudarPredio', em, predio: 'paiol', canto: { x: -5, y: -11 } });
 * jogo.executar({ tipo: 'mudarPredio', em, predio: 'paiol', canto: null }); // volta para perto da casa
 * ```
 */
export const PREDIOS = ['paiol', 'alojamento', 'esterqueira'] as const;
export type IdPredio = (typeof PREDIOS)[number];
/** Lado do que um prédio ocupa, em quadrados. */
export const LADO_DO_PREDIO = 3;

export interface Sede {
  readonly quintal: readonly ChaveQuarto[];
  /** Canto de cima de cada prédio que saiu do lugar de nascença. */
  readonly predios: Readonly<Partial<Record<IdPredio, EnderecoQuadrado>>>;
}

export interface SituacaoDaSede {
  readonly quintal: readonly ChaveQuarto[];
  /** Os prédios que já existem, e se cada um saiu do lugar de nascença. */
  readonly predios: readonly { readonly id: IdPredio; readonly fora: boolean }[];
}
