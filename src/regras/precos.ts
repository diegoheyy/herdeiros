import {
  LOTE_DA_SEDE,
  loteGuardado,
  mesmoLugar,
  vizinhosDoLote,
  type EnderecoLote,
  type Estado,
  type IdFerramenta,
  type IdMelhoria,
} from '../contratos';
import {
  CESTO_NO_COMECO,
  CESTO_POR_NIVEL,
  FOLGA_DO_COMECO,
  NIVEIS_DA_MAO,
  NIVEIS_DO_CESTO,
  NIVEIS_DO_REGADOR,
  PRECO_DO_SEGUNDO_LOTE,
  PRECO_DA_MELHORIA,
  SUBIDA_DO_LOTE,
  SUBIDA_POR_NIVEL,
} from '../dados';

export const NIVEL_MAXIMO: Readonly<Record<IdMelhoria, number>> = {
  mao: NIVEIS_DA_MAO.length,
  cesto: NIVEIS_DO_CESTO,
  regador: NIVEIS_DO_REGADOR,
};

export function eDoJogador(estado: Estado, endereco: EnderecoLote): boolean {
  return loteGuardado(estado, endereco)?.dono ?? false;
}

function quantosLotes(estado: Estado): number {
  let quantos = 0;
  for (const lote of Object.values(estado.lotes)) if (lote.dono) quantos++;
  return quantos;
}

export function precoDoLote(estado: Estado, endereco: EnderecoLote): number | null {
  if (mesmoLugar(endereco, LOTE_DA_SEDE) || eDoJogador(estado, endereco)) return null;
  if (!vizinhosDoLote(endereco).some((vizinho) => eDoJogador(estado, vizinho))) return null;
  const parte = (quantosLotes(estado) + FOLGA_DO_COMECO) / (1 + FOLGA_DO_COMECO);
  return redondo(PRECO_DO_SEGUNDO_LOTE * parte ** SUBIDA_DO_LOTE);
}

export function precoDaMelhoria(estado: Estado, melhoria: IdMelhoria): number | null {
  const nivel = estado.melhorias[melhoria];
  if (nivel >= NIVEL_MAXIMO[melhoria]) return null;
  return Math.round(PRECO_DA_MELHORIA[melhoria] * (1 + SUBIDA_POR_NIVEL) ** nivel);
}

/** Preço de placa: só os três primeiros algarismos contam (1213 vira 1210). */
function redondo(preco: number): number {
  const casa = 10 ** Math.max(0, Math.floor(Math.log10(preco)) - 2);
  return Math.round(preco / casa) * casa;
}

export function alcance(estado: Estado, ferramenta: IdFerramenta): number {
  if (ferramenta === 'regador') return 1 + estado.melhorias.regador;
  return 1 + NIVEIS_DA_MAO.slice(0, estado.melhorias.mao).filter((nivel) => nivel.includes(ferramenta)).length;
}

export function tamanhoDoCesto(estado: Estado): number {
  return CESTO_NO_COMECO + CESTO_POR_NIVEL * estado.melhorias.cesto;
}
