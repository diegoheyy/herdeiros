import type { IdCultura } from './planta';
import type { Estado } from './estado';
import { LADO_DO_LOTE, indiceNoLote, type EnderecoQuadrado } from './medidas';
import { LADO_DO_QUARTO } from './quarto';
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
export const FUNCOES = ['limpar', 'plantar', 'colher', 'galinhas', 'vender', 'trator', 'fabrica'] as const;
export type IdFuncao = (typeof FUNCOES)[number];

/** O que a equipe de uma área faz. */
export const DA_EQUIPE: readonly IdFuncao[] = ['limpar', 'plantar', 'colher'];

export type ChaveQuarto = `${number},${number}:${number}`;

/** O trabalho em andamento, que vale quando der `terminaEm`. */
export interface Tarefa {
  readonly onde: ChaveQuarto | 'galinheiro' | 'porteira' | 'fabrica';
  /** Posições de 0 a 35 dentro do quarto, linha por linha. Vazia no galinheiro, na porteira e na fábrica. */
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
  /** Para quem vende: a parte do paiol, em %, que fica guardada. Só o que passa disso vai na caminhonete. */
  readonly vendeAcimaDe: number;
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
  /** Quem planta também aduba, se o jogador deixar (Etapa 4). */
  readonly aduba?: boolean;
  /** O setor em que está (Etapa 5); a área dele é a do setor. */
  readonly setor?: number;
  /** Qual trator dirige: a posição em `campo.tratores`. Só com a função trator. */
  readonly trator?: number;
  /** Só quando o jogador troca; sem ele vale o de nascença (`nomes.ts`). */
  readonly nome?: string;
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

/** Parou porque não há moeda para o salário (e não por falta do que fazer). */
export const paradoSemMoeda = ({ funcao, tarefa }: Ajudante, moedas: number, salario: number): boolean => funcao !== null && tarefa === null && moedas < salario;

/**
 * Quem está numa área é da EQUIPE dela: colhe, planta e limpa, o que houver, e ajuda as outras áreas quando a sua está
 * em dia. A função guardada não importa. Fora de área, cada um faz só a sua função.
 */
export const daEquipe = ({ funcao, setor }: Ajudante): boolean => setor !== undefined && funcao !== null && DA_EQUIPE.includes(funcao);

/** O serviço da tarefa de agora. Da equipe, se lê no chão: planta se colhe, terra pronta se planta, o resto se limpa. */
export function servicoDeAgora(a: Ajudante, { lotes, campo }: Pick<Estado, 'lotes' | 'campo'>): IdFuncao | null {
  const { tarefa } = a;
  if (!daEquipe(a) || !tarefa || !tarefa.onde.includes(':')) return a.funcao;
  const { x, y } = abrirChave(tarefa.onde);
  const onde = quadradoDoQuarto(tarefa.onde as ChaveQuarto, tarefa.casas[0] ?? 0);
  const q = lotes[`${x},${y}`]?.quadrados[indiceNoLote(onde)];
  return !q || q.planta || campo?.arvores.some((v) => v.x === onde.x && v.y === onde.y) ? 'colher' : q.chao === 'preparado' ? 'plantar' : 'limpar';
}

/** Os quadrados de um quarto, na ordem das posições 0 a 35. */
export function quadradoDoQuarto(chave: ChaveQuarto, casa: number): EnderecoQuadrado {
  const { x, y, q } = abrirChave(chave);
  return {
    x: x * LADO_DO_LOTE + (q % 2) * LADO_DO_QUARTO + (casa % LADO_DO_QUARTO),
    y: y * LADO_DO_LOTE + Math.floor(q / 2) * LADO_DO_QUARTO + Math.floor(casa / LADO_DO_QUARTO),
  };
}

const chaves = new Map<string, { readonly x: number; readonly y: number; readonly q: number }>();
export function abrirChave(chave: string): { readonly x: number; readonly y: number; readonly q: number } {
  // São poucos quartos, lidos milhares de vezes.
  const antes = chaves.get(chave);
  if (antes) return antes;
  const [lote, q] = chave.split(':') as [string, string];
  const [x, y] = lote.split(',').map(Number) as [number, number];
  const aberta = { x, y, q: Number(q) };
  chaves.set(chave, aberta);
  return aberta;
}
