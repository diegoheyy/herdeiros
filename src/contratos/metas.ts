import type { IdProduto } from './planta';
import type { TempoDeJogo } from './tempo';

/**
 * METAS DA FAZENDA (Etapa 7)
 *
 * Três por vez: uma curta, uma média e uma longa, do tamanho da fazenda de agora. Cumprida, o jogador toca para
 * receber: entram moedas e mais uma bandeirinha no quintal, e outra meta toma o lugar. Não têm prazo nem castigo.
 *
 * A conta do que falta sai do que a fazenda já guarda (totais, lotes, obras): a meta só guarda de onde partiu.
 *
 * Exemplo:
 * ```ts
 * const [curta] = regras.metas(jogo.estado)!.metas;
 * if (curta.pronta) jogo.executar({ tipo: 'receberMeta', em, numero: curta.meta.numero });
 * ```
 */
export const TIPOS_DE_META = ['produzir', 'vender', 'receber', 'lotes', 'casa', 'fabricas', 'obras'] as const;
export type TipoDeMeta = (typeof TIPOS_DE_META)[number];
export const METAS_POR_VEZ = 3;

export interface Meta {
  /** Não se repete. É o que faz a meta nascer da semente. */
  readonly numero: number;
  /**
   * `produzir` e `vender`: unidades de `produto`. `receber`: moedas das vendas. `lotes`: lotes comprados.
   * `casa`, `fabricas` e `obras`: níveis a mais, e cada fábrica ou obra nova conta como um.
   */
  readonly tipo: TipoDeMeta;
  readonly produto?: IdProduto;
  /** Quanto falta fazer, contado de `base`. */
  readonly alvo: number;
  /** O que já havia quando a meta nasceu. */
  readonly base: number;
  readonly moedas: number;
}

export interface Metas {
  /** Sempre `METAS_POR_VEZ`: curta, média e longa. */
  readonly ativas: readonly Meta[];
  /** Quantas já se receberam: é o número de bandeirinhas. */
  readonly feitas: number;
  readonly proxima: number;
  /** Moedas por minuto que a fazenda vinha recebendo, para a meta nova ter o tamanho dela. */
  readonly ritmo: number;
  /** De quando e de quanto é essa medida. */
  readonly medida: { readonly recebido: number; readonly em: TempoDeJogo };
}

export interface SituacaoDaMeta {
  readonly meta: Meta;
  /** De 0 a `meta.alvo`. */
  readonly feito: number;
  readonly pronta: boolean;
}

export interface SituacaoDasMetas {
  readonly metas: readonly SituacaoDaMeta[];
  readonly feitas: number;
}
