import type { IdBicho, IdCriacao, IdLugar } from './bichos';
import type { IdArvore, TipoDeSetor } from './campo';
import type { IdRacao } from './galinha';
import type { ChaveQuarto, IdFuncao } from './gente';
import type { IdDesenhoDaMarca, IdFabrica } from './industria';
import type { EnderecoLote, EnderecoQuadrado } from './medidas';
import type { IdMelhoria } from './melhorias';
import type { IdObra } from './natureza';
import type { IdCultura, IdFeito, IdProduto, Produtos } from './planta';
import type { IdQuarto } from './quarto';
import type { IdPredio } from './sede';
import type { HoraDoAparelho } from './tempo';

/**
 * AÇÕES
 *
 * O único jeito de mudar o estado. São dados simples, que podem ser guardados e repetidos: a mesma
 * sequência de ações, a partir do mesmo estado, dá sempre o mesmo resultado.
 *
 * - `em` é a hora do aparelho, posta por quem manda (`Date.now()` na tela, hora inventada no robô).
 * - `alvos` são os quadrados tocados NAQUELE instante do gesto. Num arrasto, a mão manda uma ação
 *   a cada quadrado novo por onde passa, e não uma só no fim.
 * - Alvo que não serve (colher onde não há nada) é pulado em silêncio, para o arrasto não reclamar.
 *
 * Exemplo:
 * ```ts
 * jogo.executar({ tipo: 'plantar', em: Date.now(), cultura: 'alface', alvos: [{ x: 3, y: 4 }] });
 * ```
 */
