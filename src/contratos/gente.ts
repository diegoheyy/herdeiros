import type { IdCultura } from './planta';
import type { TempoDeJogo } from './tempo';

/**
 * GENTE (Etapa 3)
 *
 * Os ajudantes moram em `estado.gente`, que só existe depois da primeira contratação. Tudo é por
 * horário: cada um guarda o que está fazendo e QUANDO termina. Avançar um segundo de cada vez ou doze
 * horas de uma vez dá o mesmo resultado, porque é a mesma conta.
 *
 * A área é uma lista de quartos (6 x 6), também nos lotes comuns: `"1,0:2"` é o quarto 2 do lote (1, 0).
 * Vazia, o ajudante cuida do lote (0, 0), o mais perto da casa.
 *
 * Exemplo:
 * ```ts
 * jogo.executar({ tipo: 'contratar', em });
 * jogo.executar({ tipo: 'darFuncao', em, ajudante: 0, funcao: 'colher' });
 * jogo.executar({ tipo: 'pintarArea', em, ajudante: 0, area: ['0,0:0', '0,0:1'] });
 * ```
 */
export const FUNCOES = ['limpar', 'plantar', 'colher', 'galinhas', 'vender'] as const;
export type IdFuncao = (typeof FUNCOES)[number];

export type ChaveQuarto = `${number},${number}:${number}`;

/** O trabalho em andamento, que vale quando der `terminaEm`. */
export interface Tarefa {
  readonly onde: ChaveQuarto | 'galinheiro' | 'porteira';
  /** Posições de 0 a 35 dentro do quarto, linha por linha. Vazia no galinheiro e na porteira. */
  readonly casas: readonly number[];
}

export interface Ajudante {
  /** `null`: recém-chegado, sem função. */
  readonly funcao: IdFuncao | null;
  /** O que planta, se a função é plantar. */
  readonly cultura: IdCultura;
  readonly area: readonly ChaveQuarto[];
  /** Melhorias de velocidade. */
  readonly nivel: number;
  /** `null`: parado ou descansando. */
  readonly tarefa: Tarefa | null;
  /** Quando acaba a tarefa, ou quando volta a procurar o que fazer. */
  readonly terminaEm: TempoDeJogo;
  /** De onde continua a procurar, para não varrer a área inteira toda vez. */
  readonly cursor: number;
  /** Quanto já fez na vida: quadrados, ovos ou viagens. O resumo da volta é a diferença. */
  readonly feito: number;
  /** Quando entrou pela porteira. */
  readonly contratadoEm: TempoDeJogo;
}

export interface Gente {
  readonly ajudantes: readonly Ajudante[];
  /** Nível do alojamento; 0 é sem ele. */
  readonly alojamento: number;
}

export interface SituacaoDaGente {
  /** Quantos cabem. */
  readonly vagas: number;
  /** `null` sem vaga. */
  readonly precoDoAjudante: number | null;
  /** `null` antes da casa com varanda. */
  readonly precoDoAlojamento: number | null;
}
