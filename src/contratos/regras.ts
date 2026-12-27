import type { Acao } from './acoes';
import type { NivelDaCasa, OQueACasaLibera } from './casa';
import type { Estado } from './estado';
import type { Evento } from './eventos';
import type { Galinha, IdRacao, RendeRacao, SituacaoDaGalinha } from './galinha';
import type { GeradorDeLote, Lote } from './lote';
import type { EnderecoLote, EnderecoQuadrado } from './medidas';
import type { IdFerramenta, IdMelhoria } from './melhorias';
import type { FaseDaPlanta, IdCultura, IdProduto, Planta } from './planta';
import type { IdQuarto } from './quarto';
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
  /**
   * Fazenda nova, abandonada. Com `comecoNovo`: um quarto do lote (0, 0), barraco e galinheiro por
   * arrumar. Sem ele: o lote (0, 0) inteiro e a casa no maior tamanho, como na primeira versão.
   */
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
  precoDeVenda(produto: IdProduto): number;
  /** Quanto entra se vender agora tudo que está no cesto. */
  valorDoCesto(estado: Estado): number;
  /** Quando a caminhonete volta com a moeda. `null` se ela está na porteira. */
  viagemVoltaEm(estado: Estado): TempoDeJogo | null;
  /**
   * `null` quando não dá para comprar: já é do jogador, não encosta em nenhum lote dele, ou o lote
   * (0, 0) ainda não está inteiro.
   */
  precoDoLote(estado: Estado, endereco: EnderecoLote): number | null;
  /** `null` quando já está no máximo. */
  precoDaMelhoria(estado: Estado, melhoria: IdMelhoria): number | null;

  /** Lado do bloco que a ferramenta pega de uma vez: 1 é um quadrado, 2 é 2 x 2. */
  alcance(estado: Estado, ferramenta: IdFerramenta): number;
  tamanhoDoCesto(estado: Estado): number;

  /** Se dá para trabalhar neste quadrado. Sabe dos lotes e dos quartos do lote (0, 0). */
  eDoJogador(estado: Estado, quadrado: EnderecoQuadrado): boolean;
  /** `null` quando já é do jogador ou não encosta nos dele. */
  precoDoQuarto(estado: Estado, quarto: IdQuarto): number | null;

  casaLibera(nivel: NivelDaCasa): OQueACasaLibera;
  /** `null` na maior. */
  proximaCasa(estado: Estado): { readonly nivel: NivelDaCasa; readonly preco: number } | null;

  /** `null` com o galinheiro bagunçado ou sem vaga na casa. */
  precoDaGalinha(estado: Estado): number | null;
  situacaoDaGalinha(galinha: Galinha, agora: TempoDeJogo): SituacaoDaGalinha;
  /** Quando a refeição vira ovo. Pode já ter passado. `null` se está com fome. */
  botaEm(galinha: Galinha): TempoDeJogo | null;
  /** Todos os que se pode recolher agora. */
  ovosNoNinho(estado: Estado, agora: TempoDeJogo): number;
  rendeRacao(racao: IdRacao): RendeRacao;
}

export interface Resultado {
  readonly estado: Estado;
  readonly eventos: readonly Evento[];
}

export type CriarRegras = (opcoes: {
  readonly gerarLote: GeradorDeLote;
  /**
   * Liga o começo pequeno (`docs/ETAPA-1-AJUSTES.md`). Muda a fazenda nova e, para todas, a viagem
   * da caminhonete e os números de `AJUSTES_DO_COMECO_NOVO` (`src/dados/ajustes.ts`). Quartos, casa e
   * galinhas seguem o que está no estado, com ou sem isto.
   */
  readonly comecoNovo?: boolean;
}) => Regras;
