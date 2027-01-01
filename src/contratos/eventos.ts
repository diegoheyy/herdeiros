import type { TipoDeAcao } from './acoes';
import type { IdBicho, IdCriacao, IdLugar } from './bichos';
import type { IdArvore } from './campo';
import type { NivelDaCasa } from './casa';
import type { IdRacao } from './galinha';
import type { IdFuncao } from './gente';
import type { IdFabrica } from './industria';
import type { EnderecoLote, EnderecoQuadrado } from './medidas';
import type { IdMelhoria } from './melhorias';
import type { IdObra } from './natureza';
import type { IdCultura, IdFeito, Produtos } from './planta';
import type { IdQuarto } from './quarto';
import type { IdPredio } from './sede';
import type { TempoDeJogo } from './tempo';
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
  /** `moedas` é o que vai entrar na volta. */
  | { readonly tipo: 'caminhoneteSaiu'; readonly itens: Produtos; readonly moedas: number; readonly carreta?: true }
  /** A moeda entrou. Pode vir junto com qualquer ação, antes dos eventos dela. */
  | { readonly tipo: 'caminhoneteVoltou'; readonly itens: Produtos; readonly moedas: number; readonly carreta?: true }
  | { readonly tipo: 'comprouLote'; readonly lote: EnderecoLote; readonly custo: number }
  | { readonly tipo: 'comprouMelhoria'; readonly melhoria: IdMelhoria; readonly nivel: number; readonly custo: number }
  | { readonly tipo: 'comprouQuarto'; readonly quarto: IdQuarto; readonly custo: number }
  | { readonly tipo: 'melhorouCasa'; readonly nivel: NivelDaCasa; readonly custo: number }
  /** Os ajudantes estão sem salário desde `desde` (no máximo, desde o começo deste pedaço de tempo). */
  | { readonly tipo: 'faltouSalario'; readonly desde: TempoDeJogo }
  /** A primeira galinha chega junto. */
  | { readonly tipo: 'arrumouGalinheiro' }
  | { readonly tipo: 'comprouGalinha'; readonly galinha: number; readonly custo: number }
  | { readonly tipo: 'alimentou'; readonly galinha: number; readonly racao: IdRacao }
  | { readonly tipo: 'recolheuOvos'; readonly quantidade: number }
  /** A casa com varanda ficou pronta: chegam o quadro, o paiol e as licenças. */
  | { readonly tipo: 'abriuOsPedidos' }
  | { readonly tipo: 'guardou'; readonly itens: Produtos }
  | { readonly tipo: 'pegou'; readonly itens: Produtos }
  | { readonly tipo: 'melhorouPaiol'; readonly nivel: number; readonly custo: number }
  /** O pedido saiu; a caminhonete avisa com `caminhoneteSaiu` no mesmo passo. */
  | { readonly tipo: 'entregouPedido'; readonly vaga: number }
  | { readonly tipo: 'trocouPedido'; readonly vaga: number }
  /** Vem com `caminhoneteVoltou`, que traz as moedas. */
  | { readonly tipo: 'pedidoPago'; readonly experiencia: number }
  | { readonly tipo: 'subiuDeNivel'; readonly nivel: number }
  | { readonly tipo: 'comprouLicenca'; readonly cultura: IdCultura; readonly custo: number }
  /** Sem dinheiro e sem semente: a vizinha deu semente. As regras decidem quando. */
  | { readonly tipo: 'vizinhaAjudou'; readonly cultura: IdCultura; readonly quantidade: number }
  | { readonly tipo: 'contratou'; readonly ajudante: number; readonly custo: number }
  | { readonly tipo: 'melhorouAjudante'; readonly ajudante: number; readonly nivel: number; readonly custo: number }
  | { readonly tipo: 'melhorouAlojamento'; readonly nivel: number; readonly custo: number }
  /** Um ajudante acabou uma tarefa há pouco. O que aconteceu faz tempo não vira evento. */
  | {
      readonly tipo: 'ajudanteFez';
      readonly ajudante: number;
      readonly funcao: IdFuncao;
      readonly quadrados?: readonly EnderecoQuadrado[];
    }
  | { readonly tipo: 'comprouLicencaDeBicho'; readonly bicho: IdBicho; readonly custo: number }
  /** Curral, chiqueiro ou caixa posto ou mudado; `onde` é o primeiro quadrado. */
  | { readonly tipo: 'pos'; readonly lugar: IdLugar | 'colmeia'; readonly onde: EnderecoQuadrado; readonly custo: number; readonly mudou: boolean }
  | { readonly tipo: 'vendeuLugar'; readonly lugar: IdLugar | 'colmeia'; readonly moedas: number }
  | { readonly tipo: 'comprouBicho'; readonly bicho: IdCriacao; readonly numero: number; readonly custo: number }
  | { readonly tipo: 'bichoComeu'; readonly bicho: IdCriacao; readonly numero: number; readonly comida: IdCultura }
  | { readonly tipo: 'bichoDeu'; readonly bicho: IdCriacao; readonly numero: number }
  | { readonly tipo: 'recolheuDosBichos'; readonly itens: Produtos; readonly em: TempoDeJogo }
  | { readonly tipo: 'adubou'; readonly alvo: EnderecoQuadrado }
  | { readonly tipo: 'abriuEstrada'; readonly quadrados: readonly EnderecoQuadrado[]; readonly custo: number }
  | { readonly tipo: 'tirouEstrada'; readonly quadrados: readonly EnderecoQuadrado[]; readonly moedas: number }
  | { readonly tipo: 'plantouArvore'; readonly arvore: IdArvore; readonly onde: EnderecoQuadrado; readonly custo: number }
  | { readonly tipo: 'arrancouArvore'; readonly onde: EnderecoQuadrado; readonly moedas: number }
  | { readonly tipo: 'colheuFruta'; readonly arvore: IdArvore; readonly onde: EnderecoQuadrado; readonly quantidade: number }
  | { readonly tipo: 'comprouVeiculo'; readonly veiculo: 'trator' | 'carreta'; readonly nivel: number; readonly custo: number }
  | { readonly tipo: 'melhorouLugar'; readonly lugar: IdLugar | 'esterqueira'; readonly nivel: number; readonly custo: number }
  | { readonly tipo: 'posObra'; readonly obra: IdObra; readonly id: number; readonly onde: EnderecoQuadrado; readonly custo: number; readonly mudou: boolean }
  | { readonly tipo: 'vendeuObra'; readonly obra: IdObra; readonly id: number; readonly onde: EnderecoQuadrado; readonly moedas: number }
  | { readonly tipo: 'melhorouObra'; readonly obra: IdObra; readonly id: number; readonly nivel: number; readonly custo: number }
  | { readonly tipo: 'mudouRotacao'; readonly setor: number }
  /** Cumpriu: falta o jogador tocar para receber. */
  | { readonly tipo: 'metaPronta'; readonly numero: number }
  | { readonly tipo: 'recebeuMeta'; readonly numero: number; readonly moedas: number; readonly feitas: number }
  | { readonly tipo: 'trocouMeta'; readonly numero: number }
  | { readonly tipo: 'posFabrica'; readonly fabrica: IdFabrica; readonly onde: EnderecoQuadrado; readonly custo: number; readonly mudou: boolean }
  | { readonly tipo: 'vendeuFabrica'; readonly fabrica: IdFabrica; readonly onde: EnderecoQuadrado; readonly moedas: number }
  | { readonly tipo: 'melhorouFabrica'; readonly fabrica: IdFabrica; readonly nivel: number; readonly custo: number }
  | { readonly tipo: 'pediuNaFabrica'; readonly receita: IdFeito; readonly vezes: number }
  /** Uma fornada saiu há pouco e foi para o paiol. */
  | { readonly tipo: 'fabricou'; readonly fabrica: IdFabrica; readonly receita: IdFeito; readonly quantidade: number }
  | { readonly tipo: 'mudouAMarca' }
  /** Quantas pessoas mudaram de lugar, e quantos tratores saíram do pátio. */
  | { readonly tipo: 'repartiu'; readonly mudaram: number; readonly tratores: number }
  | { readonly tipo: 'arrumouSetores'; readonly antes: number }
  | { readonly tipo: 'arrancouPlantas'; readonly plantas: number; readonly moedas: number }
  | { readonly tipo: 'mudouPredio'; readonly predio: IdPredio }
  | { readonly tipo: 'ganhouFama'; readonly quanto: number }
  /** A ação esbarrou em algo que o jogador precisa saber. No máximo uma por ação. */
  | { readonly tipo: 'recusou'; readonly acao: TipoDeAcao; readonly motivo: MotivoDaRecusa };

