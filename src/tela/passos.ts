import { quadradoNoLote, type CoisaDaSede, type EnderecoQuadrado, type Estado, type IdFerramenta, type Regras, type TempoDeJogo } from '../contratos';

/**
 * OS PASSOS DO COMEÇO, sem nada de tela: olha a fazenda e diz o que a mãozinha mostra.
 *
 * Sete passos: limpar, preparar, plantar, regar, colher, vender e cuidar da galinha. O passo só anda quando a
 * fazenda mostra que foi feito, e volta se um Desfazer tirar o que ele precisa.
 */
export const TOTAL_DE_PASSOS = 7;

/** Os quatro quadrados em que o começo acontece, no primeiro pedaço. */
export const CANTEIRO: readonly EnderecoQuadrado[] = [2, 3, 4, 5].map((x) => ({ x, y: 2 }));

export type Gesto =
  /** Arrastar a ferramenta por cima de quadrados. */
  | { readonly tipo: 'arrastar'; readonly ferramenta: IdFerramenta; readonly quadrados: readonly EnderecoQuadrado[] }
  | { readonly tipo: 'tocar'; readonly coisa: CoisaDaSede }
  | { readonly tipo: 'vender' }
  /** Nada a fazer: esperar a planta. */
  | { readonly tipo: 'esperar' };

export interface Passo {
  readonly texto: string;
  readonly gesto: Gesto;
}

function canteiro(regras: Regras, estado: Estado, agora: TempoDeJogo) {
  const lote = regras.lote(estado, { x: 0, y: 0 });
  const quadrados = CANTEIRO.map((q) => ({ em: q, q: quadradoNoLote(lote, q) }));
  return {
    mato: quadrados.filter(({ q }) => q.chao === 'mato' || q.tralha).map((c) => c.em),
    limpos: quadrados.filter(({ q }) => q.chao === 'limpo' && !q.tralha).map((c) => c.em),
    vazios: quadrados.filter(({ q }) => q.chao === 'preparado' && !q.planta).map((c) => c.em),
    plantas: quadrados.filter(({ q }) => q.planta).map((c) => c.em),
    secas: quadrados.filter(({ q }) => q.planta && !regras.estaMolhada(q.planta, agora) && q.planta.regadaEm === null && regras.faseDaPlanta(q.planta, agora) < 3).map((c) => c.em),
    prontas: quadrados.filter(({ q }) => q.planta && regras.faseDaPlanta(q.planta, agora) === 3).map((c) => c.em),
  };
}

const comeu = (estado: Estado): boolean => estado.galinheiro.galinhas.some((g) => g.comeu) || estado.galinheiro.ovosGuardados > 0 || (estado.cesto.ovo ?? 0) > 0;

/** Em qual passo (de 0 a 6) a fazenda está, partindo de `n`. 7: acabou. */
export function andar(regras: Regras, estado: Estado, agora: TempoDeJogo, n: number): number {
  const c = canteiro(regras, estado, agora);
  const feito = [
    c.mato.length === 0,
    c.mato.length === 0 && c.limpos.length === 0,
    c.mato.length === 0 && c.limpos.length === 0 && c.vazios.length === 0,
    c.plantas.length > 0 && c.secas.length === 0,
    c.plantas.length === 0,
    (estado.cesto.alface ?? 0) === 0,
    comeu(estado),
  ];
  // O que o passo precisa para poder ser feito. Sem isso (um Desfazer, uma venda antes da hora), volta um.
  const da = [
    true,
    c.mato.length === 0,
    c.mato.length === 0 && c.limpos.length === 0,
    c.plantas.length > 0,
    c.plantas.length > 0 || (estado.cesto.alface ?? 0) > 0,
    (estado.cesto.alface ?? 0) > 0 || estado.viagem !== null,
    true,
  ];
  let passo = n;
  while (passo > 0 && passo < TOTAL_DE_PASSOS && !da[passo]) passo--;
  while (passo < TOTAL_DE_PASSOS && feito[passo] && da[passo]) passo++;
  return passo;
}

export function passo(regras: Regras, estado: Estado, agora: TempoDeJogo, n: number): Passo {
  const c = canteiro(regras, estado, agora);
  const arrastar = (ferramenta: IdFerramenta, quadrados: readonly EnderecoQuadrado[], texto: string): Passo => ({
    texto,
    gesto: { tipo: 'arrastar', ferramenta, quadrados: quadrados.length > 0 ? quadrados : CANTEIRO },
  });
  const esperar: Passo = { texto: 'A alface está crescendo. Já já fica pronta.', gesto: { tipo: 'esperar' } };
  const colher = (texto: string): Passo => (c.prontas.length > 0 ? arrastar('cesto', c.prontas, texto) : esperar);
  switch (n) {
    case 0:
      // A foice pega 2 x 2: dois quadrados alternados já limpam os quatro.
      return arrastar('foice', c.mato, 'Corte o mato com a foice');
    case 1:
      return arrastar('enxada', c.limpos, 'Prepare a terra com a enxada');
    case 2:
      return arrastar('semente', c.vazios, 'Plante alface nos canteiros');
    case 3:
      return arrastar('regador', c.secas, 'Regue, que cresce mais rápido');
    case 4:
      return colher('Está pronta! Colha com o cesto');
    case 5:
      return { texto: 'Venda: a caminhonete leva e traz as moedas', gesto: { tipo: 'vender' } };
    default: {
      if (!estado.galinheiro.arrumado) return { texto: 'Toque no galinheiro para arrumar', gesto: { tipo: 'tocar', coisa: 'galinheiro' } };
      if ((estado.cesto.alface ?? 0) + (estado.cesto.milho ?? 0) > 0) return { texto: 'Dê de comer: toque no comedouro', gesto: { tipo: 'tocar', coisa: 'comedouro' } };
      if (c.prontas.length > 0) return colher('Colha uma alface para a galinha');
      if (c.plantas.length > 0) return esperar;
      return arrastar('semente', c.vazios.slice(0, 1), 'A galinha tem fome. Plante uma alface para ela');
    }
  }
}
