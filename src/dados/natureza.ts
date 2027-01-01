import type { IdObra } from '../contratos';

/** ÁGUA, ENERGIA E SOLO (Etapa 7). Mexeu aqui, rode `npm run robo natureza`. */

/** Preço de uma obra nova = base x (quantas já há do tipo + 1) ^ potência: a segunda custa mais que a primeira. */
export const PRECO_DA_OBRA: Readonly<Record<IdObra, number>> = { poco: 24000, caixa: 18000, irrigador: 6000, placa: 9000, catavento: 30000, bateria: 12000 };
export const POTENCIA_DA_OBRA = 1.4;
/** Preço do próximo nível = parte do preço base x (nível + 1) ^ potência. */
export const PARTE_DO_NIVEL_DA_OBRA = 0.35;
export const POTENCIA_DO_NIVEL_DA_OBRA: Readonly<Record<IdObra, number>> = { poco: 1.5, caixa: 1.5, irrigador: 2, placa: 1.5, catavento: 1.5, bateria: 1.5 };

/** Por minuto, no nível 0; cada nível soma esta parte do nível 0. */
export const PRODUCAO_DA_OBRA = { poco: 30, placa: 8, catavento: 30 } as const;
export const PRODUCAO_POR_NIVEL = 0.5;
/** Quanto uma caixa ou bateria guarda no nível 0; cada nível soma mais um tanto igual. */
export const GUARDA_DA_OBRA = { caixa: 300, bateria: 200 } as const;
/** Sem caixa e sem bateria já cabe isto. */
export const SEM_CAIXA = 100;
export const SEM_BATERIA = 100;

/** O irrigador molha um quadrado de lado 2 x alcance + 1, em volta dele. */
export const ALCANCE_DO_IRRIGADOR = 2;
export const ALCANCE_POR_NIVEL = 1;
/** Nascida irrigada, a planta corta esta parte do tempo. A regada corta `PRESSA_DA_REGA`. */
export const PRESSA_DA_IRRIGACAO = 0.7;

/** Cada fornada com energia gasta isto e rende a mais esta parte (arredondada para cima). */
export const ENERGIA_DA_FORNADA = 10;
export const RENDE_COM_ENERGIA = 0.25;

/** A placa colada em alguma coisa, e o cata-vento perto de outro, árvore ou fábrica, perdem isto por vizinho. */
export const PERDA_POR_VIZINHO = 0.25;
export const MENOS_QUE_ISTO_NAO_CAI = 0.25;
/** A quantos quadrados o cata-vento ainda rouba vento, e o poço ainda divide a água do chão. */
export const ALCANCE_DO_VENTO = 3;
export const ALCANCE_DO_POCO = 6;

/** Com o estoque abaixo desta parte do que cabe, só bebe quem demora isto (em segundos) ou mais para crescer. */
export const AGUA_PARA_TODOS = 0.5;
export const SEGUNDOS_DE_QUEM_DEMORA = 120;

/** Uma novidade por vez: quando cada uma aparece. */
export const LOTES_PARA_A_AGUA = 10;
export const FABRICAS_PARA_A_ENERGIA = 1;
export const POCOS_PARA_A_ENERGIA = 1;
export const HORTAS_PARA_A_ROTACAO = 2;
export const CULTURAS_PARA_A_ROTACAO = 3;

export const SOLO = {
  /** Em %. */
  teto: 30,
  /** Quanto a força sobe numa troca de cultura. O feijão sobe o dobro. */
  ganho: 5,
  /** Quanto desce a cada tantas colheitas repetidas (um quarto cheio). */
  perda: 3,
  cansa: 36,
  /** Quantas colheitas da anterior para a cultura diferente valer como troca. */
  troca: 18,
} as const;
