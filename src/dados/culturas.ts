import type { IdCultura } from '../contratos';

/**
 * CULTURAS
 *
 * O que cada planta custa, rende e demora. Mexeu aqui, rode `npm run robo` e olhe a tabela.
 *
 * A conta que importa é o LUCRO (venda menos semente) dividido pelo tempo:
 * quanto mais rápida a planta, mais ela rende por minuto de terra; quanto mais lenta, mais ela
 * rende por toque do dedo. É isso que dá um momento para cada uma.
 */
export interface DadosDaCultura {
  /** Moedas cobradas na hora de plantar. */
  readonly semente: number;
  /** Moedas recebidas por unidade vendida. */
  readonly venda: number;
  /** Segundos até ficar pronta, sem regar. */
  readonly segundos: number;
}

export const DADOS_DAS_CULTURAS: Readonly<Record<IdCultura, DadosDaCultura>> = {
  /** Para começar do nada, e para quem tem mão grande e pouca terra. */
  alface: { semente: 2, venda: 5, segundos: 20 },
  /** Para quem está jogando e tem um lote ou mais em pé. */
  cenoura: { semente: 5, venda: 13, segundos: 60 },
  /** Para quem vai sair e voltar, e para quem tem terra sobrando. */
  milho: { semente: 12, venda: 34, segundos: 180 },
};

/**
 * Regar uma vez corta esta parte do tempo que AINDA FALTA (0,33 = um terço). Quanto antes, melhor.
 * Cada planta só se rega uma vez. Quem não rega colhe igual, só que mais tarde.
 */
export const PRESSA_DA_REGA = 0.33;

/**
 * Quando a planta muda de desenho, em partes do crescimento (0 = plantada, 1 = pronta).
 * Vira broto em 0,15 e fica grandinha em 0,55. Só muda o visual.
 */
export const VIRA_BROTO = 0.15;
export const VIRA_GRANDINHA = 0.55;
