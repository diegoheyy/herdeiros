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

export type MotivoDaFabrica = 'andando' | 'escolher' | 'semFila' | 'falta' | 'paiolCheio';

export interface SituacaoDaFabrica {
  readonly fabrica: Fabrica;
  readonly motivo: MotivoDaFabrica;
  /** O que falta no paiol, quando o motivo é `falta`. */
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
