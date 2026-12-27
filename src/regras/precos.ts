import {
  LOTE_DA_SEDE,
  QUARTOS,
  eEstrada,
  loteDoQuadrado,
  loteGuardado,
  lotesDoJogador,
  mesmoLugar,
  quartoDoQuadrado,
  vizinhosDoLote,
  vizinhosDoQuarto,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Estado,
  type IdFerramenta,
  type IdMelhoria,
  type IdQuarto,
  type NivelDaCasa,
} from '../contratos';
import {
  CASA_LIBERA,
  CESTO_NO_COMECO,
  CESTO_POR_NIVEL,
  FOLGA_DO_COMECO,
  NIVEIS_DO_CESTO,
  NIVEIS_DO_REGADOR,
  PRECO_DA_CASA,
  PRECO_DA_GALINHA,
  PRECO_DA_MELHORIA,
  PRECO_DOS_QUARTOS,
  PRECO_DO_SEGUNDO_LOTE,
  SUBIDA_DA_GALINHA,
  SUBIDA_DO_LOTE,
  SUBIDA_POR_NIVEL,
  type Ajustes,
} from '../dados';

const nivelMaximo = ({ niveisDaMao }: Ajustes): Readonly<Record<IdMelhoria, number>> => ({
  mao: niveisDaMao.length,
  cesto: NIVEIS_DO_CESTO,
  regador: NIVEIS_DO_REGADOR,
});

export function temOLote(estado: Estado, endereco: EnderecoLote): boolean {
  return loteGuardado(estado, endereco)?.dono ?? false;
}

export function eDoJogador(estado: Estado, quadrado: EnderecoQuadrado): boolean {
  if (eEstrada(quadrado)) return false;
  const quarto = quartoDoQuadrado(quadrado);
  return temOLote(estado, loteDoQuadrado(quadrado)) && (quarto === null || estado.quartos[quarto]);
}

export const temTodosOsQuartos = (estado: Estado): boolean => estado.quartos.every(Boolean);

export function precoDoQuarto(estado: Estado, quarto: IdQuarto): number | null {
  if (estado.quartos[quarto] || !vizinhosDoQuarto(quarto).some((v) => estado.quartos[v])) return null;
  const comprados = QUARTOS.filter((q) => estado.quartos[q]).length - 1;
  return PRECO_DOS_QUARTOS[comprados]!;
}

export function proximaCasa({ casa }: Estado): { nivel: NivelDaCasa; preco: number } | null {
  if (casa === 3) return null;
  const nivel = casa === 1 ? 2 : 3;
  return { nivel, preco: PRECO_DA_CASA[nivel] };
}

export function precoDaGalinha({ casa, galinheiro }: Estado): number | null {
  const tem = galinheiro.galinhas.length;
  if (!galinheiro.arrumado || tem >= CASA_LIBERA[casa].galinhas) return null;
  // A primeira veio de graça.
  return Math.round(PRECO_DA_GALINHA * (1 + SUBIDA_DA_GALINHA) ** (tem - 1));
}

export function precoDoLote(estado: Estado, endereco: EnderecoLote): number | null {
  if (mesmoLugar(endereco, LOTE_DA_SEDE) || temOLote(estado, endereco) || !temTodosOsQuartos(estado)) return null;
  if (!vizinhosDoLote(endereco).some((vizinho) => temOLote(estado, vizinho))) return null;
  const parte = (lotesDoJogador(estado).length + FOLGA_DO_COMECO) / (1 + FOLGA_DO_COMECO);
  return redondo(PRECO_DO_SEGUNDO_LOTE * parte ** SUBIDA_DO_LOTE);
}

export function precoDaMelhoria(ajustes: Ajustes, estado: Estado, melhoria: IdMelhoria): number | null {
  const nivel = estado.melhorias[melhoria];
  if (nivel >= nivelMaximo(ajustes)[melhoria]) return null;
  return Math.round(PRECO_DA_MELHORIA[melhoria] * (1 + SUBIDA_POR_NIVEL) ** nivel);
}

/** Preço de placa: só os três primeiros algarismos contam (1213 vira 1210). */
function redondo(preco: number): number {
  const casa = 10 ** Math.max(0, Math.floor(Math.log10(preco)) - 2);
  return Math.round(preco / casa) * casa;
}

export function alcance({ ladoNoComeco, niveisDaMao }: Ajustes, estado: Estado, ferramenta: IdFerramenta): number {
  const comeco = ladoNoComeco[ferramenta] ?? 1;
  if (ferramenta === 'regador') return comeco + estado.melhorias.regador;
  return comeco + niveisDaMao.slice(0, estado.melhorias.mao).filter((nivel) => nivel.includes(ferramenta)).length;
}

export function tamanhoDoCesto(estado: Estado): number {
  return CESTO_NO_COMECO + CESTO_POR_NIVEL * estado.melhorias.cesto;
}
