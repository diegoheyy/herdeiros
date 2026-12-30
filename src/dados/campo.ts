import type { IdArvore } from '../contratos';

/** CAMPO (Etapa 5). Preços altos sobem por potência: n é quantos já tem. */
/** A primeira estrada abre com a fazenda deste tamanho. */
export const LOTES_PARA_A_ESTRADA = 9;
export const PRECO_DA_ESTRADA = 40;
/** Quanto a mais sai da colheita de um setor encostado na estrada: perto da sede o máximo, longe o mínimo. */
export const BONUS_DA_ESTRADA = { maximo: 40, minimo: 20, perto: 12, longe: 90 } as const;

/** A ordem em que os setores novos pegam cor. */
export const CORES_DOS_SETORES_NOVOS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

export const DADOS_DAS_ARVORES: Readonly<Record<IdArvore, { readonly muda: number; readonly crescer: number; readonly cada: number; readonly frutas: number; readonly venda: number }>> = {
  laranja: { muda: 1500, crescer: 1200, cada: 600, frutas: 8, venda: 120 },
  banana: { muda: 2600, crescer: 1800, cada: 900, frutas: 10, venda: 170 },
};

export const PRECO_DO_TRATOR = 16000;
export const PRECO_DO_NIVEL_DO_TRATOR = 3000;
/** Quadrados por tarefa: colhe e já planta cada um. */
export const QUADRADOS_DO_TRATOR = 24;
/** Cada nível encurta a tarefa: DURA x FOLGA / (FOLGA + nível). */
export const FOLGA_DO_TRATOR = 8;

/** O jogo só põe trator onde ele poupa pelo menos tantas pessoas. */
export const TRATOR_VALE_A_PENA = 1.5;

export const PRECO_DA_CARRETA = 7000;
export const PRECO_DO_NIVEL_DA_CARRETA = 2500;
export const FOLGA_DA_CARRETA = 8;

export const POTENCIA = { veiculo: 1.8, nivel: 1.5, lugar: 2, extra: 1.6 } as const;

export const VAGAS_POR_NIVEL_DO_LUGAR = 4;
export const PRECO_DO_NIVEL_DO_LUGAR = 1500;
export const PRECO_DA_ESTERQUEIRA = 1200;
/** Desenho: no máximo tantos bichos por lugar; o resto vira número. */
export const BICHOS_DESENHADOS = 6;
