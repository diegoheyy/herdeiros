import type { TempoDeJogo } from './tempo';

/**
 * GALINHEIRO E GALINHAS
 *
 * Igual à planta: guarda QUANDO a galinha comeu e o quê, nunca "quanto falta". Se já botou é conta
 * das regras, então o ovo aparece também com o jogo fechado, sem ninguém mandar ação nenhuma.
 *
 * Com fome ela só para de botar. Não morre e não foge.
 *
 * Exemplo:
 * ```ts
 * const agora = tempoDeJogo(estado.relogio, Date.now());
 * estado.galinheiro.galinhas.map((g) => regras.situacaoDaGalinha(g, agora)); // ['chocando', 'comFome']
 * regras.ovosNoNinho(estado, agora); // 2
 * ```
 */
export const RACOES = ['alface', 'milho'] as const;
/** O que galinha come. Sai do cesto. */
export type IdRacao = (typeof RACOES)[number];

export interface Refeicao {
  readonly racao: IdRacao;
  readonly quando: TempoDeJogo;
}

export interface Galinha {
  /** Última refeição cujos ovos ainda não foram recolhidos. `null`: está com fome. */
  readonly comeu: Refeicao | null;
}

export interface Galinheiro {
  /** Começa velho e bagunçado. Arrumar traz a primeira galinha. */
  readonly arrumado: boolean;
  /** A posição na lista é o número da galinha nas ações, e não muda. */
  readonly galinhas: readonly Galinha[];
  /**
   * Ovos que ficaram de refeições anteriores: a galinha comeu de novo antes de recolherem, ou não
   * couberam no cesto. NÃO é o total do ninho. Para mostrar, use `regras.ovosNoNinho`.
   */
  readonly ovosGuardados: number;
}

/**
 * - `comFome`: esperando comida.
 * - `chocando`: comeu, e o ovo sai em `regras.botaEm`. Não aceita comida.
 * - `comOvo`: já botou e o ovo espera no ninho. Aceita comida: o ovo continua lá.
 */
export type SituacaoDaGalinha = 'comFome' | 'chocando' | 'comOvo';

/** O que uma refeição rende. */
export interface RendeRacao {
  readonly ovos: number;
  /** Do momento em que comeu até botar. */
  readonly segundos: number;
}
