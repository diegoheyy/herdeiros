import type { ChaveQuarto } from './gente';
import type { EnderecoQuadrado } from './medidas';
import type { IdCultura } from './planta';
import type { TempoDeJogo } from './tempo';

/**
 * ÁGUA, ENERGIA E SOLO (Etapa 7)
 *
 * Tudo mora em `estado.natureza`, que nasce com a primeira obra ou a primeira colheita com a etapa ligada.
 * Só soma: sem água, sem energia e com a força do solo em 0, a fazenda rende o que sempre rendeu.
 *
 * Água e energia são duas contas só, da fazenda toda. Como tudo aqui, guardam QUANTO havia e DESDE QUANDO:
 * o que se juntou depois é conta, e dá o mesmo com o jogo aberto ou fechado.
 *
 * Exemplo:
 * ```ts
 * jogo.executar({ tipo: 'porObra', em, obra: 'poco', canto: { x: 13, y: 4 } });
 * jogo.executar({ tipo: 'mudarRotacao', em, setor: 2, culturas: ['trigo', 'feijao'] });
 * ```
 */
export const OBRAS = ['poco', 'caixa', 'irrigador', 'placa', 'catavento', 'bateria'] as const;
export type IdObra = (typeof OBRAS)[number];
/** Quantos quadrados de lado, a partir do canto de cima. */
export const LADO_DA_OBRA: Readonly<Record<IdObra, 1 | 2>> = { poco: 2, caixa: 2, irrigador: 1, placa: 1, catavento: 2, bateria: 1 };
export const OBRAS_DA_AGUA = ['poco', 'caixa', 'irrigador'] as const satisfies readonly IdObra[];
export const OBRAS_DA_ENERGIA = ['placa', 'catavento', 'bateria'] as const satisfies readonly IdObra[];

export interface Obra {
  /** Não muda enquanto a obra existe, nem quando ela muda de lugar. */
  readonly id: number;
  readonly tipo: IdObra;
  /** O canto de cima. */
  readonly x: number;
  readonly y: number;
  readonly nivel: number;
}

/** O que havia guardado em `em`. Nunca passa do que cabe. */
export interface Estoque {
  readonly quanto: number;
  readonly em: TempoDeJogo;
}

/** A terra de um quarto. Ausente: força 0. */
export interface Solo {
  /** Em %, inteiro, de 0 ao teto. */
  readonly forca: number;
  /** A última cultura que contou para a força. */
  readonly ultima: IdCultura;
  /** Quantas colheitas seguidas de `ultima` desde a última mudança da força. */
  readonly vezes: number;
}

export interface Natureza {
  readonly obras: readonly Obra[];
  readonly agua: Estoque;
  readonly energia: Estoque;
  readonly solo: Readonly<Partial<Record<ChaveQuarto, Solo>>>;
}

/** Até quantas culturas uma horta alterna. */
export const CULTURAS_NA_ROTACAO = 3;

export interface SituacaoDoEstoque {
  readonly tem: number;
  readonly cabe: number;
  readonly porMinuto: number;
  /** Quanto se gasta por minuto, mais ou menos, com a fazenda como está. */
  readonly gastaPorMinuto: number;
}

export interface SituacaoDaObra {
  readonly obra: Obra;
  readonly precoDoNivel: number;
  /** O que faz neste nível e no próximo: por minuto, quanto guarda ou, no irrigador, o alcance em quadrados. */
  readonly faz: number;
  readonly fazDepois: number;
  /** De 0 a 1: quanto do sol ou do vento chega ali. 1 nas que não dependem do lugar. */
  readonly aproveita: number;
}

export interface OfertaDeObra {
  readonly tipo: IdObra;
  readonly preco: number;
  readonly faz: number;
}

export interface SituacaoDaNatureza {
  readonly agua: SituacaoDoEstoque;
  readonly energia: SituacaoDoEstoque;
  readonly obras: readonly SituacaoDaObra[];
  readonly ofertas: readonly OfertaDeObra[];
  /** Os mapas que já servem para esta fazenda, além do das áreas. */
  readonly mapas: readonly Exclude<IdMapa, 'setores'>[];
  /** O máximo da força do solo, em %. */
  readonly tetoDoSolo: number;
}

/** O que mudaria com a obra ali, antes de pagar. */
export interface PreviaDaObra {
  readonly pode: boolean;
  readonly aproveita: number;
  readonly faz: number;
  /** Só no irrigador: os quadrados que ele molha, e quantos já eram molhados por outro. */
  readonly alcanca: readonly EnderecoQuadrado[];
  readonly repetidos: number;
}

export const MAPAS = ['setores', 'agua', 'energia', 'solo'] as const;
export type IdMapa = (typeof MAPAS)[number];

/** Um pedaço colorido do mapa. `valor` vai de 0 (ruim) a 1 (bom). */
export interface ManchaDoMapa {
  readonly canto: EnderecoQuadrado;
  readonly lado: number;
  readonly valor: number;
}

export type ConselhoDoMapa =
  | { readonly tipo: 'porObra'; readonly obra: IdObra; readonly canto: EnderecoQuadrado | null }
  | { readonly tipo: 'mudarObra'; readonly obra: number }
  | { readonly tipo: 'ligarRotacao'; readonly setor: number };

export interface MapaColorido {
  readonly manchas: readonly ManchaDoMapa[];
  /** O pior ponto, e o que o resolve. `null`: está tudo bem. */
  readonly pior: { readonly onde: EnderecoQuadrado; readonly conselho: ConselhoDoMapa } | null;
}

export const casasDaObra = ({ tipo, x, y }: Pick<Obra, 'tipo' | 'x' | 'y'>): readonly EnderecoQuadrado[] => {
  const lado = LADO_DA_OBRA[tipo];
  return Array.from({ length: lado * lado }, (_, i) => ({ x: x + (i % lado), y: y + Math.floor(i / lado) }));
};
