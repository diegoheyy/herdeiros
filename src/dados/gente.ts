import type { NivelDaCasa } from '../contratos';

/**
 * AJUDANTES (Etapa 3)
 *
 * A tarefa dura sempre o mesmo; o que a melhoria aumenta é quantos quadrados cabem nela. Assim a
 * conta de doze horas fora não cresce com o nível.
 */
export const SEGUNDOS_DA_TAREFA = 10;
/** Quem não achou o que fazer olha de novo depois disto. */
export const SEGUNDOS_DE_ESPERA = 40;
export const QUADRADOS_POR_TAREFA = 6;
export const NIVEIS_DO_AJUDANTE = 6;
/** Moedas por tarefa que rendeu. Sem isto, senta e descansa. */
export const SALARIO = 1;
/** Da porteira até começar. */
export const SEGUNDOS_DE_CHEGADA = 12;

export const VAGAS_DA_CASA: Readonly<Record<NivelDaCasa, number>> = { 1: 0, 2: 1, 3: 3 };
export const VAGAS_POR_ALOJAMENTO = 2;

/** Preço do próximo = PRECO x (1 + SUBIDA) ^ (quantos já tem). */
export const PRECO_DO_AJUDANTE = 250;
export const SUBIDA_DO_AJUDANTE = 0.6;
export const PRECO_DO_ALOJAMENTO = 1500;
export const SUBIDA_DO_ALOJAMENTO = 0.4;
export const PRECO_DA_VELOCIDADE = 250;
export const SUBIDA_DA_VELOCIDADE = 0.5;

/** Quem vende manda a caminhonete quando o que está guardado passa desta parte. */
export const VENDE_ACIMA_DE = 0.8;
