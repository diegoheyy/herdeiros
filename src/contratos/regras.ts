import type { ChaveQuarto } from './gente';
import type { IdPredio, SituacaoDaSede } from './sede';
import type { Acao } from './acoes';
import type { AvisoDeBicho, IdLugar, SituacaoDosBichos } from './bichos';
import type { NivelDaCasa, OQueACasaLibera } from './casa';
import type { PainelDoSetor, PreviaDaEstrada, SituacaoDoCampo } from './campo';
import type { Estado } from './estado';
import type { Evento } from './eventos';
import type { SituacaoDaGente } from './gente';
import type { Cadeia, FichaDaReceita, IdFabrica, SituacaoDaIndustria } from './industria';
import type { Galinha, IdRacao, RendeRacao, SituacaoDaGalinha } from './galinha';
import type { GeradorDeLote, Lote } from './lote';
import type { EnderecoLote, EnderecoQuadrado } from './medidas';
import type { IdFerramenta, IdMelhoria } from './melhorias';
import type { SituacaoDasMetas } from './metas';
import type { IdMapa, IdObra, MapaColorido, PreviaDaObra, SituacaoDaNatureza } from './natureza';
import type { OfertaDeLicenca, PedidoNoQuadro, PrecoDeHoje, Cotacao, FichaDaCultura, SituacaoDoNivel, SituacaoDoPaiol } from './negocio';
import type { FaseDaPlanta, IdCultura, IdFeito, IdProduto, Planta, Produtos } from './planta';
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
   * Fazenda nova, abandonada: um quarto do lote (0, 0), barraco e galinheiro por arrumar.
   */
  estadoInicial(semente: number, em: HoraDoAparelho): Estado;

  /**
   * O coração do jogo. Não mexe no estado recebido, devolve outro. Chama `acertarRelogio` com
   * `acao.em` antes de tudo. Ação impossível não dá erro: devolve o evento `recusou`.
   */
  aplicar(estado: Estado, acao: Acao): Resultado;
  /** Para voltar depois de horas sem travar a tela: ver `Jogo.passarAosPoucos`. `null` se cabe de uma vez. */
  emFatias(estado: Estado, em: HoraDoAparelho): { readonly estado: Estado; readonly horas: readonly HoraDoAparelho[] } | null;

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
  cotacao(estado: Estado, produto: IdProduto, agora: TempoDeJogo): Cotacao;
  fichaDaCultura(estado: Estado, cultura: IdCultura, agora: TempoDeJogo): FichaDaCultura;
  /** Quanto entra se vender agora tudo que está no cesto. */
  valorDoCesto(estado: Estado): number;
  /** Quando a caminhonete volta com a moeda. `null` se ela está na porteira. */
  viagemVoltaEm(estado: Estado): TempoDeJogo | null;
  /** O mesmo para a carreta. */
  carretaVoltaEm(estado: Estado): TempoDeJogo | null;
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

  /** Tudo que dá para plantar agora: o que a casa libera mais as licenças. */
  culturasLiberadas(estado: Estado): readonly IdCultura[];

  /** `null` sem a Etapa 3. */
  situacaoDaGente(estado: Estado): SituacaoDaGente | null;
  /** `null` sem a Etapa 4 ou sem licença de bicho. */
  situacaoDosBichos(estado: Estado, agora: TempoDeJogo): SituacaoDosBichos | null;
  /** O que dos bichos está parado agora, um aviso por lugar. */
  avisosDosBichos(estado: Estado): readonly AvisoDeBicho[];
  /** Se dá para pôr (ou mudar) para ali. No lugar, vale o quarto do quadrado; `colmeia` é a caixa que se muda. */
  /** `qual`: a caixa que muda de lugar, a posição em `bichos.mais` do que muda, ou 'outro' para um a mais. */
  serveParaBicho(estado: Estado, o: IdLugar | 'colmeia', quadrado: EnderecoQuadrado, qual?: number | 'outro'): boolean;
  /** `null` no máximo ou sem esse ajudante. */
  precoDaVelocidade(estado: Estado, ajudante: number): number | null;
  /** Moedas guardadas para o salário: as compras só usam o que passa disso. */
  reservado(estado: Estado): number;

  // Daqui para baixo, `null` ou vazio enquanto `estado.negocio` não existe.
  situacaoDoPaiol(estado: Estado): SituacaoDoPaiol | null;
  pedidos(estado: Estado, agora: TempoDeJogo): readonly PedidoNoQuadro[];
  precoDeHoje(estado: Estado, produto: IdProduto, agora: TempoDeJogo): PrecoDeHoje;
  /** Quanto entra se vender agora `itens`, ou o cesto todo, aos preços de hoje. */
  valorDaVenda(estado: Estado, agora: TempoDeJogo, itens?: Produtos): number;
  situacaoDoNivel(estado: Estado): SituacaoDoNivel | null;
  ofertaDeLicenca(estado: Estado): OfertaDeLicenca | null;

  /** `null` sem a Etapa 5 ou antes dos pedidos. */
  situacaoDoCampo(estado: Estado): SituacaoDoCampo | null;
  painelDoSetor(estado: Estado, setor: number, agora: TempoDeJogo): PainelDoSetor | null;
  /** O que a estrada desenhada faria, antes de confirmar. */
  previaDaEstrada(estado: Estado, alvos: readonly EnderecoQuadrado[]): PreviaDaEstrada;
  /** Os quadrados de rua que não chegam na casa, e por isso não valem. */
  ruasSoltas(estado: Estado): readonly string[];
  /** O que sai ao limpar estes pedaços, e quanto volta. */
  previaDaLimpeza(estado: Estado, quartos: readonly ChaveQuarto[]): { readonly plantas: number; readonly moedas: number };
  podeArvore(estado: Estado, canto: EnderecoQuadrado): boolean;

  /** `null` sem a Etapa 6 ou antes dos pedidos. */
  situacaoDaIndustria(estado: Estado): SituacaoDaIndustria | null;
  receitasDe(fabrica: IdFabrica): readonly IdFeito[];
  fichaDaReceita(estado: Estado, receita: IdFeito): FichaDaReceita;
  /** Do campo ao pote: só as cadeias que o jogador já pode começar. */
  cadeias(estado: Estado): readonly Cadeia[];
  /** Se a fábrica cabe com o canto ali. A própria, ao mudar de lugar, não atrapalha. */
  podeFabrica(estado: Estado, fabrica: IdFabrica, canto: EnderecoQuadrado): boolean;

  /** `null` sem a Etapa 7 ou antes dos pedidos. */
  situacaoDaNatureza(estado: Estado, agora: TempoDeJogo): SituacaoDaNatureza | null;
  /** O que esta obra faria ali. `qual`: o id da que muda de lugar, que não atrapalha a si mesma. */
  previaDaObra(estado: Estado, obra: IdObra, canto: EnderecoQuadrado, qual?: number): PreviaDaObra;
  /** Se quem for plantado neste quadrado nasce no alcance de um irrigador. */
  irrigado(estado: Estado, quadrado: EnderecoQuadrado): boolean;
  /** Em %. */
  forcaDoSolo(estado: Estado, quarto: ChaveQuarto): number;
  /** As cores e o pior ponto de cada vista. A mesma resposta enquanto o que ela mostra não muda. */
  mapaColorido(estado: Estado, mapa: Exclude<IdMapa, 'setores'>): MapaColorido;

  /** `null` enquanto as metas não aparecem. */
  metas(estado: Estado): SituacaoDasMetas | null;

  /** `null` antes dos pedidos. */
  situacaoDaSede(estado: Estado): SituacaoDaSede | null;
  podePredio(estado: Estado, predio: IdPredio, canto: EnderecoQuadrado): boolean;
}

export interface Resultado {
  readonly estado: Estado;
  readonly eventos: readonly Evento[];
}

export type CriarRegras = (opcoes: {
  readonly gerarLote: GeradorDeLote;
  /** Pedidos, paiol, preço que varia e licenças. Desligada, o jogo é o da Etapa 1. */
  readonly etapa2?: boolean;
  /** Ajudantes. */
  readonly etapa3?: boolean;
  /** Bichos e adubo. */
  readonly etapa4?: boolean;
  /** Setores, estradas, pomar e veículos. */
  readonly etapa5?: boolean;
  /** Fábricas, café e marca. */
  readonly etapa6?: boolean;
  /** Água, energia e solo. */
  readonly etapa7?: boolean;
}) => Regras;
