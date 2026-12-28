import { BICHOS, type Estado, type Evento, type IdCultura, type Negocio, type OfertaDeLicenca, type SituacaoDoNivel } from '../contratos';
import { casaLibera, LICENCA_DO_BICHO, ORDEM_DAS_LICENCAS, PRECO_DAS_LICENCAS, XP_DOS_NIVEIS } from '../dados';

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
  const daCasa = casaLibera(casa).culturas;
  return negocio?.licencas.length ? [...daCasa, ...negocio.licencas] : daCasa;
}

export function ofertaDeLicenca({ negocio, bichos }: Estado, comBichos = false, comCafe = false): OfertaDeLicenca | null {
  if (!negocio) return null;
  const compradas = negocio.licencas.length;
  const sobra = nivelDe(negocio.experiencia) - 1 - compradas;
  const culturas = sobra > 0 ? ORDEM_DAS_LICENCAS.filter((c) => (c !== 'cafe' || comCafe) && !negocio.licencas.includes(c)).slice(0, 2) : [];
  // Os bichos vêm um de cada vez, na ordem.
  const proximo = comBichos ? BICHOS.find((b) => !bichos?.licencas.includes(b)) : undefined;
  const bicho = proximo && nivelDe(negocio.experiencia) >= LICENCA_DO_BICHO[proximo].nivel ? proximo : undefined;
  return { culturas, preco: PRECO_DAS_LICENCAS[compradas] ?? 0, ...(bicho && { bicho, precoDoBicho: LICENCA_DO_BICHO[bicho].preco }) };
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
