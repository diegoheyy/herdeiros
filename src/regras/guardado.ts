import { DA_EQUIPE, daEquipe, type Estado, type IdProduto, type Industria, type Negocio, type Produtos } from '../contratos';
import { DADOS_DAS_FABRICAS, PARTE_DAS_FABRICAS, PARTE_DOS_PEDIDOS, FOLGA_DO_PAIOL, POR_FORNADA, POR_NIVEL_DA_FABRICA, RECEITAS } from '../dados';
import { cabeNoPaiol, somar } from './paiol';

/**
 * O QUE O PAIOL GUARDA, E PARA QUEM
 *
 * Primeiro os pedidos, do mais adiantado para o menos, até certa parte do paiol. Ninguém vende, come nem usa na
 * fábrica o que é deles, e o que sobra na fazenda (ovo, quase sempre) não toma o lugar do que falta. Depois, um pouco
 * de ingrediente para cada fábrica, que só quem vende respeita. São contas: nada disto fica no progresso salvo.
 */
type Paiol = Readonly<Record<string, number>>;

export interface Guardado {
  /** O que os pedidos da vez pedem, somado. */
  readonly pedidos: Paiol;
  /** Os pedidos mais o ingrediente das fábricas: quem vende não passa disto. */
  readonly deQuemVende: Paiol;
  /** As vagas do quadro que estão sendo atendidas, a primeira é a mais adiantada. */
  readonly vagas: readonly number[];
}
export const NADA_GUARDADO: Guardado = { pedidos: {}, deQuemVende: {}, vagas: [] };

/**
 * O que alguém está fazendo na fazenda. Pedido de coisa que ninguém faz não prende o paiol esperando por ela. Só
 * depende de quem trabalha onde, e não da hora.
 */
export function produzindo(estado: Estado): ReadonlySet<IdProduto> {
  const { bichos, campo, galinheiro, industria } = estado;
  const gente = estado.gente?.ajudantes ?? [];
  const faz = new Set<IdProduto>();
  const setores = campo?.setores ?? [];
  // Quem é de uma equipe ajuda as outras áreas: havendo uma, todas são cuidadas.
  if (gente.some(daEquipe)) for (const s of setores) if (s.tipo === 'horta') faz.add(s.cultura);
  for (const a of gente) if (a.funcao === 'trator' || (a.funcao === 'plantar' && !daEquipe(a))) faz.add(a.cultura);
  if (gente.some((a) => a.funcao !== null && DA_EQUIPE.includes(a.funcao))) for (const a of campo?.arvores ?? []) faz.add(a.tipo);
  if (gente.some((a) => a.funcao === 'galinhas')) {
    if (galinheiro.galinhas.length) faz.add('ovo');
    if (bichos?.vacas.length) faz.add('leite');
    if (bichos?.porcos.length) faz.add('trufa');
    if (bichos?.colmeias.length) faz.add('mel');
  }
  const usam = (industria?.fabricas ?? []).filter((f) => f.reserva !== null);
  for (let antes = -1; antes !== faz.size; ) {
    antes = faz.size;
    for (const f of usam) for (const r of DADOS_DAS_FABRICAS[f.tipo].receitas) if (RECEITAS[r].usa.every((opcoes) => opcoes.some(([p]) => faz.has(p)))) faz.add(r);
  }
  return faz;
}

/** Quanto do pedido já está no paiol, de 0 a 1. */
function pronto(itens: Produtos, paiol: Paiol): number {
  let tem = 0;
  let pede = 0;
  for (const [p, n] of Object.entries(itens)) {
    tem += Math.min(n, paiol[p] ?? 0);
    pede += n;
  }
  return pede ? tem / pede : 0;
}

export function guardado(negocio: Negocio, industria: Industria | undefined, faz: ReadonlySet<IdProduto>, t: number): Guardado {
  const paiol = negocio.paiol as Paiol;
  const cabe = cabeNoPaiol(negocio);
  const pedidos: Record<string, number> = {};
  const vagas: number[] = [];
  let livre = cabe * PARTE_DOS_PEDIDOS;
  const da = negocio.quadro
    .map((v, vaga) => ({ vaga, itens: v.pedido.itens, chegou: v.chegaEm <= t, parte: pronto(v.pedido.itens, paiol) }))
    .filter((v) => v.chegou && Object.entries(v.itens).every(([p, n]) => faz.has(p as IdProduto) || (paiol[p] ?? 0) >= n))
    .sort((a, b) => b.parte - a.parte || a.vaga - b.vaga);
  for (const { vaga, itens } of da) {
    const n = somar(itens);
    // O primeiro vale mesmo que seja grande: senão, nunca sairia.
    if (n > livre && vagas.length) continue;
    livre -= n;
    vagas.push(vaga);
    for (const [p, quanto] of Object.entries(itens)) pedidos[p] = (pedidos[p] ?? 0) + quanto;
  }

  const ingredientes = new Map<string, readonly [reserva: number, usa: number]>();
  for (const f of industria?.fabricas ?? []) {
    if (f.reserva === null) continue;
    for (const r of DADOS_DAS_FABRICAS[f.tipo].receitas) {
      for (const opcoes of RECEITAS[r].usa) {
        const [p, quanto] = opcoes.reduce((m, o) => ((paiol[o[0]] ?? 0) > (paiol[m[0]] ?? 0) ? o : m));
        const antes = ingredientes.get(p) ?? [0, 0];
        ingredientes.set(p, [Math.max(antes[0], f.reserva), Math.max(antes[1], quanto * (POR_FORNADA + POR_NIVEL_DA_FABRICA * f.nivel))]);
      }
    }
  }
  if (!ingredientes.size) return { pedidos, deQuemVende: pedidos, vagas };
  const deQuemVende = { ...pedidos };
  const deCada = Math.floor((cabe * PARTE_DAS_FABRICAS) / ingredientes.size);
  for (const [p, [reserva, usa]] of ingredientes) deQuemVende[p] = (deQuemVende[p] ?? 0) + reserva + Math.min(usa, deCada);
  return { pedidos, deQuemVende, vagas };
}

/** O que é dos pedidos agora. Vazio sem paiol. */
export const guardadoAgora = (estado: Estado, agora: number): Guardado => (estado.negocio ? guardado(estado.negocio, estado.industria, produzindo(estado), agora) : NADA_GUARDADO);

/** Quanto deste produto ainda pode entrar, sem tomar o lugar do que falta para os pedidos. */
export function lugarPara(produto: string, paiol: Paiol, cabe: number, cheio: number, { pedidos }: Guardado, temFabrica: boolean): number {
  const livre = cabe - cheio;
  if (livre <= 0) return 0;
  let faltam = 0;
  for (const p in pedidos) if (p !== produto) faltam += Math.max(0, pedidos[p]! - (paiol[p] ?? 0));
  const seu = (pedidos[produto] ?? 0) - (paiol[produto] ?? 0);
  return Math.min(livre, Math.max(0, seu, livre - faltam - (temFabrica ? Math.floor(cabe * FOLGA_DO_PAIOL) : 0)));
}
