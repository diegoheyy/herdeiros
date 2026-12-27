import type { IdBicho, IdCriacao, IdCultura, IdProdutoDeBicho } from '../contratos';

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
  vaca: { come: 3, segundos: 60, da: 'leite', esterco: 2, precoDoLugar: 500, precoDoBicho: 500 },
  porco: { come: 3, segundos: 180, da: 'trufa', esterco: 4, precoDoLugar: 1000, precoDoBicho: 900 },
};
/** A comida preferida, na ordem de preferência por quantidade. O porco ainda aceita qualquer sobra. */
export const COMIDA: Readonly<Record<IdCriacao, readonly IdCultura[]>> = { vaca: ['milho', 'trigo'], porco: ['batata', 'abobora'] };
/**
 * A licença de cada bicho aparece junto das culturas quando a fazenda chega ao nível dele. Não gasta a
 * licença do nível: quem escolhe bicho não fica sem cultura.
 */
export const LICENCA_DO_BICHO: Readonly<Record<IdBicho, { readonly nivel: number; readonly preco: number }>> = {
  abelha: { nivel: 2, preco: 300 },
  vaca: { nivel: 3, preco: 350 },
  porco: { nivel: 4, preco: 900 },
};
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

export const SEGUNDOS_PARA_CURTIR = 10;
export const COLHEITAS_ADUBADAS = 3;
/** O que o jogador escolhe deixar no paiol. `null` é não comer. */
export const RESERVAS = [0, 20, 50] as const;
