import type { Estado, Evento, IdCultura, Negocio, OfertaDeLicenca, SituacaoDoNivel } from '../contratos';
import { CASA_LIBERA, ORDEM_DAS_LICENCAS, PRECO_DAS_LICENCAS, XP_DOS_NIVEIS } from '../dados';

/** Nível é conta em cima da experiência; licença pendente é nível menos licenças compradas. */
export function nivelDe(experiencia: number): number {
  return 1 + XP_DOS_NIVEIS.filter((xp) => experiencia >= xp).length;
}

export function situacaoDoNivel({ negocio }: Estado): SituacaoDoNivel | null {
  if (!negocio) return null;
  const { experiencia } = negocio;
  const nivel = nivelDe(experiencia);
  return { nivel, experiencia, desde: nivel === 1 ? 0 : XP_DOS_NIVEIS[nivel - 2]!, proximo: XP_DOS_NIVEIS[nivel - 1] ?? null };
}

export function culturasLiberadas({ casa, negocio }: Estado): readonly IdCultura[] {
  const daCasa = CASA_LIBERA[casa].culturas;
  return negocio?.licencas.length ? [...daCasa, ...negocio.licencas] : daCasa;
}

export function ofertaDeLicenca({ negocio }: Estado): OfertaDeLicenca | null {
  if (!negocio) return null;
  const compradas = negocio.licencas.length;
  const sobra = nivelDe(negocio.experiencia) - 1 - compradas;
  const culturas = sobra > 0 ? ORDEM_DAS_LICENCAS.filter((c) => !negocio.licencas.includes(c)).slice(0, 2) : [];
  return { culturas, preco: PRECO_DAS_LICENCAS[compradas] ?? 0 };
}

/** Soma experiência e avisa cada nível que passar. */
export function comExperiencia(negocio: Negocio, quanto: number, eventos: Evento[]): Negocio {
  if (quanto <= 0) return negocio;
  const experiencia = negocio.experiencia + quanto;
  for (let nivel = nivelDe(negocio.experiencia) + 1; nivel <= nivelDe(experiencia); nivel++) {
    eventos.push({ tipo: 'subiuDeNivel', nivel });
  }
  return { ...negocio, experiencia };
}
