import type { EnderecoLote } from './medidas';
import type { Planta } from './planta';
import type { Tralha } from './tralha';

/**
 * QUADRADO E LOTE
 *
 * Tudo é somente leitura. Mudar um quadrado cria outro quadrado, outra lista e outro lote; o que
 * não mudou continua o mesmo objeto. Por isso, para saber se um lote guardado precisa ser
 * redesenhado basta `loteDeAntes !== loteDeAgora`.
 *
 * Exemplo:
 * ```ts
 * const canteiro: Quadrado = { chao: 'preparado', tralha: null, planta: null };
 * const plantado: Quadrado = { ...canteiro, planta: { cultura: 'milho', plantadaEm, regadaEm: null } };
 * ```
 */

/** `mato` (abandonado) → limpar → `limpo` → preparar → `preparado` → plantar. */
export const CHAOS = ['mato', 'limpo', 'preparado'] as const;
export type Chao = (typeof CHAOS)[number];

export interface Quadrado {
  readonly chao: Chao;
  /** Só existe em `mato` ou `limpo`. */
  readonly tralha: Tralha | null;
  /** Só existe em `preparado`. */
  readonly planta: Planta | null;
  /** Colheitas em dobro que a terra ainda dá (Etapa 4). Ausente: terra comum. */
  readonly adubo?: number;
}

export interface Lote extends EnderecoLote {
  /** Se já é do jogador. */
  readonly dono: boolean;
  /** Sempre 144, linha por linha. A posição de cada um vem de `indiceNoLote`. */
  readonly quadrados: readonly Quadrado[];
}

/**
 * Como nasce um lote que ninguém tocou. Função pura: mesma semente e endereço, mesmo lote, sempre
 * com `dono: false`. Não importa nada de tela, porque as regras também precisam dela.
 *
 * Quem faz: `src/mundo/gerador.ts`.
 */
export type GeradorDeLote = (semente: number, endereco: EnderecoLote) => Lote;
