import { comoTempoDeJogo, type IdCultura, type Planta, type Regras, type TempoDeJogo } from '../contratos';
import { PRESSA_DA_IRRIGACAO, PRESSA_DA_REGA, VIRA_BROTO, VIRA_GRANDINHA, type DadosDaCultura } from '../dados';

/** Tudo sobre uma planta é conta em cima de duas horas: quando foi plantada e quando foi regada. */

export function criarCrescimento(
  culturas: Readonly<Record<IdCultura, DadosDaCultura>>,
): Pick<Regras, 'prontaEm' | 'faseDaPlanta' | 'estaMolhada'> {
  const crescimento = (planta: Planta) => culturas[planta.cultura].segundos * 1000;

  function prontaEm(planta: Planta): TempoDeJogo {
    const semRegar = planta.plantadaEm + crescimento(planta);
    if (planta.regadaEm === null) return comoTempoDeJogo(semRegar);
    const faltava = Math.max(0, semRegar - planta.regadaEm);
    return comoTempoDeJogo(Math.round(semRegar - faltava * (planta.irrigada ? PRESSA_DA_IRRIGACAO : PRESSA_DA_REGA)));
  }

  const faseDaPlanta: Regras['faseDaPlanta'] = (planta, agora) => {
    if (agora >= prontaEm(planta)) return 3;
    const parte = parteCrescida(planta, agora);
    return parte >= VIRA_GRANDINHA ? 2 : parte >= VIRA_BROTO ? 1 : 0;
  };

  /** De 0 a 1. Não pula ao regar: segue de onde estava, só que mais depressa. */
  function parteCrescida(planta: Planta, agora: TempoDeJogo): number {
    const total = crescimento(planta);
    const { plantadaEm, regadaEm } = planta;
    if (regadaEm === null || agora <= regadaEm) return (agora - plantadaEm) / total;
    const antes = (regadaEm - plantadaEm) / total;
    return antes + (1 - antes) * ((agora - regadaEm) / (prontaEm(planta) - regadaEm));
  }

  /** A terra fica molhada até a planta ficar pronta: cada planta se rega uma vez só. */
  const estaMolhada: Regras['estaMolhada'] = (planta, agora) =>
    planta.regadaEm !== null && agora < prontaEm(planta);

  return { prontaEm, faseDaPlanta, estaMolhada };
}
