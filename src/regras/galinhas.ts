import { comoTempoDeJogo, type Estado, type Galinha, type SituacaoDaGalinha, type TempoDeJogo } from '../contratos';
import { RENDE_RACAO } from '../dados';

/** Tudo sobre uma galinha é conta em cima de quando ela comeu. Ninguém precisa avisar que o ovo saiu. */

export const COM_FOME: Galinha = { comeu: null };

export function botaEm({ comeu }: Galinha): TempoDeJogo | null {
  return comeu && comoTempoDeJogo(comeu.quando + RENDE_RACAO[comeu.racao].segundos * 1000);
}

export function situacaoDaGalinha(galinha: Galinha, agora: TempoDeJogo): SituacaoDaGalinha {
  const quando = botaEm(galinha);
  if (quando === null) return 'comFome';
  return agora >= quando ? 'comOvo' : 'chocando';
}

/** Ovos desta galinha que já estão no ninho. */
export function ovosDa(galinha: Galinha, agora: TempoDeJogo): number {
  return galinha.comeu && situacaoDaGalinha(galinha, agora) === 'comOvo' ? RENDE_RACAO[galinha.comeu.racao].ovos : 0;
}

export function ovosNoNinho({ galinheiro }: Pick<Estado, 'galinheiro'>, agora: TempoDeJogo): number {
  return galinheiro.galinhas.reduce((soma, g) => soma + ovosDa(g, agora), galinheiro.ovosGuardados);
}
