import type { IdLugar } from './bichos';
import type { ChaveQuarto } from './gente';
import type { EnderecoQuadrado } from './medidas';
import type { IdCultura } from './planta';
import type { TempoDeJogo } from './tempo';
import type { Viagem } from './viagem';

/**
 * CAMPO (Etapa 5): setores, estradas, pomar, trator e carreta.
 *
 * Mora em `estado.campo`, que nasce nas regras quando a casa fica com varanda. Os setores são listas
 * de quartos (6 x 6), como as áreas dos ajudantes: quem está num setor tem a área dele.
 */
export const TIPOS_DE_SETOR = ['horta', 'pomar', 'pasto'] as const;
export type TipoDeSetor = (typeof TIPOS_DE_SETOR)[number];
export const CORES_DE_SETOR = 8;

export interface Setor {
  /** Não muda enquanto o setor existe. */
  readonly id: number;
  readonly tipo: TipoDeSetor;
  /** Vazio: a tela chama pelo tipo e número. */
  readonly nome: string;
  /** 0 a CORES_DE_SETOR - 1. */
  readonly cor: number;
  readonly quartos: readonly ChaveQuarto[];
  /** O que se planta na horta. */
  readonly cultura: IdCultura;
  /** As culturas que a horta alterna, na ordem (Etapa 7). Ausente: só `cultura`. */
  readonly rotacao?: readonly IdCultura[];
}

export const ARVORES = ['laranja', 'banana'] as const;
export type IdArvore = (typeof ARVORES)[number];

/** Ocupa 2 x 2 a partir de (x, y), tudo dentro de um quarto. */
export interface Arvore {
  readonly tipo: IdArvore;
  readonly x: number;
  readonly y: number;
  readonly plantadaEm: TempoDeJogo;
  /** Quando a fruta fica no ponto; anda para a frente a cada colheita. */
  readonly prontaEm: TempoDeJogo;
}

export interface EquipeDaArea {
  /** Quantas pessoas dão conta da área, além dos tratores que já estão nela. */
  readonly precisa: number;
  readonly tem: number;
  /** `vale`: o serviço de quantas pessoas ele faz. */
  readonly tratores: readonly { readonly ajudante: number; readonly trator: number; readonly nivel: number; readonly vale: number }[];
  /** Quantas pessoas vale o próximo trator parado; `null` se não há nenhum. */
  readonly tratorVale: number | null;
  /** Há serviço aqui para mais um trator. */
  readonly pedeTrator: boolean;
}

export type GargaloDoSetor =
  | 'andando'
  | 'semAjudantes'
  | 'faltaGente'
  | 'semDinheiro'
  | 'paiolCheio'
  | 'faltaAdubo'
  | 'semEstrada'
  | 'semArvores';

export interface PainelDoSetor {
  readonly setor: Setor;
  /** Moedas por minuto, mais ou menos. */
  readonly porMinuto: number;
  readonly gargalo: GargaloDoSetor;
  readonly equipe: EquipeDaArea;
  /** Quanto a estrada acrescenta, em %. */
  readonly bonus: number;
  readonly casas: number;
  readonly plantadas: number;
  readonly prontas: number;
  readonly vazias: number;
  readonly arvores: number;
}

export interface SituacaoDoCampo {
  readonly precoDoTrator: number;
  /** Preço do próximo nível de cada trator. */
  readonly precoDoNivelDoTrator: readonly number[];
  /** `null` com ela já comprada. */
  readonly precoDaCarreta: number | null;
  readonly precoDoNivelDaCarreta: number | null;
  /** Há estrada ligada à sede. */
  readonly temEstrada: boolean;
  readonly tratoresLivres: number;
  readonly precoDoNivelDoLugar: Readonly<Record<IdLugar, number | null>>;
  /** Na ordem de `bichos.mais`. */
  readonly precoDoNivelDosOutros: readonly number[];
  readonly precoDeOutroLugar: Readonly<Record<IdLugar, number | null>>;
  readonly precoDaEsterqueira: number | null;
}

export interface PreviaDaEstrada {
  readonly quadrados: readonly EnderecoQuadrado[];
  readonly custo: number;
  /** Plantas que saem do caminho (a semente volta). */
  readonly plantas: number;
  readonly setores: readonly { readonly id: number; readonly antes: number; readonly depois: number }[];
  /** Dos quadrados novos, os que não chegam na casa: ali a rua não vale nada ainda. */
  readonly soltos: number;
}

export interface Campo {
  readonly setores: readonly Setor[];
  /** Quadrados de estrada do jogador, "x,y". */
  readonly estradas: readonly string[];
  readonly arvores: readonly Arvore[];
  /** Um número por trator comprado: o nível dele. */
  readonly tratores: readonly number[];
  /** `null`: sem carreta. */
  readonly carreta: number | null;
  readonly viagemDaCarreta: Viagem | null;
}