export type MotivoDaRecusa =
  | 'pausado'
  | 'faltaDinheiro'
  | 'cestoCheio'
  | 'cestoVazio'
  /** Vender com a caminhonete na estrada. */
  | 'caminhoneteFora'
  | 'loteNaoVizinho'
  | 'loteJaComprado'
  /** Tentou trabalhar num lote que ainda não comprou. */
  | 'loteDeOutro'
  | 'melhoriaNoMaximo'
  /** O lote (0, 0) ainda não está inteiro: os vizinhos esperam. */
  | 'faltaQuarto'
  | 'quartoJaComprado'
  | 'quartoNaoVizinho'
  /** Tentou trabalhar num pedaço do lote (0, 0) que ainda não comprou. */
  | 'quartoDeOutro'
  | 'casaNoMaximo'
  /** A casa de hoje ainda não planta isto. */
  | 'culturaNaoLiberada'
  | 'galinheiroJaArrumado'
  /** Galinha nova ou comida, com o galinheiro ainda bagunçado. */
  | 'galinheiroBaguncado'
  /** Já tem todas as galinhas que esta casa comporta. */
  | 'semVagaNaCasa'
  /** Já comeu e ainda não botou. */
  | 'galinhaCheia'
  | 'semComidaNoCesto'
  | 'semOvos'
  | 'paiolCheio'
  | 'semVagaDeAjudante'
  | 'paiolNoMaximo'
  /** O pedido novo ainda não chegou, ou os pedidos nem abriram. */
  | 'pedidoIndisponivel'
  | 'faltaProduto'
  /** Cultura que não está entre as oferecidas agora. */
  | 'licencaNaoOferecida'
  /** O curral ou a caixa não cabe ali. */
  | 'lugarOcupado'
  | 'semVagaDeBicho'
  | 'semAdubo'
  | 'nadaNosBichos'
  | 'semAjudanteLivre'
  | 'semTratorLivre'
  | 'semEstrada'
  | 'semVeiculo'
  /** A estrada abre quando a fazenda cresce. */
  | 'faltaLote'
  | 'semArea'
  | 'filaCheia'
  | 'semFabrica'
  | 'semObra'
  | 'semMeta'
  | 'metaNaoCumprida'
  | 'metaPronta'
  | 'semNome';

export type TipoDeEvento = Evento['tipo'];
