import type { IdCriacao, IdCultura, IdProdutoDeBicho } from '../contratos';

/** BICHOS (Etapa 4). Mexeu aqui, rode `npm run robo` e olhe a tabela da Etapa 4. */

export interface DadosDaCriacao {
  /** Unidades do paiol por refeição e segundos até produzir. */
  readonly come: number;
  readonly segundos: number;
  readonly da: IdProdutoDeBicho;
  readonly esterco: number;
  readonly precoDoLugar: number;
  readonly precoDoBicho: number;
}

export const CRIACAO: Readonly<Record<IdCriacao, DadosDaCriacao>> = {
  vaca: { come: 3, segundos: 120, da: 'leite', esterco: 1, precoDoLugar: 800, precoDoBicho: 500 },
  porco: { come: 3, segundos: 180, da: 'trufa', esterco: 3, precoDoLugar: 1500, precoDoBicho: 900 },
};
/** A comida preferida, na ordem de preferência por quantidade. O porco ainda aceita qualquer sobra. */
export const COMIDA: Readonly<Record<IdCriacao, readonly IdCultura[]>> = { vaca: ['milho', 'trigo'], porco: ['batata', 'abobora'] };
export const BICHOS_POR_LUGAR = 6;
export const SUBIDA_DO_BICHO = 0.2;
/** Produtos que cada bicho deixa esperando antes de parar de comer. */
export const CABE_POR_BICHO = 4;

export const VENDA_DOS_BICHOS: Readonly<Record<IdProdutoDeBicho, number>> = { leite: 400, trufa: 600, mel: 200 };

export const PRECO_DA_COLMEIA = 500;
export const SUBIDA_DA_COLMEIA = 0.3;
export const MAX_DE_COLMEIAS = 6;
export const ALCANCE_DA_ABELHA = 6;
export const FLORES: readonly IdCultura[] = ['morango', 'abobora', 'feijao', 'tomate'];
/** Uma colheita visitada em cada tantas dá uma unidade a mais (4 = 25%) e um mel. */
export const UMA_EM = 4;
export const MEL_POR_COLMEIA = 8;

export const SEGUNDOS_PARA_CURTIR = 30;
export const COLHEITAS_ADUBADAS = 3;
/** O que o jogador escolhe deixar no paiol. `null` é não comer. */
export const RESERVAS = [0, 20, 50] as const;
