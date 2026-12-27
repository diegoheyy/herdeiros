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
export const CULTURAS = ['alface', 'cenoura', 'milho'] as const;
export type IdCultura = (typeof CULTURAS)[number];

/** 0 semente, 1 broto, 2 crescendo, 3 pronta para colher. */
export const FASES = [0, 1, 2, 3] as const;
export type FaseDaPlanta = (typeof FASES)[number];

export interface Planta {
  readonly cultura: IdCultura;
  readonly plantadaEm: TempoDeJogo;
  /** Última rega desta planta. O efeito no crescimento é decisão de `src/regras/`. */
  readonly regadaEm: TempoDeJogo | null;
}

/** Quantidade por cultura. Cultura ausente vale zero. */
export type Quantidades = Readonly<Partial<Record<IdCultura, number>>>;
