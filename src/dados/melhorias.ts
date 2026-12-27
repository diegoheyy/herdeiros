import type { IdFerramenta, IdMelhoria } from '../contratos';

/**
 * MELHORIAS
 *
 * Preço do próximo nível = `preco` x (1 + SUBIDA_POR_NIVEL) elevado ao nível atual.
 */
export const SUBIDA_POR_NIVEL = 0.15;

/** Preço do primeiro nível de cada uma. */
export const PRECO_DA_MELHORIA: Readonly<Record<IdMelhoria, number>> = {
  mao: 90,
  cesto: 40,
  regador: 100,
};

/**
 * MÃO MAIOR: o que cresce em cada nível, na ordem. Cada linha aumenta em um quadrado o lado do que
 * a mão pega com aquela ferramenta (1x1, 2x2, 3x3...). O último nível é a última linha.
 *
 * Um nível mexe numa ferramenta de cada vez para todo nível fazer diferença sem virar o jogo.
 */
export const NIVEIS_DA_MAO: readonly (readonly IdFerramenta[])[] = [
  ['cesto'], //          1: colhe 2x2
  ['semente'], //        2: planta 2x2
  ['enxada'], //         3: prepara 2x2 (a foice já começa assim)
  ['cesto'], //          4: colhe 3x3
  ['semente'], //        5: planta 3x3
  ['foice', 'enxada'], // 6: limpa e prepara 3x3
  ['cesto'], //          7: colhe 4x4
  ['semente'], //        8: planta 4x4
  ['foice', 'enxada'], // 9: limpa e prepara 4x4
  ['cesto'], //          10: colhe 5x5
  ['semente'], //        11: planta 5x5
  ['foice', 'enxada'], // 12: limpa e prepara 5x5
];

/**
 * Lado do que cada ferramenta pega sem melhoria nenhuma; quem não está aqui começa em 1. A foice começa em 2 x 2:
 * de um em um, limpar era trabalho e não prazer.
 */
export const LADO_NO_COMECO: Readonly<Partial<Record<IdFerramenta, number>>> = { foice: 2 };

/** Quanto a caminhonete demora para vender e voltar. */
export const SEGUNDOS_DA_VIAGEM = 8;

/** REGADOR: cada nível aumenta em um quadrado o lado do que se molha de uma vez. */
export const NIVEIS_DO_REGADOR = 4;

/** CESTO: quantas unidades cabem no começo, e quantas a mais por nível. */
export const CESTO_NO_COMECO = 27;
export const CESTO_POR_NIVEL = 20;
export const NIVEIS_DO_CESTO = 40;
