import {
  LOTE_DA_SEDE,
  QUARTOS,
  eEstrada,
  loteDoQuadrado,
  noQuintalDaCasa,
  parteDoQuintal,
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
  NIVEL_DO_CAMINHAO,
  NIVEL_DO_SOBRADO,
} from '../contratos';
import {
  CESTO_DO_CAMINHAO,
  CESTO_NO_COMECO,
  CESTO_POR_NIVEL,
  FOLGA_DO_COMECO,
  LADO_NO_COMECO,
  NIVEIS_DA_MAO,
  NIVEIS_DO_CESTO,
  NIVEIS_DO_REGADOR,
  FOLGA_DA_CASA,
  PRECO_DA_CASA,
  PRECO_DO_SOBRADO,
  SUBIDA_DA_CASA,
  casaLibera,
  PRECO_DA_GALINHA,
  PRECO_DA_MELHORIA,
  PRECO_DOS_QUARTOS,
  POTENCIA,
  PRECO_DO_SEGUNDO_LOTE,
  SUBIDA_DA_GALINHA,
  SUBIDA_DA_GALINHA_A_MAIS,
  SUBIDA_DO_LOTE,
  SUBIDA_POR_NIVEL,
  VAGAS_A_MAIS_DE_GALINHA,
} from '../dados';

const NIVEL_MAXIMO: Readonly<Record<IdMelhoria, number>> = {
  mao: NIVEIS_DA_MAO.length,
  cesto: NIVEIS_DO_CESTO,
  regador: NIVEIS_DO_REGADOR,
};

export function temOLote(estado: Estado, endereco: EnderecoLote): boolean {
  return loteGuardado(estado, endereco)?.dono ?? false;
}

/** Terra em que o jogador trabalha e constrói. A estrada não é de ninguém, e o quintal é chão da casa. */
export function eDoJogador(estado: Estado, quadrado: EnderecoQuadrado): boolean {
  if (eEstrada(quadrado) || noQuintalDaCasa(quadrado)) return false;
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
  const nivel = casa + 1;
  if (nivel < NIVEL_DO_SOBRADO) return { nivel, preco: PRECO_DA_CASA[nivel]! };
  const parte = (nivel - 3 + FOLGA_DA_CASA) / (1 + FOLGA_DA_CASA);
  return { nivel, preco: redondo(PRECO_DO_SOBRADO * parte ** SUBIDA_DA_CASA) };
}

export function precoDaGalinha({ casa, galinheiro, negocio, campo }: Estado): number | null {
  const tem = galinheiro.galinhas.length;
  const cabem = casaLibera(casa).galinhas + (negocio ? VAGAS_A_MAIS_DE_GALINHA : 0);
  if (!galinheiro.arrumado || (tem >= cabem && !campo)) return null;
  // Acima do que cabia (Etapa 5): por potência sobre o último preço.
  if (tem > cabem) {
    const ultimo = PRECO_DA_GALINHA * (1 + SUBIDA_DA_GALINHA) ** (casaLibera(casa).galinhas - 1) * (1 + SUBIDA_DA_GALINHA_A_MAIS) ** (cabem - casaLibera(casa).galinhas);
    return Math.round(ultimo * (tem / cabem) ** POTENCIA.lugar);
  }
  // A primeira veio de graça.
  const daCasa = Math.min(tem, casaLibera(casa).galinhas) - 1;
  const aMais = tem - 1 - daCasa;
  return Math.round(PRECO_DA_GALINHA * (1 + SUBIDA_DA_GALINHA) ** daCasa * (1 + SUBIDA_DA_GALINHA_A_MAIS) ** aMais);
}

export function precoDoLote(estado: Estado, endereco: EnderecoLote): number | null {
  if (mesmoLugar(endereco, LOTE_DA_SEDE) || temOLote(estado, endereco) || !temTodosOsQuartos(estado)) return null;
  if (!vizinhosDoLote(endereco).some((vizinho) => temOLote(estado, vizinho))) return null;
  const parte = (lotesDoJogador(estado).length + FOLGA_DO_COMECO) / (1 + FOLGA_DO_COMECO);
  // Do lote que já tem um pedaço no quintal da casa, paga-se só o resto.
  return redondo(PRECO_DO_SEGUNDO_LOTE * parte ** SUBIDA_DO_LOTE * (1 - parteDoQuintal(endereco)));
}

export function precoDaMelhoria(estado: Estado, melhoria: IdMelhoria): number | null {
  const nivel = estado.melhorias[melhoria];
  if (nivel >= NIVEL_MAXIMO[melhoria]) return null;
  return Math.round(PRECO_DA_MELHORIA[melhoria] * (1 + SUBIDA_POR_NIVEL) ** nivel);
}

/** Preço que cresce por potência: `n` é quantos já tem. Sobe sempre, cada vez mais devagar em proporção. */
export const precoQueCresce = (base: number, passo: number, potencia: number, n: number): number =>
  redondo(base * (1 + n / passo) ** potencia);

/** Preço de placa: só os três primeiros algarismos contam (1213 vira 1210). */
function redondo(preco: number): number {
  const casa = 10 ** Math.max(0, Math.floor(Math.log10(preco)) - 2);
  return Math.round(preco / casa) * casa;
}

export function alcance(estado: Estado, ferramenta: IdFerramenta): number {
  const comeco = LADO_NO_COMECO[ferramenta] ?? 1;
  if (ferramenta === 'regador') return comeco + estado.melhorias.regador;
  return comeco + NIVEIS_DA_MAO.slice(0, estado.melhorias.mao).filter((nivel) => nivel.includes(ferramenta)).length;
}

export function tamanhoDoCesto(estado: Estado): number {
  return CESTO_NO_COMECO + CESTO_POR_NIVEL * estado.melhorias.cesto + (estado.casa >= NIVEL_DO_CAMINHAO ? CESTO_DO_CAMINHAO : 0);
}
