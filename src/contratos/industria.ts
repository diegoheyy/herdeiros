import type { EnderecoQuadrado } from './medidas';
import type { IdFeito, IdProduto, Produtos } from './planta';
import type { TempoDeJogo } from './tempo';

/**
 * FÁBRICAS E MARCA (Etapa 6)
 *
 * Tudo mora em `estado.industria`, que nasce com a primeira fábrica. Há no máximo uma de cada tipo, com
 * níveis sem fim: cada nível faz mais de uma vez, no mesmo tempo. Elas usam o paiol, só o que passa da
 * reserva que o jogador escolheu, e devolvem o feito para o paiol. Tudo por horário: guarda QUANDO
 * termina, nunca "quanto falta".
 *
 * Exemplo:
 * ```ts
 * jogo.executar({ tipo: 'porFabrica', em, fabrica: 'moinho', canto: { x: 13, y: 4 } });
 * jogo.executar({ tipo: 'reservarFabrica', em, fabrica: 'moinho', reserva: 20 });
 * jogo.executar({ tipo: 'fazerNaFabrica', em, receita: 'fuba', vezes: 10 });
 * ```
 */
export const FABRICAS = ['moinho', 'queijaria', 'engenho', 'cozinha', 'forno', 'torrefacao'] as const;
export type IdFabrica = (typeof FABRICAS)[number];
/** Ocupa 3 x 3 a partir do canto. */
export const LADO_DA_FABRICA = 3;

export interface PedidoDaFila {
  readonly receita: IdFeito;
  /** Quantos ainda faltam fazer. */
  readonly vezes: number;
  /** Foi o ajudante que pôs: ele tira se não der para fazer. */
  readonly auto?: true;
}

export interface Fornada {
  readonly receita: IdFeito;
  readonly vezes: number;
  /** O que saiu do paiol: volta se a fábrica for vendida no meio. */
  readonly usou: Produtos;
  readonly terminaEm: TempoDeJogo;
  /** Começou com energia (Etapa 7): rende a mais. */
  readonly energia?: true;
  /** Já terminou e espera lugar no paiol. */
  readonly pronta?: true;
}

export interface Fabrica {
  readonly tipo: IdFabrica;
  /** O canto de cima. */
  readonly x: number;
  readonly y: number;
  readonly nivel: number;
  readonly fila: readonly PedidoDaFila[];
  readonly fornada: Fornada | null;
  /** Quanto de cada coisa fica guardado no paiol. `null`: o jogador ainda não deixou usar. */
  readonly reserva: number | null;
}

export const CORES_DA_MARCA = 8;
export const DESENHOS_DA_MARCA = ['folha', 'sol', 'galinha', 'vaca', 'flor', 'trevo', 'estrela', 'coracao'] as const;
export type IdDesenhoDaMarca = (typeof DESENHOS_DA_MARCA)[number];
export const LETRAS_DA_MARCA = 16;
/** O desenho de cada um, como caminho de SVG em 24 x 24: serve ao mapa e à tela. */
export const TRACO_DA_MARCA: Readonly<Record<IdDesenhoDaMarca, string>> = {
  folha: 'M4 21C2 10 9 3 21 3C21 14 15 21 7 18.5L4 21Z',
  sol: 'M7.0 12.0a5 5 0 1 0 10.0 0a5 5 0 1 0 -10.0 0ZM19.0 13.1L23.0 12.8L23.0 11.2L19.0 10.9ZM16.2 17.7L19.2 20.3L20.3 19.2L17.7 16.2ZM10.9 19.0L11.2 23.0L12.8 23.0L13.1 19.0ZM6.3 16.2L3.7 19.2L4.8 20.3L7.8 17.7ZM5.0 10.9L1.0 11.2L1.0 12.8L5.0 13.1ZM7.8 6.3L4.8 3.7L3.7 4.8L6.3 7.8ZM13.1 5.0L12.8 1.0L11.2 1.0L10.9 5.0ZM17.7 7.8L20.3 4.8L19.2 3.7L16.2 6.3Z',
  galinha: 'M3 9C6 9 7 12 9.500 12C12 12 12 9 12.500 6.500C13 4 14.500 2.500 16.500 2.500C18 2.500 19 3.400 19.300 4.800L22 6.500L19.300 7.800C19.800 14 16.500 18.500 11 18.500C6 18.500 3 15 3 9ZM9 18H10.800V22H9ZM12.600 18H14.400V22H12.600Z',
  vaca: 'M5.500 6.500L1.500 4.500C1 8 2.500 9.800 5 10V13C5 14.500 5.700 15.800 6.700 16.800C6.300 20 8.800 22 12 22C15.200 22 17.700 20 17.300 16.800C18.300 15.800 19 14.500 19 13V10C21.500 9.800 23 8 22.500 4.500L18.500 6.500C16.800 4.800 14.600 4 12 4C9.400 4 7.200 4.800 5.500 6.500Z',
  flor: 'M8.2 5.8a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0ZM14.1 10.1a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0ZM11.8 17.0a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0ZM4.6 17.0a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0ZM2.3 10.1a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0ZM10.4 12.0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z',
  trevo: 'M7.4 6.6a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0ZM2.2 13.2a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0ZM12.6 13.2a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0ZM11 12H13L14.200 22H9.800Z',
  estrela: 'M12.0 2.1L14.7 8.9L22.0 9.4L16.4 14.0L18.2 21.1L12.0 17.2L5.8 21.1L7.6 14.0L2.0 9.4L9.3 8.9Z',
  coracao: 'M12 21C5 16 2 12.500 2 8.500C2 5.400 4.400 3 7.300 3C9.200 3 11 4 12 5.700C13 4 14.800 3 16.700 3C19.600 3 22 5.400 22 8.500C22 12.500 19 16 12 21Z',
};
/** Fundo do rótulo. O desenho por cima é sempre creme. */
export const COR_DA_MARCA = ['#c4483a', '#3f73ad', '#5f8f35', '#c98a1f', '#7d5599', '#24857c', '#b04a74', '#6e5a48'] as const;

