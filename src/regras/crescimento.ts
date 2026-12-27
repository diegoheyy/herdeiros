import { comoTempoDeJogo, type FaseDaPlanta, type Planta, type TempoDeJogo } from '../contratos';
import { DADOS_DAS_CULTURAS, PRESSA_DA_REGA, VIRA_BROTO, VIRA_GRANDINHA } from '../dados';

/** Tudo sobre uma planta é conta em cima de duas horas: quando foi plantada e quando foi regada. */

const crescimento = (planta: Planta) => DADOS_DAS_CULTURAS[planta.cultura].segundos * 1000;

export function prontaEm(planta: Planta): TempoDeJogo {
  const semRegar = planta.plantadaEm + crescimento(planta);
  if (planta.regadaEm === null) return comoTempoDeJogo(semRegar);
  const faltava = Math.max(0, semRegar - planta.regadaEm);
  return comoTempoDeJogo(Math.round(semRegar - faltava * PRESSA_DA_REGA));
}

export function faseDaPlanta(planta: Planta, agora: TempoDeJogo): FaseDaPlanta {
  if (agora >= prontaEm(planta)) return 3;
  const parte = parteCrescida(planta, agora);
  return parte >= VIRA_GRANDINHA ? 2 : parte >= VIRA_BROTO ? 1 : 0;
}

/** De 0 a 1. Não pula ao regar: segue de onde estava, só que mais depressa. */
function parteCrescida(planta: Planta, agora: TempoDeJogo): number {
  const total = crescimento(planta);
  const { plantadaEm, regadaEm } = planta;
  if (regadaEm === null || agora <= regadaEm) return (agora - plantadaEm) / total;
  const antes = (regadaEm - plantadaEm) / total;
  return antes + (1 - antes) * ((agora - regadaEm) / (prontaEm(planta) - regadaEm));
}

/** A terra fica molhada até a planta ficar pronta: cada planta se rega uma vez só. */
export function estaMolhada(planta: Planta, agora: TempoDeJogo): boolean {
  return planta.regadaEm !== null && agora < prontaEm(planta);
}
