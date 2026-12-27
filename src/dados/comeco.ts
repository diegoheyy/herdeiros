import type { IdCultura, IdTralha } from '../contratos';

/** COMEÇO, SUCATA E VIZINHA */

/** Dá para cinco alfaces. */
export const MOEDAS_NO_COMECO = 10;

/**
 * Moedas que cada tralha rende ao ser limpa (vai para o ferro-velho). O mato não rende nada, só
 * libera a terra. Serve para a primeira limpeza já ter resultado; não é para virar sustento.
 */
export const SUCATA: Readonly<Record<IdTralha, number>> = {
  lata: 1,
  pneu: 2,
  tabua: 1,
  telha: 1,
  garrafa: 1,
  balde: 1,
  caixote: 1,
  bota: 1,
  arame: 1,
  tijolo: 1,
  panela: 2,
  jornal: 1,
  toco: 1,
  pedra: 1,
  roda: 2,
};

/**
 * Quem fica sem moeda para a semente mais barata, sem semente, com o cesto vazio e sem nada
 * plantado ganha isto da vizinha. Pode acontecer quantas vezes for preciso.
 */
export const VIZINHA_DA: { readonly cultura: IdCultura; readonly quantidade: number } = {
  cultura: 'alface',
  quantidade: 6,
};
