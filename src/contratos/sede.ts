import { abrirChave, type ChaveQuarto } from './gente';
import { LADO_DO_LOTE, LOTE_DA_SEDE, mesmoLugar, type EnderecoLote, type EnderecoQuadrado } from './medidas';
import { LADO_DO_QUARTO } from './quarto';

/**
 * QUINTAL E PRÉDIOS DA CASA
 *
 * Toda fazenda tem de graça um quintal de 18 x 18: o lote da casa e mais cinco quartos dos lotes vizinhos, mesmo
 * antes de comprar esses lotes. É chão da casa, como o lote dela: ali não se planta nem se constrói, e cada coisa da
 * casa tem o seu canto (`src/mundo/arrumacao.ts`). O que já estava ali quando o quintal chegou continua funcionando.
 *
 * Até a versão 10 do progresso o quintal se comprava em pedaços. A compra acabou (`aumentarQuintal` e
 * `tirarQuintal` são recusadas), e quem tinha pedaço fora do padrão ficou com ele. Os prédios da casa que podem
 * mudar de lugar ocupam 3 x 3 e vão para qualquer terra livre do jogador, de graça.
 *
 * ```ts
 * jogo.executar({ tipo: 'mudarPredio', em, predio: 'paiol', canto: { x: -5, y: -11 } });
 * jogo.executar({ tipo: 'mudarPredio', em, predio: 'paiol', canto: null }); // volta para perto da casa
 * ```
 */
export const QUINTAL_PADRAO: readonly ChaveQuarto[] = ['1,-1:0', '1,-1:2', '0,-2:2', '0,-2:3', '1,-2:2'];
/** Lado do quintal, em quadrados. Contado do canto do lote da casa: colunas 0 a 17 e linhas -6 a 11. */
export const LADO_DO_QUINTAL = LADO_DO_LOTE + LADO_DO_QUARTO;

/** Se o quadrado é chão da casa: do lote dela ou do quintal que toda fazenda tem. */
export function noQuintalDaCasa({ x, y }: EnderecoQuadrado): boolean {
  const [coluna, linha] = [x - LOTE_DA_SEDE.x * LADO_DO_LOTE, y - LOTE_DA_SEDE.y * LADO_DO_LOTE + LADO_DO_QUARTO];
  return coluna >= 0 && coluna < LADO_DO_QUINTAL && linha >= 0 && linha < LADO_DO_QUINTAL;
}

/** Que parte do lote, de 0 a 1, já é quintal da casa. Quem compra o lote paga só o resto. */
export const parteDoQuintal = (lote: EnderecoLote): number => (mesmoLugar(lote, LOTE_DA_SEDE) ? 1 : QUINTAL_PADRAO.filter((q) => mesmoLugar(abrirChave(q), lote)).length / 4);

export const PREDIOS = ['paiol', 'alojamento', 'esterqueira'] as const;
export type IdPredio = (typeof PREDIOS)[number];
/** Lado do que um prédio ocupa, em quadrados. */
export const LADO_DO_PREDIO = 3;

export interface Sede {
  /** Os pedaços além do quintal que toda fazenda tem: só de quem comprou quando se comprava. */
  readonly quintal: readonly ChaveQuarto[];
  /** Canto de cima de cada prédio que saiu do lugar de nascença. */
  readonly predios: Readonly<Partial<Record<IdPredio, EnderecoQuadrado>>>;
}

export interface SituacaoDaSede {
  /** Os pedaços além do quintal que toda fazenda tem. */
  readonly quintal: readonly ChaveQuarto[];
  /** Os prédios que já existem, e se cada um saiu do lugar de nascença. */
  readonly predios: readonly { readonly id: IdPredio; readonly fora: boolean }[];
}
