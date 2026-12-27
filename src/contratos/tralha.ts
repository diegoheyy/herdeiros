/**
 * TRALHA
 *
 * O que está jogado no lote abandonado e some com `limpar`. Fica em cima do quadrado, sozinha.
 * O mato NÃO é tralha: é um estado do chão (`chao: 'mato'`), e pode ter tralha em cima dele.
 *
 * Os 15 tipos são proposta: o nome interno não aparece para o jogador. Depois que a etapa 1 for
 * publicada, tirar ou renomear um tipo exige conversão do progresso salvo; acrescentar, não.
 *
 * Exemplo:
 * ```ts
 * const pneu: Tralha = { tipo: 'pneu' };
 * ```
 */
export const TRALHAS = [
  'lata',
  'pneu',
  'tabua',
  'telha',
  'garrafa',
  'balde',
  'caixote',
  'bota',
  'arame',
  'tijolo',
  'panela',
  'jornal',
  'toco',
  'pedra',
  'roda',
] as const;
export type IdTralha = (typeof TRALHAS)[number];

export interface Tralha {
  readonly tipo: IdTralha;
}
