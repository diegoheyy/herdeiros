import type { IdBicho } from './bichos';
import type { IdCultura, IdProduto, Produtos } from './planta';
import type { TempoDeJogo } from './tempo';

/**
 * PEDIDOS, PAIOL, PREÇO, NÍVEIS E LICENÇAS (Etapa 2)
 *
 * Tudo mora em `estado.negocio`, que só existe com a opção `etapa2` das regras ligada, a partir da
 * casa com varanda. Sem ele o jogo é o da Etapa 1.
 *
 * Nada guarda "quanto falta": pedido novo guarda QUANDO chega, e o preço guarda quanto foi vendido
 * e QUANDO.
 *
 * Exemplo:
 * ```ts
 * regras.pedidos(estado, agora)[0];              // o que pede, quanto paga, se dá para entregar
 * jogo.executar({ tipo: 'entregarPedido', em, vaga: 0 });
 * ```
 */
export interface Pedido {
  readonly itens: Produtos;
  readonly moedas: number;
  readonly experiencia: number;
}

/** Um lugar do quadro. */
export interface VagaDoQuadro {
  /** Quantos pedidos já passaram pelo quadro antes deste. É o que o faz nascer da semente. */
  readonly numero: number;
  readonly chegaEm: TempoDeJogo;
  readonly pedido: Pedido;
}

/** Quanto de um produto "pesava" no mercado quando foi vendido pela última vez. */
export interface VendaRecente {
  readonly peso: number;
  readonly em: TempoDeJogo;
}

export interface Negocio {
  readonly paiol: Produtos;
  readonly nivelDoPaiol: number;
  readonly experiencia: number;
  /** Culturas compradas com licença, na ordem. */
  readonly licencas: readonly IdCultura[];
  /** Sempre `VAGAS_NO_QUADRO`. */
  readonly quadro: readonly VagaDoQuadro[];
  readonly vendas: Readonly<Partial<Record<IdProduto, VendaRecente>>>;
}

export interface SituacaoDoPaiol {
  readonly usado: number;
  readonly cabe: number;
  /** Hora de avisar. Nada é jogado fora: o que não cabe fica no cesto. */
  readonly quaseCheio: boolean;
  /** `null` no máximo. */
  readonly precoDaMelhoria: number | null;
}

export interface ItemDoPedido {
  readonly produto: IdProduto;
  readonly pede: number;
  /** No cesto e no paiol, sem passar do que se pede. */
  readonly tem: number;
  /** `ninguem`: não há quem faça isto na fazenda. */
  readonly situacao: 'tem' | 'vem' | 'ninguem';
  /** A área que planta isto. */
  readonly setor: number | null;
}

export interface PedidoNoQuadro extends VagaDoQuadro {
  readonly itens: readonly ItemDoPedido[];
  /** O lugar dele na fila do paiol: 0 é o pedido da vez; `null`, o paiol ainda não guarda para ele. */
  readonly naFila: number | null;
  readonly jaChegou: boolean;
  /** O que ainda não há no cesto e no paiol juntos. */
  readonly falta: Produtos;
}

export interface PrecoDeHoje {
  readonly preco: number;
  /** 1 é o preço comum; de 0,7 (vendeu muito) a 1,3 (procura do dia). */
  readonly parte: number;
  readonly procura: boolean;
}

export interface SituacaoDoNivel {
  readonly nivel: number;
  readonly experiencia: number;
  /** Experiência em que este nível começou e a do próximo (`null` no último). */
  readonly desde: number;
  readonly proximo: number | null;
}

export interface OfertaDeLicenca {
  /** Uma ou duas para escolher. Vazio: não há nível sobrando ou já tem todas. */
  readonly culturas: readonly IdCultura[];
  /** O bicho que se pode escolher no lugar de uma cultura (Etapa 4). */
  readonly bicho?: IdBicho;
  readonly precoDoBicho?: number;
  readonly preco: number;
}

/** O preço de um produto hoje, ao lado do de sempre. */
export interface Cotacao {
  readonly hoje: number;
  /** O preço comum, sem a variação do dia. */
  readonly media: number;
  /** Se hoje se paga mais ou menos que o comum. Vazio é perto dele. */
  readonly tendencia: 'sobe' | 'desce' | '';
}

/** O que se quer saber de uma cultura antes de plantar. Sem terra adubada nem abelha. */
export interface FichaDaCultura extends Cotacao {
  readonly custo: number;
  /** Milissegundos até ficar pronta: sem regar, e regando logo que planta. */
  readonly tempo: number;
  readonly tempoRegada: number;
  /** Por canteiro, ao preço de hoje. */
  readonly lucro: number;
}