export interface Marca {
  /** Texto do jogador: mostrar sempre como texto puro. */
  readonly nome: string;
  readonly cor: number;
  readonly desenho: IdDesenhoDaMarca;
}

export interface Industria {
  readonly fabricas: readonly Fabrica[];
  readonly marca: Marca | null;
  /** Só sobe. */
  readonly fama: number;
}

/** `guardado`: o ingrediente está no paiol, mas é de um pedido. */
export type MotivoDaFabrica = 'andando' | 'escolher' | 'semFila' | 'falta' | 'guardado' | 'paiolCheio';

export interface SituacaoDaFabrica {
  readonly fabrica: Fabrica;
  readonly motivo: MotivoDaFabrica;
  /** O que falta no paiol, quando o motivo é `falta` ou `guardado`. */
  readonly falta: IdProduto | null;
  readonly precoDoNivel: number;
  /** Quantos faz de uma vez, neste nível e no próximo. */
  readonly porVez: number;
  readonly porVezDepois: number;
  readonly dura: number;
}

export interface OfertaDeFabrica {
  readonly tipo: IdFabrica;
  readonly preco: number;
  /** O que ainda não se produz e impede de usar esta fábrica. `null`: dá para comprar. */
  readonly falta: IdProduto | null;
}

export interface FichaDaReceita {
  readonly receita: IdFeito;
  /** O ingrediente que se usaria agora, com o que há no paiol. */
  readonly usa: readonly { readonly produto: IdProduto; readonly quanto: number; readonly tem: number; readonly outros: readonly IdProduto[] }[];
  readonly venda: number;
  /** Quanto os ingredientes valeriam vendidos como estão. */
  readonly cru: number;
  /** Quantos dá para fazer já, respeitando a reserva. */
  readonly daPara: number;
}

/** Um passo de uma cadeia, do campo ao pote. */
export interface PassoDaCadeia {
  readonly produto: IdProduto;
  /** `null`: vem da terra ou dos bichos. */
  readonly fabrica: IdFabrica | null;
  readonly tem: number;
  readonly motivo: MotivoDaFabrica | 'semFabrica' | 'naoProduz' | 'pouco';
}

export interface Cadeia {
  readonly passos: readonly PassoDaCadeia[];
  /** Posição do passo que segura os outros; `null` com tudo andando. */
  readonly trava: number | null;
}

export interface SituacaoDaIndustria {
  readonly ofertas: readonly OfertaDeFabrica[];
  readonly fabricas: readonly SituacaoDaFabrica[];
  readonly marca: Marca | null;
  readonly fama: number;
  /** Quanto a fama acrescenta ao preço do que é feito, em %. */
  readonly bonus: number;
  /** Fama para o próximo 1%. */
  readonly proximo: number;
}

/** Sem espaço sobrando nem caractere de controle, e no máximo `LETRAS_DA_MARCA` letras. */
export function limparMarca(texto: string): string {
  const limpo = texto.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim();
  return Array.from(limpo).slice(0, LETRAS_DA_MARCA).join('').trim();
}

export const casasDaFabrica = ({ x, y }: EnderecoQuadrado): readonly EnderecoQuadrado[] =>
  Array.from({ length: LADO_DA_FABRICA ** 2 }, (_, i) => ({ x: x + (i % LADO_DA_FABRICA), y: y + Math.floor(i / LADO_DA_FABRICA) }));