export type Acao =
  | AcaoNosQuadrados<'limpar'>
  | AcaoNosQuadrados<'preparar'>
  | (AcaoNosQuadrados<'plantar'> & { readonly cultura: IdCultura })
  | AcaoNosQuadrados<'regar'>
  | AcaoNosQuadrados<'colher'>
  /** Põe o cesto inteiro na caminhonete. Com `comecoNovo`, ela sai e a moeda entra na volta. */
  | (AcaoSimples<'vender'> & {
      /** Só com os pedidos abertos: vender parte do cesto. Sem isto, vende o cesto todo. O paiol nunca se vende. */
      readonly itens?: Produtos;
    })
  /** Esvazia no paiol o que couber do cesto. */
  | AcaoSimples<'guardar'>
  /** Traz um produto do paiol de volta para o cesto, até onde couber. */
  | (AcaoSimples<'pegar'> & { readonly produto: IdProduto })
  | AcaoSimples<'melhorarPaiol'>
  /** `vaga` é a posição em `estado.negocio.quadro`. */
  | (AcaoSimples<'entregarPedido'> & { readonly vaga: number })
  | (AcaoSimples<'trocarPedido'> & { readonly vaga: number })
  /** Uma das duas de `regras.ofertaDeLicenca`. */
  | (AcaoSimples<'comprarLicenca'> & { readonly cultura: IdCultura })
  | (AcaoSimples<'comprarLote'> & { readonly lote: EnderecoLote })
  | (AcaoSimples<'comprarMelhoria'> & { readonly melhoria: IdMelhoria })
  /** Um pedaço de 6 x 6 do lote (0, 0). */
  | (AcaoSimples<'comprarQuarto'> & { readonly quarto: IdQuarto })
  /** Para o próximo tamanho. */
  | AcaoSimples<'melhorarCasa'>
  /** De graça, uma vez só. Traz a primeira galinha. */
  | AcaoSimples<'arrumarGalinheiro'>
  | AcaoSimples<'comprarGalinha'>
  /** Uma unidade do cesto para uma galinha. `galinha` é a posição em `estado.galinheiro.galinhas`. */
  | (AcaoSimples<'alimentar'> & { readonly galinha: number; readonly racao: IdRacao })
  /** Todos os ovos do ninho que couberem no cesto. */
  | AcaoSimples<'recolherOvos'>
  /** Etapa 3. O ajudante novo vem andando pela estrada. */
  | AcaoSimples<'contratar'>
  /** De graça e na hora. `ajudante` é a posição em `estado.gente.ajudantes`; `cultura` vale para plantar. */
  | (AcaoSimples<'darFuncao'> & { readonly ajudante: number; readonly funcao: IdFuncao; readonly cultura?: IdCultura; readonly vendeAcimaDe?: number })
  /** Troca a área inteira. Vazia: cuida do lote mais perto da casa. */
  | (AcaoSimples<'pintarArea'> & { readonly ajudante: number; readonly area: readonly ChaveQuarto[] })
  | (AcaoSimples<'melhorarAjudante'> & { readonly ajudante: number })
  | AcaoSimples<'melhorarAlojamento'>
  /** Etapa 4. */
  | (AcaoSimples<'comprarLicencaDeBicho'> & { readonly bicho: IdBicho })
  /** Põe o curral ou o chiqueiro num quarto, com o primeiro bicho; se já existe, muda de lugar de graça. */
  | (AcaoSimples<'porLugar'> & { readonly lugar: IdLugar; readonly quarto: ChaveQuarto; readonly outro?: number })
  /** Caixa de abelha nova; com `colmeia` (posição na lista), muda essa de lugar. */
  | (AcaoSimples<'porColmeia'> & { readonly quadrado: EnderecoQuadrado; readonly colmeia?: number })
  /** Vende o lugar e os bichos dele: devolve metade. */
  | (AcaoSimples<'venderLugar'> & { readonly lugar: IdLugar; readonly outro?: number })
  | (AcaoSimples<'venderColmeia'> & { readonly colmeia: number })
  | (AcaoSimples<'comprarBicho'> & { readonly bicho: IdCriacao })
  | (AcaoSimples<'reservarRacao'> & { readonly bicho: IdCriacao; readonly reserva: number | null })
  /** Leite, trufa e mel para o cesto, até onde couber. */
  | AcaoSimples<'recolherDosBichos'>
  | AcaoNosQuadrados<'adubar'>
  | (AcaoSimples<'deixarAdubar'> & { readonly ajudante: number; readonly aduba: boolean })
  /** Etapa 5. Setor novo, do tamanho que se pintou. */
  | (AcaoSimples<'criarSetor'> & { readonly setor: TipoDeSetor; readonly quartos: readonly ChaveQuarto[]; readonly cultura?: IdCultura })
  /** Troca os quartos ou o resto do setor. Sem quartos, ele acaba e quem estava nele fica sem serviço. */
  | (AcaoSimples<'mudarSetor'> & { readonly setor: number; readonly quartos?: readonly ChaveQuarto[]; readonly nome?: string; readonly cor?: number; readonly cultura?: IdCultura })
  /**
   * Um a mais (`muda` 1) ou a menos (-1) na equipe da área, ou num trator dela. Sem `trator`, vai o melhor parado. Sem `ajudante`, o jogo escolhe: quem está
   * parado, quem sobra em outra área e, para dirigir, alguém da própria área. Quem desce do trator volta para a equipe.
   */
  | (AcaoSimples<'ajudanteNoSetor'> & { readonly setor: number; readonly quem: 'equipe' | 'trator'; readonly muda: 1 | -1; readonly ajudante?: number; readonly trator?: number })
  | AcaoNosQuadrados<'abrirEstrada'>
  /** Devolve metade. */
  | AcaoNosQuadrados<'tirarEstrada'>
  | (AcaoSimples<'plantarArvore'> & { readonly arvore: IdArvore; readonly quadrado: EnderecoQuadrado })
  | (AcaoSimples<'arrancarArvore'> & { readonly quadrado: EnderecoQuadrado })
  | AcaoSimples<'comprarTrator'>
  | (AcaoSimples<'melhorarTrator'> & { readonly trator: number })
  | AcaoSimples<'comprarCarreta'>
  | AcaoSimples<'melhorarCarreta'>
  /** `outro`: posição em `bichos.mais`; sem ele, o primeiro. */
  | (AcaoSimples<'melhorarLugar'> & { readonly lugar: IdLugar; readonly outro?: number })
  | (AcaoSimples<'porOutroLugar'> & { readonly lugar: IdLugar; readonly quarto: ChaveQuarto })
  | AcaoSimples<'melhorarEsterqueira'>
  /** Etapa 6. Põe a fábrica nova com o canto de cima ali; se já existe, muda de lugar de graça. Planta sai, com a semente de volta. */
  | (AcaoSimples<'porFabrica'> & { readonly fabrica: IdFabrica; readonly canto: EnderecoQuadrado })
  /** Devolve metade, e ao paiol o que estava sendo usado. */
  | (AcaoSimples<'venderFabrica'> & { readonly fabrica: IdFabrica })
  | (AcaoSimples<'melhorarFabrica'> & { readonly fabrica: IdFabrica })
  /** Põe mais tantos no fim da fila. */
  | (AcaoSimples<'fazerNaFabrica'> & { readonly receita: IdFeito; readonly vezes: number })
  | (AcaoSimples<'tirarDaFila'> & { readonly fabrica: IdFabrica; readonly posicao: number })
  | (AcaoSimples<'reservarFabrica'> & { readonly fabrica: IdFabrica; readonly reserva: number | null })
  | (AcaoSimples<'porMarca'> & { readonly nome: string; readonly cor: number; readonly desenho: IdDesenhoDaMarca })
  /** Etapa 7. Obra nova com o canto de cima ali; com `qual` (o id dela), muda essa de lugar, de graça. Planta sai, com a semente de volta. */
  | (AcaoSimples<'porObra'> & { readonly obra: IdObra; readonly canto: EnderecoQuadrado; readonly qual?: number })
  /** Devolve metade. `obra` é o id. */
  | (AcaoSimples<'venderObra'> & { readonly obra: number })
  | (AcaoSimples<'melhorarObra'> & { readonly obra: number })
  /** De 2 a `CULTURAS_NA_ROTACAO`, já liberadas e sem repetir. Vazio: desliga, e a horta volta à cultura dela. */
  | (AcaoSimples<'mudarRotacao'> & { readonly setor: number; readonly culturas: readonly IdCultura[] })
  /** O prêmio de uma meta cumprida; outra toma o lugar. */
  | (AcaoSimples<'receberMeta'> & { readonly numero: number })
  /** De graça: outra meta do mesmo tamanho. */
  | (AcaoSimples<'trocarMeta'> & { readonly numero: number })
  /** `com` entra em `setor`, com o chão e as pessoas. Do mesmo tipo. */
  | (AcaoSimples<'juntarSetores'> & { readonly setor: number; readonly com: number })
  /** Sem `setores`, todas. Quem trabalhava nelas continua no mesmo chão. */
  | (AcaoSimples<'apagarSetores'> & { readonly setores?: readonly number[] })
  /** Refaz as hortas sem uma por cima da outra, e reparte as pessoas entre elas. */
  | AcaoSimples<'arrumarSetores'>
  /** Muda a pessoa de área, com o serviço que ela já fazia. */
  | (AcaoSimples<'mandarParaSetor'> & { readonly ajudante: number; readonly setor: number })
  /** Quem trabalha na terra (nesta área, ou em todas) larga o serviço. Bichos, vendas e fábricas seguem. */
  | (AcaoSimples<'pararTodos'> & { readonly setor?: number })
  /** Quem é das áreas e quem está sem serviço vai para onde faz mais falta, e os tratores parados também. Com `soParados`, os outros ficam onde estão. */
  | (AcaoSimples<'repartirPessoas'> & { readonly soParados?: true })
  /** Tira as plantas destes pedaços, com a semente de volta. A terra continua preparada. */
  | (AcaoSimples<'arrancarPlantas'> & { readonly quartos: readonly ChaveQuarto[] })
  /** De graça. `canto` nulo: volta para o lugar de nascença. */
  | (AcaoSimples<'mudarPredio'> & { readonly predio: IdPredio; readonly canto: EnderecoQuadrado | null })
  /** Só acerta o relógio. Mandada ao abrir o jogo e ao voltar para ele. */
  | AcaoSimples<'passarTempo'>
  /** Pausa: o relógio do jogo para. Em pausa dá para organizar (áreas, estradas, ajudantes, prédios, compras), e não para trabalhar na horta nem vender. */
  | AcaoSimples<'pausar'>
  | AcaoSimples<'continuar'>
  /** Nome vazio volta ao de nascença. */
  | (AcaoSimples<'renomear'> & { readonly ajudante: number; readonly nome: string });

export type TipoDeAcao = Acao['tipo'];

interface AcaoSimples<T extends string> {
  readonly tipo: T;
  readonly em: HoraDoAparelho;
}

interface AcaoNosQuadrados<T extends string> extends AcaoSimples<T> {
  readonly alvos: readonly EnderecoQuadrado[];
}
