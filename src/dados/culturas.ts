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
  /** Para começar do nada, e para recomeçar com pouca moeda logo depois de comprar um lote. */
  alface: { semente: 2, venda: 6, segundos: 18 },
  /** Para quem está jogando, do primeiro lote cheio até uns poucos lotes. */
  cenoura: { semente: 5, venda: 16, segundos: 60 },
  /**
   * Para quem vai sair e voltar, e para quem tem terra sobrando. A semente é cara de propósito: mais
   * barata, ela prendia o dinheiro de quem ainda juntava para o 2º lote. Vendendo muito mais caro que
   * isto, o milho passa a ganhar sempre e as outras duas viram enfeite.
   */
  milho: { semente: 25, venda: 54, segundos: 300 },
};

/**
 * Regar uma vez corta esta parte do tempo que AINDA FALTA (0,5 = metade). Quanto antes, melhor.
 * Cada planta só se rega uma vez. Quem não rega colhe igual, só que mais tarde.
 * Compensa quando a terra toda já está plantada; com terra por abrir, o dedo rende mais nela.
 */
export const PRESSA_DA_REGA = 0.5;

/**
 * Quando a planta muda de desenho, em partes do crescimento (0 = plantada, 1 = pronta).
 * Vira broto em 0,15 e fica grandinha em 0,55. Só muda o visual.
 */
export const VIRA_BROTO = 0.15;
export const VIRA_GRANDINHA = 0.55;
