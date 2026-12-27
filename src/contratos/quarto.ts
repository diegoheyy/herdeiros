import { LADO_DO_LOTE, loteDoQuadrado, type EnderecoQuadrado } from './medidas';

/**
 * QUARTO
 *
 * O lote (0, 0) é o único vendido aos pedaços: quatro quartos de 6 x 6. O 0 é o do começo, encostado
 * na sede. O lote já é `dono: true` desde o início; quem diz se um quadrado é do jogador é
 * `regras.eDoJogador`, que olha os dois.
 *
 * ```
 *        x 0-5   x 6-11
 * y 0-5    0       1
 * y 6-11   2       3
 * ```
 *
 * Exemplo:
 * ```ts
 * estado.quartos[1];                 // se o quarto de cima à direita é do jogador
 * quartoDoQuadrado({ x: 7, y: 2 });  // 1
 * quartoDoQuadrado({ x: 12, y: 2 }); // null: já é outro lote
 * ```
 */
export const QUARTOS = [0, 1, 2, 3] as const;
export type IdQuarto = (typeof QUARTOS)[number];
export const LADO_DO_QUARTO = LADO_DO_LOTE / 2;

/** Na ordem de `QUARTOS`: `true` se é do jogador. */
export type QuartosDoJogador = readonly [boolean, boolean, boolean, boolean];

export function quartoDoQuadrado(quadrado: EnderecoQuadrado): IdQuarto | null {
  const lote = loteDoQuadrado(quadrado);
  if (lote.x !== 0 || lote.y !== 0) return null;
  const coluna = quadrado.x < LADO_DO_QUARTO ? 0 : 1;
  const linha = quadrado.y < LADO_DO_QUARTO ? 0 : 2;
  return (coluna + linha) as IdQuarto;
}

/** O quadrado de menor x e y do quarto. */
export function cantoDoQuarto(quarto: IdQuarto): EnderecoQuadrado {
  return { x: (quarto % 2) * LADO_DO_QUARTO, y: Math.floor(quarto / 2) * LADO_DO_QUARTO };
}

/** Os dois que encostam de lado (diagonal não conta). */
export function vizinhosDoQuarto(quarto: IdQuarto): readonly IdQuarto[] {
  return quarto === 0 || quarto === 3 ? [1, 2] : [0, 3];
}
