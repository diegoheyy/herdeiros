/**
 * SORTEIO
 *
 * `Math.random()` é proibido em regras e no nascimento dos lotes (há teste que confere).
 * O sorteio aqui é uma conta: os mesmos números dão sempre o mesmo resultado, de 0 até quase 1.
 * Não há "próximo número": cada sorteio diz para que serve, e assim a ordem não importa.
 *
 * Exemplo:
 * ```ts
 * const TRALHA = 1; // assunto do sorteio, para não repetir o resultado de outro
 * const temTralha = sortear(estado.semente, TRALHA, quadrado.x, quadrado.y) < 0.2;
 * ```
 */
export function sortear(semente: number, ...chaves: readonly number[]): number {
  let h = misturar(0x9e3779b9, semente);
  for (const chave of chaves) h = misturar(h, chave);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}

function misturar(h: number, chave: number): number {
  // As duas metades entram na conta: endereço acima de 32 bits não repete o de baixo.
  return misturar32(misturar32(h, chave | 0), Math.floor(chave / 2 ** 32) | 0);
}

function misturar32(h: number, k: number): number {
  k = Math.imul(k, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  h ^= Math.imul(k, 0x1b873593);
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
}
