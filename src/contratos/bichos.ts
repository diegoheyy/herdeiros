import type { ChaveQuarto } from './gente';
import type { EnderecoQuadrado } from './medidas';
import type { TempoDeJogo } from './tempo';

/**
 * BICHOS (Etapa 4)
 *
 * Tudo mora em `estado.bichos`, que só existe depois da primeira licença de bicho. Vaca e porco
 * comem sozinhos do paiol, só o que passa da reserva que o jogador escolheu; a abelha trabalha nas
 * colheitas em volta da caixa. Tudo por horário: guarda QUANDO comeu, nunca "quanto falta".
 *
 * Exemplo:
 * ```ts
 * jogo.executar({ tipo: 'comprarLicencaDeBicho', em, bicho: 'vaca' });
 * jogo.executar({ tipo: 'porLugar', em, lugar: 'curral', quarto: '0,0:3' });
 * jogo.executar({ tipo: 'reservarRacao', em, bicho: 'vaca', reserva: 20 });
 * ```
 */
/** Na ordem em que as licenças são oferecidas. */
export const BICHOS = ['abelha', 'vaca', 'porco'] as const;
export type IdBicho = (typeof BICHOS)[number];
/** Os que comem e moram num lugar. */
export type IdCriacao = 'vaca' | 'porco';
export type IdLugar = 'curral' | 'chiqueiro';
export const LUGAR_DO_BICHO: Readonly<Record<IdCriacao, IdLugar>> = { vaca: 'curral', porco: 'chiqueiro' };
export const PRODUTOS_DOS_BICHOS = ['leite', 'trufa', 'mel'] as const;
export type IdProdutoDeBicho = (typeof PRODUTOS_DOS_BICHOS)[number];

export interface Bicho {
  /** `null`: com fome. */
  readonly comeu: TempoDeJogo | null;
}

export interface Bichos {
  readonly licencas: readonly IdBicho[];
  /** O quarto (6 x 6) de cada lugar. Ausente: ainda não foi posto. */
  readonly lugares: Readonly<Partial<Record<IdLugar, ChaveQuarto>>>;
  readonly vacas: readonly Bicho[];
  readonly porcos: readonly Bicho[];
  /** Uma caixa de abelha por quadrado. */
  readonly colmeias: readonly EnderecoQuadrado[];
  /** Quanto de cada comida fica guardado no paiol. `null`: não come. */
  readonly reserva: Readonly<Record<IdCriacao, number | null>>;
  /** Produzido e esperando ser recolhido. */
  readonly pronto: Readonly<Record<IdProdutoDeBicho, number>>;
  /** Na esterqueira, virando adubo desde `curtindoDesde`. */
  readonly esterco: number;
  readonly curtindoDesde: TempoDeJogo;
  readonly adubo: number;
  /** Etapa 5. Outros currais e chiqueiros, e os níveis (cada um dá mais vagas). */
  readonly mais?: readonly OutroLugar[];
  readonly niveis?: Readonly<Partial<Record<IdLugar, number>>>;
  /** Nível da esterqueira: cada um curte mais depressa. */
  readonly esterqueira?: number;
}

export interface OutroLugar {
  readonly lugar: IdLugar;
  readonly quarto: ChaveQuarto;
  readonly nivel: number;
}

export interface SituacaoDosBichos {
  /** Preço do lugar (ou da próxima caixa); `null` se não dá para pôr outro. */
  readonly precoDoLugar: Readonly<Record<IdLugar, number | null>>;
  readonly precoDaColmeia: number | null;
  readonly precoDoBicho: Readonly<Record<IdCriacao, number | null>>;
  /** Adubo pronto agora. */
  readonly adubo: number;
  readonly esterco: number;
}

/** Algo dos bichos parado, e por quê. `quadrado`: o canto do quarto ou a caixa; na esterqueira não conta. */
export interface AvisoDeBicho {
  readonly o: IdLugar | 'colmeia' | 'esterqueira';
  readonly quadrado: EnderecoQuadrado;
  readonly motivo: 'escolher' | 'falta' | 'flor' | 'adubo';
}
