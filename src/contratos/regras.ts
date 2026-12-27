import type { Acao } from './acoes';
import type { Estado } from './estado';
import type { Evento } from './eventos';
import type { GeradorDeLote, Lote } from './lote';
import type { EnderecoLote } from './medidas';
import type { IdFerramenta, IdMelhoria } from './melhorias';
import type { FaseDaPlanta, IdCultura, Planta } from './planta';
import type { HoraDoAparelho, TempoDeJogo } from './tempo';

/**
 * REGRAS
 *
 * Tudo que mundo, mão, tela e robô perguntam à economia. Nenhum número de jogo aparece fora daqui:
 * a tela mostra `regras.precoDoLote(...)`, nunca faz a conta. Todas as funções são puras.
 *
 * Quem faz: `src/regras/`, com os números em `src/dados/`.
 *
 * Exemplo:
 * ```ts
 * const regras = criarRegras({ gerarLote });
 * const inicio = regras.estadoInicial(12345, Date.now());
 * const { estado, eventos } = regras.aplicar(inicio, { tipo: 'vender', em: Date.now() });
 * // eventos: [{ tipo: 'recusou', acao: 'vender', motivo: 'cestoVazio' }]
 * ```
 */
export interface Regras {
  /** Fazenda nova: o lote (0, 0) é do jogador e está abandonado. */
  estadoInicial(semente: number, em: HoraDoAparelho): Estado;

  /**
   * O coração do jogo. Não mexe no estado recebido, devolve outro. Chama `acertarRelogio` com
   * `acao.em` antes de tudo. Ação impossível não dá erro: devolve o evento `recusou`.
   */
  aplicar(estado: Estado, acao: Acao): Resultado;

  /**
   * O lote como está agora: o guardado, ou o que nasce da semente se ninguém mexeu nele.
   * O que nasce da semente é feito de novo a cada chamada, sempre igual mas em outro objeto. Quem
   * desenha chama uma vez por lote e, dali em diante, compara só com `loteGuardado`.
   */
  lote(estado: Estado, endereco: EnderecoLote): Lote;

  faseDaPlanta(planta: Planta, agora: TempoDeJogo): FaseDaPlanta;
  /** Quando chega à fase 3. Serve para a tela mostrar quanto falta. */
  prontaEm(planta: Planta): TempoDeJogo;
  /** Se a terra ainda aparece molhada. */
  estaMolhada(planta: Planta, agora: TempoDeJogo): boolean;

  precoDaSemente(cultura: IdCultura): number;
  precoDeVenda(cultura: IdCultura): number;
  /** Quanto entra se vender agora tudo que está no cesto. */
  valorDoCesto(estado: Estado): number;
  /** `null` quando não dá para comprar: já é do jogador ou não encosta em nenhum lote dele. */
  precoDoLote(estado: Estado, endereco: EnderecoLote): number | null;
  /** `null` quando já está no máximo. */
  precoDaMelhoria(estado: Estado, melhoria: IdMelhoria): number | null;

  /** Lado do bloco que a ferramenta pega de uma vez: 1 é um quadrado, 2 é 2 x 2. */
  alcance(estado: Estado, ferramenta: IdFerramenta): number;
  tamanhoDoCesto(estado: Estado): number;
}

export interface Resultado {
  readonly estado: Estado;
  readonly eventos: readonly Evento[];
}

export type CriarRegras = (opcoes: { readonly gerarLote: GeradorDeLote }) => Regras;
