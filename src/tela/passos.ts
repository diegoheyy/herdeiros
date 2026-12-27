import { LADO_DO_LOTE, LOTE_DA_SEDE, eEstrada, lotesDoJogador, mesmoLugar, quadradoDoIndice, quadradoNoLote, type CoisaDaSede, type EnderecoQuadrado, type Estado, type IdFerramenta, type Quadrado, type Regras, type TempoDeJogo } from '../contratos';

/**
 * OS PASSOS DO COMEÇO, sem nada de tela: olha a fazenda e diz o que a mãozinha mostra.
 *
 * Sete passos: limpar, preparar, plantar, regar, colher, vender e cuidar da galinha. A mãozinha aponta o canteiro
 * do começo, mas o que vale é a fazenda inteira: quem plantou em outro canto, gastou tudo ou fez os passos fora de
 * ordem segue em frente. Nenhum passo pede o que não dá para fazer. Um Desfazer que tire o que ele precisa volta.
 */
export const TOTAL_DE_PASSOS = 7;

/** Os quatro quadrados em que o começo acontece, no primeiro pedaço. */
export const CANTEIRO: readonly EnderecoQuadrado[] = [2, 3, 4, 5].map((x) => ({ x, y: 2 }));

export type Gesto =
  /** Arrastar a ferramenta por cima de quadrados. */
  | { readonly tipo: 'arrastar'; readonly ferramenta: IdFerramenta; readonly quadrados: readonly EnderecoQuadrado[] }
  | { readonly tipo: 'tocar'; readonly coisa: CoisaDaSede }
  | { readonly tipo: 'vender' }
  /** Nada a fazer: esperar até `ate`. */
  | { readonly tipo: 'esperar'; readonly ate: TempoDeJogo };

export interface Passo {
  readonly texto: string;
  readonly gesto: Gesto;
}

interface Visto {
  readonly em: EnderecoQuadrado;
  readonly q: Quadrado;
}

function olhar(regras: Regras, estado: Estado, agora: TempoDeJogo) {
  const lote = regras.lote(estado, { x: 0, y: 0 });
  const canteiro: Visto[] = CANTEIRO.map((em) => ({ em, q: quadradoNoLote(lote, em) }));
  const terra: Visto[] = lotesDoJogador(estado)
    .filter((l) => !mesmoLugar(l, LOTE_DA_SEDE))
    .slice(0, 4)
    .flatMap((l) => l.quadrados.map((q, i) => ({ em: quadradoDoIndice(l, i), q })))
    .filter(({ em }) => em.x < LADO_DO_LOTE * 3 && regras.eDoJogador(estado, em) && !eEstrada(em));
  const onde = (lista: readonly Visto[], serve: (q: Quadrado) => boolean) => lista.filter(({ q }) => serve(q)).map((c) => c.em);
  const fase = (q: Quadrado) => (q.planta ? regras.faseDaPlanta(q.planta, agora) : null);
  const mato = (q: Quadrado) => q.chao === 'mato' || Boolean(q.tralha);
  const limpo = (q: Quadrado) => q.chao === 'limpo' && !q.tralha;
  const vazio = (q: Quadrado) => q.chao === 'preparado' && !q.planta;
  const seca = (q: Quadrado) => q.planta !== null && q.planta.regadaEm === null && !regras.estaMolhada(q.planta, agora) && fase(q)! < 3;
  /** Do canteiro, se houver ali; senão, até quatro de onde for. */
  const alvos = (serve: (q: Quadrado) => boolean) => {
    const perto = onde(canteiro, serve);
    return perto.length > 0 ? perto : onde(terra, serve).slice(0, 4);
  };
  const plantas = terra.filter(({ q }) => q.planta);
  const noCesto = estado.cesto.alface ?? 0;
  const temSemente = (estado.sementes.alface ?? 0) > 0 || estado.moedas >= regras.precoDaSemente('alface');
  return {
    alvos,
    mato,
    limpo,
    vazio,
    seca,
    pronta: (q: Quadrado) => fase(q) === 3,
    canteiro: { mato: onde(canteiro, mato).length, limpos: onde(canteiro, limpo).length, vazios: onde(canteiro, vazio).length },
    abertos: onde(terra, (q) => !mato(q)).length,
    preparados: onde(terra, (q) => q.chao === 'preparado').length,
    plantas: plantas.length,
    secas: onde(terra, seca).length,
    prontas: onde(terra, (q) => fase(q) === 3).length,
    /** Quando a primeira planta fica pronta. */
    proxima: plantas.length > 0 ? (Math.min(...plantas.map(({ q }) => regras.prontaEm(q.planta!))) as TempoDeJogo) : null,
    noCesto,
    cestoCheio: Object.values(estado.cesto).reduce((s, n) => s + (n ?? 0), 0) >= regras.tamanhoDoCesto(estado),
    temSemente,
  };
}

