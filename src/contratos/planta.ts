import type { TempoDeJogo } from './tempo';

/**
 * PLANTA
 *
 * Guarda QUANDO foi plantada, nunca "quanto falta". A fase é conta, feita pelas regras na hora de
 * mostrar. Mil plantas custam o mesmo que uma, e tudo cresce com o jogo fechado.
 *
 * Exemplo:
 * ```ts
 * const pe: Planta = { cultura: 'alface', plantadaEm: agora, regadaEm: null };
 * regras.faseDaPlanta(pe, agora); // 0
 * ```
 */
/** As que a casa libera. */
export const CULTURAS = ['alface', 'cenoura', 'milho'] as const;
/** As que se compram com licença (Etapa 2), na ordem em que são oferecidas. */
export const CULTURAS_COM_LICENCA = ['tomate', 'batata', 'feijao', 'morango', 'abobora', 'trigo', 'cana'] as const;
export const TODAS_AS_CULTURAS = [...CULTURAS, ...CULTURAS_COM_LICENCA] as const;
export type IdCultura = (typeof TODAS_AS_CULTURAS)[number];

/** 0 semente, 1 broto, 2 crescendo, 3 pronta para colher. */
export const FASES = [0, 1, 2, 3] as const;
export type FaseDaPlanta = (typeof FASES)[number];

export interface Planta {
  readonly cultura: IdCultura;
  readonly plantadaEm: TempoDeJogo;
  /** Última rega desta planta. O efeito no crescimento é decisão de `src/regras/`. */
  readonly regadaEm: TempoDeJogo | null;
}

/** O que cabe no cesto e se vende: as culturas e o que a galinha bota. */
export const PRODUTOS = [...TODAS_AS_CULTURAS, 'ovo', 'leite', 'trufa', 'mel', 'laranja', 'banana'] as const;
export type IdProduto = (typeof PRODUTOS)[number];

/** Quantidade por produto. Produto ausente vale zero. */
export type Produtos = Readonly<Partial<Record<IdProduto, number>>>;

/** Quantidade por cultura. Cultura ausente vale zero. */
export type Quantidades = Readonly<Partial<Record<IdCultura, number>>>;
