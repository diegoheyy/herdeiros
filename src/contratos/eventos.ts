import type { TipoDeAcao } from './acoes';
import type { EnderecoLote, EnderecoQuadrado } from './medidas';
import type { IdMelhoria } from './melhorias';
import type { IdCultura, Quantidades } from './planta';
import type { IdTralha } from './tralha';

/**
 * EVENTOS
 *
 * O que aconteceu por causa de uma ação. Servem para som, moeda que voa, tralha que pula. Não são
 * salvos e não mudam nada: quem perder um evento só perde o efeito, nunca o progresso.
 * Vem um evento por quadrado, na ordem em que aconteceu.
 *
 * Exemplo:
 * ```ts
 * jogo.aoMudar(({ eventos }) => {
 *   for (const e of eventos) if (e.tipo === 'colheu') tocar('colher');
 * });
 * ```
 */
export type Evento =
  | { readonly tipo: 'limpou'; readonly alvo: EnderecoQuadrado; readonly tralha: IdTralha | null; readonly moedas: number }
  | { readonly tipo: 'preparou'; readonly alvo: EnderecoQuadrado }
  | { readonly tipo: 'plantou'; readonly alvo: EnderecoQuadrado; readonly cultura: IdCultura; readonly custo: number }
  | { readonly tipo: 'regou'; readonly alvo: EnderecoQuadrado }
  | { readonly tipo: 'colheu'; readonly alvo: EnderecoQuadrado; readonly cultura: IdCultura; readonly quantidade: number }
  | { readonly tipo: 'vendeu'; readonly itens: Quantidades; readonly moedas: number }
  | { readonly tipo: 'comprouLote'; readonly lote: EnderecoLote; readonly custo: number }
  | { readonly tipo: 'comprouMelhoria'; readonly melhoria: IdMelhoria; readonly nivel: number; readonly custo: number }
  /** Sem dinheiro e sem semente: a vizinha deu semente. As regras decidem quando. */
  | { readonly tipo: 'vizinhaAjudou'; readonly cultura: IdCultura; readonly quantidade: number }
  /** A ação esbarrou em algo que o jogador precisa saber. No máximo uma por ação. */
  | { readonly tipo: 'recusou'; readonly acao: TipoDeAcao; readonly motivo: MotivoDaRecusa };

export type MotivoDaRecusa =
  | 'faltaDinheiro'
  | 'cestoCheio'
  | 'cestoVazio'
  | 'loteNaoVizinho'
  | 'loteJaComprado'
  /** Tentou trabalhar num lote que ainda não comprou. */
  | 'loteDeOutro'
  | 'melhoriaNoMaximo';

export type TipoDeEvento = Evento['tipo'];
