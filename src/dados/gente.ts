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
/** Quem acabou de vender volta a olhar o paiol logo: parado, ele segura a colheita de todos. */
export const SEGUNDOS_ENTRE_VENDAS = 2;
export const QUADRADOS_POR_TAREFA = 6;
export const NIVEIS_DO_AJUDANTE = 6;
/** Moedas por tarefa que rendeu. Sem isto, senta e descansa. */
export const SALARIO = 1;
/**
 * Quanto salário fica guardado: compra nenhuma do jogador usa esse dinheiro. Só a semente mais barata,
 * para ninguém ficar sem ter o que plantar.
 */
export const MINUTOS_DE_RESERVA = 2;
/** Da porteira até começar. */
export const SEGUNDOS_DE_CHEGADA = 12;

export const VAGAS_DA_CASA: Readonly<Record<number, number>> = { 1: 0, 2: 1, 3: 3, 4: 5 };
export const vagasDaCasa = (casa: NivelDaCasa): number => VAGAS_DA_CASA[Math.min(4, casa)]!;
export const VAGAS_POR_ALOJAMENTO = 2;

/**
 * Ajudante e alojamento sobem por potência, como os lotes, e não "tantos por cento a mais", que explodia:
 * preço do próximo = PRECO x (1 + quantos já tem / PASSO) ^ POTENCIA
 */
export const PRECO_DO_AJUDANTE = 150;
export const PASSO_DO_AJUDANTE = 3;
export const POTENCIA_DO_AJUDANTE = 1.8;
export const PRECO_DO_ALOJAMENTO = 600;
export const PASSO_DO_ALOJAMENTO = 3;
export const POTENCIA_DO_ALOJAMENTO = 1.6;
/** A velocidade tem poucos níveis: pode subir em porcentagem. */
export const PRECO_DA_VELOCIDADE = 250;
export const SUBIDA_DA_VELOCIDADE = 0.35;

/** Os limites que o jogador escolhe para quem vende: só sai o que passar desta parte (em %) do paiol. */
export const LIMITES_DE_VENDA = [25, 50, 80, 95] as const;
export const VENDE_ACIMA_DE = 80;