const comeu = (estado: Estado): boolean => estado.galinheiro.galinhas.some((g) => g.comeu) || estado.galinheiro.ovosGuardados > 0 || (estado.cesto.ovo ?? 0) > 0;

/** Em qual passo (de 0 a 6) a fazenda está, partindo de `n`. 7: acabou. */
export function andar(regras: Regras, estado: Estado, agora: TempoDeJogo, n: number): number {
  if (n >= TOTAL_DE_PASSOS) return n;
  const v = olhar(regras, estado, agora);
  const { canteiro: c } = v;
  const aberto = c.mato === 0 || v.abertos >= 4;
  const preparado = (c.mato === 0 && c.limpos === 0) || v.preparados >= 4;
  const feito = [
    aberto,
    preparado,
    v.plantas > 0 && ((c.mato === 0 && c.limpos === 0 && c.vazios === 0) || v.prontas > 0 || !v.temSemente),
    v.plantas > 0 && (v.secas === 0 || v.prontas > 0),
    v.noCesto > 0 && (v.prontas === 0 || v.cestoCheio),
    v.noCesto === 0,
    comeu(estado),
  ];
  // O que o passo precisa para poder ser feito. Sem isso (um Desfazer, uma venda antes da hora), volta um.
  const da = [
    true,
    aberto,
    preparado || v.plantas > 0 || v.noCesto > 0,
    v.plantas > 0,
    v.plantas > 0 || v.noCesto > 0,
    v.noCesto > 0 || estado.viagem !== null,
    true,
  ];
  // Quem fez fora de ordem não volta para trás: com o que colher, colhe; com o cesto pronto, vende.
  const piso = n >= 6 ? 0 : v.cestoCheio && v.noCesto > 0 ? 5 : v.prontas > 0 ? 4 : v.noCesto > 0 && v.plantas === 0 ? 5 : 0;
  let passo = Math.max(n, piso);
  while (passo > 0 && !da[passo]) passo--;
  while (passo < TOTAL_DE_PASSOS && feito[passo] && da[passo]) passo++;
  return passo;
}

export function passo(regras: Regras, estado: Estado, agora: TempoDeJogo, n: number): Passo {
  const v = olhar(regras, estado, agora);
  const arrastar = (ferramenta: IdFerramenta, serve: (q: Quadrado) => boolean, texto: string): Passo => {
    const quadrados = v.alvos(serve);
    return { texto, gesto: { tipo: 'arrastar', ferramenta, quadrados: quadrados.length > 0 ? quadrados : CANTEIRO } };
  };
  const esperar = (ate: TempoDeJogo, texto = 'Espere crescer'): Passo => ({ texto, gesto: { tipo: 'esperar', ate } });
  const colher = (texto: string): Passo => (v.prontas > 0 || v.proxima === null ? arrastar('cesto', v.pronta, texto) : esperar(v.proxima));
  switch (n) {
    case 0:
      // A foice pega 2 x 2: dois quadrados alternados já limpam os quatro.
      return arrastar('foice', v.mato, 'Corte o mato com a foice');
    case 1:
      return arrastar('enxada', v.limpo, 'Prepare a terra com a enxada');
    case 2:
      return arrastar('semente', v.vazio, 'Plante alface nos canteiros');
    case 3:
      return arrastar('regador', v.seca, 'Regue, que cresce mais rápido');
    case 4:
      return colher('Está pronta! Colha com o cesto');
    case 5: {
      const volta = regras.viagemVoltaEm(estado);
      if (volta !== null) return esperar(volta, 'Espere a caminhonete voltar');
      return { texto: 'Venda: a caminhonete leva e traz as moedas', gesto: { tipo: 'vender' } };
    }
    default: {
      if (!estado.galinheiro.arrumado) return { texto: 'Toque no galinheiro para arrumar', gesto: { tipo: 'tocar', coisa: 'galinheiro' } };
      if ((estado.cesto.alface ?? 0) + (estado.cesto.milho ?? 0) > 0) return { texto: 'Dê de comer: toque no comedouro', gesto: { tipo: 'tocar', coisa: 'comedouro' } };
      if (v.prontas > 0) return colher('Colha uma alface para a galinha');
      if (v.proxima !== null) return esperar(v.proxima);
      const volta = regras.viagemVoltaEm(estado);
      if (volta !== null && !v.temSemente) return esperar(volta, 'Espere a caminhonete voltar');
      if (v.preparados === 0) return arrastar('enxada', v.limpo, 'A galinha tem fome. Prepare um canteiro');
      return arrastar('semente', v.vazio, 'A galinha tem fome. Plante uma alface para ela');
    }
  }
}
