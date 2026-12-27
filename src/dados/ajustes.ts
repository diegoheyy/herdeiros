import type { IdCultura, IdFerramenta } from '../contratos';
import { DADOS_DAS_CULTURAS, type DadosDaCultura } from './culturas';
import { NIVEIS_DA_MAO } from './melhorias';

/** O que muda de número entre o jogo da primeira versão e o `comecoNovo`. O resto vale para os dois. */
export interface Ajustes {
  readonly culturas: Readonly<Record<IdCultura, DadosDaCultura>>;
  /** Lado do que a ferramenta pega sem nenhuma melhoria. Quem não está aqui começa em 1. */
  readonly ladoNoComeco: Readonly<Partial<Record<IdFerramenta, number>>>;
  /** Mesmo formato de `NIVEIS_DA_MAO`. */
  readonly niveisDaMao: readonly (readonly IdFerramenta[])[];
  /** Quanto a caminhonete demora para vender e voltar. 0: a moeda entra na hora. */
  readonly segundosDaViagem: number;
}

export const AJUSTES_DE_ANTES: Ajustes = {
  culturas: DADOS_DAS_CULTURAS,
  ladoNoComeco: {},
  niveisDaMao: NIVEIS_DA_MAO,
  segundosDaViagem: 0,
};

export const AJUSTES_DO_COMECO_NOVO: Ajustes = {
  culturas: { ...DADOS_DAS_CULTURAS, alface: { ...DADOS_DAS_CULTURAS.alface, segundos: 17 } },
  /** A foice: de um em um, limpar era trabalho e não prazer. */
  ladoNoComeco: { pano: 2 },
  /** Como a foice já começa em 2 x 2, o nível 3 cuida só da enxada. Dali em diante andam juntas. */
  niveisDaMao: NIVEIS_DA_MAO.map((nivel, i) => (i === 2 ? ['enxada'] : nivel)),
  segundosDaViagem: 8,
};
