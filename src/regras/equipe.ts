import {
  DA_EQUIPE,
  LADO_DO_QUARTO,
  abrirChave,
  daEquipe,
  indiceNoLote,
  quadradoDoQuarto,
  type Ajudante,
  type EquipeDaArea,
  type Estado,
  type Setor,
} from '../contratos';
import { DADOS_DAS_ARVORES, DADOS_DAS_CULTURAS, FOLGA_DO_TRATOR, PRESSA_DA_IRRIGACAO, PRESSA_DA_REGA, QUADRADOS_DO_TRATOR, QUADRADOS_POR_TAREFA, SEGUNDOS_DA_TAREFA, TRATOR_VALE_A_PENA } from '../dados';
import { bonusDoSetor, chaveDoQuadrado, foraDoUso, quartoDe } from './campo';
import { parteIrrigada } from './natureza';

/**
 * QUANTAS PESSOAS CADA ÁREA PEDE, e quem vai para onde. Só contas: quem muda o estado é `campo-acoes.ts` e `setores.ts`.
 *
 * O serviço de uma área é colher e plantar cada quadrado uma vez por safra. Dividido pelo que uma pessoa faz num
 * minuto, dá quantas ela pede. O trator faz os dois serviços de uma vez, em mais quadrados.
 */
const POR_MINUTO = 60 / SEGUNDOS_DA_TAREFA;
/** Entre a planta ficar pronta e a seguinte estar na terra passam duas tarefas. */
const ENTRE_SAFRAS = 2 * SEGUNDOS_DA_TAREFA;

const daHorta = ({ tipo }: Setor): boolean => tipo === 'horta';
/** Quadrados por minuto. */
const faz = ({ nivel }: Pick<Ajudante, 'nivel'>): number => (QUADRADOS_POR_TAREFA + nivel) * POR_MINUTO;
const fazOTrator = (nivel: number): number => (2 * QUADRADOS_DO_TRATOR * POR_MINUTO * (FOLGA_DO_TRATOR + nivel)) / FOLGA_DO_TRATOR;

/** O que se espera de uma pessoa: a média de quem trabalha na terra. */
function umaPessoa(estado: Estado): number {
  const gente = (estado.gente?.ajudantes ?? []).filter((a) => a.funcao === null || DA_EQUIPE.includes(a.funcao) || a.funcao === 'trator');
  return gente.length ? gente.reduce((s, a) => s + faz(a), 0) / gente.length : faz({ nivel: 0 });
}

/** Os tratores sem motorista, o melhor primeiro. */
export function tratoresParados({ campo, gente }: Estado): number[] {
  const emUso = new Set((gente?.ajudantes ?? []).flatMap((a) => (a.funcao === 'trator' && a.trator !== undefined ? [a.trator] : [])));
  const niveis = campo?.tratores ?? [];
  return niveis.flatMap((_, n) => (emUso.has(n) ? [] : [n])).sort((a, b) => niveis[b]! - niveis[a]! || a - b);
}
const nivelDele = (estado: Estado, { trator }: Ajudante): number => estado.campo?.tratores[trator ?? -1] ?? 0;

/** Segundos de uma colheita à outra. A irrigada cresce mais depressa, e em rotação vale a média das culturas. */
function safraDaArea(estado: Estado, setor: Setor, fora: ReadonlySet<string>): number {
  const corta = PRESSA_DA_REGA + (PRESSA_DA_IRRIGACAO - PRESSA_DA_REGA) * parteIrrigada(estado, setor, fora);
  const culturas = setor.rotacao ?? [setor.cultura];
  return (culturas.reduce((s, c) => s + DADOS_DAS_CULTURAS[c].segundos, 0) / culturas.length) * (1 - corta) + ENTRE_SAFRAS;
}

/** Quadrados (ou árvores) para cuidar por minuto. */
export function servicoDaArea(estado: Estado, setor: Setor, fora: ReadonlySet<string> = foraDoUso(estado)): number {
  if (setor.tipo === 'pomar') {
    return (estado.campo?.arvores ?? []).filter((a) => setor.quartos.includes(quartoDe(a))).reduce((s, a) => s + 60 / DADOS_DAS_ARVORES[a.tipo].cada, 0);
  }
  if (setor.tipo !== 'horta') return 0;
  return (casasDaHorta(estado, setor, fora) * 2 * 60) / safraDaArea(estado, setor, fora);
}

/** Quantos quadrados a área tem livres: só muda com o desenho dela ou com obra. */
const contadas = new WeakMap<Setor, { readonly fora: ReadonlySet<string>; readonly casas: number }>();
function casasDaHorta(estado: Estado, setor: Setor, fora: ReadonlySet<string>): number {
  const antes = contadas.get(setor);
  if (antes?.fora === fora) return antes.casas;
  let casas = 0;
  for (const quarto of setor.quartos) {
    const { x, y } = abrirChave(quarto);
    const lote = estado.lotes[`${x},${y}`];
    if (!lote) continue;
    for (let i = 0; i < LADO_DO_QUARTO ** 2; i++) {
      const onde = quadradoDoQuarto(quarto, i);
      if (lote.quadrados[indiceNoLote(onde)] && !fora.has(chaveDoQuadrado(onde))) casas++;
    }
  }
  contadas.set(setor, { fora, casas });
  return casas;
}

/** O que quem está na área dá conta por minuto, sem contar a ajuda de fora. */
export function capacidadeDaArea(estado: Estado, { id }: Setor): number {
  return (estado.gente?.ajudantes ?? []).reduce((s, a) => (a.setor !== id ? s : a.funcao === 'trator' ? s + fazOTrator(nivelDele(estado, a)) : daEquipe(a) ? s + faz(a) : s), 0);
}

/** Uma área com serviço pede pelo menos uma pessoa, a não ser que o trator dê conta de quase tudo. */
const emPessoas = (resta: number, uma: number, temTrator: boolean): number => (resta <= 0 ? 0 : temTrator && resta < uma / 3 ? 0 : Math.max(1, Math.ceil(resta / uma - 0.15)));

export function equipeDaArea(estado: Estado, setor: Setor, fora?: ReadonlySet<string>): EquipeDaArea {
  const gente = estado.gente?.ajudantes ?? [];
  const uma = umaPessoa(estado);
  const servico = servicoDaArea(estado, setor, fora);
  const daqui = gente.flatMap((a, i) => (a.setor === setor.id ? [[a, i] as const] : []));
  const tratores = daqui.filter(([a]) => a.funcao === 'trator').map(([a, ajudante]) => {
    const nivel = nivelDele(estado, a);
    return { ajudante, trator: a.trator ?? 0, nivel, vale: Math.round(fazOTrator(nivel) / uma) };
  });
  const dosTratores = tratores.reduce((s, t) => s + fazOTrator(t.nivel), 0);
  const [parado] = tratoresParados(estado);
  return {
    precisa: emPessoas(servico - dosTratores, uma, tratores.length > 0),
    tem: daqui.filter(([a]) => daEquipe(a)).length,
    tratores,
    tratorVale: parado === undefined ? null : Math.round(fazOTrator(estado.campo!.tratores[parado]!) / uma),
    pedeTrator: daHorta(setor) && servico - dosTratores >= uma * TRATOR_VALE_A_PENA,
  };
}

/** Quem dá para tirar de onde está para ir a esta área, sem fazer falta: quem está parado, ou quem sobra em outra. */
export function quemSobra(estado: Estado, para: number): number {
  const gente = estado.gente?.ajudantes ?? [];
  const parado = gente.findIndex((a) => a.funcao === null);
  if (parado >= 0) return parado;
  const fora = foraDoUso(estado);
  let melhor = -1;
  let sobra = 0;
  for (const s of estado.campo?.setores ?? []) {
    if (s.id === para) continue;
    const { precisa, tem } = equipeDaArea(estado, s, fora);
    if (tem - precisa > sobra) [melhor, sobra] = [s.id, tem - precisa];
  }
  return melhor < 0 ? -1 : maisLento(gente, (a) => a.setor === melhor && daEquipe(a));
}

/** Para dirigir não importa a prática: vai quem faz menos com as mãos. */
function maisLento(gente: readonly Ajudante[], serve: (a: Ajudante) => boolean): number {
  let qual = -1;
  gente.forEach((a, i) => {
    if (serve(a) && (qual < 0 || a.nivel < gente[qual]!.nivel)) qual = i;
  });
  return qual;
}

/** O motorista: quem sobra; senão alguém da própria área; senão, da área com mais gente. `-1` se ninguém trabalha na terra. */
export function quemDirige(estado: Estado, setor: number): number {
  const gente = estado.gente?.ajudantes ?? [];
  const sobra = quemSobra(estado, setor);
  if (sobra >= 0) return sobra;
  const daqui = maisLento(gente, (a) => a.setor === setor && daEquipe(a));
  if (daqui >= 0) return daqui;
  const quantos = new Map<number, number>();
  for (const a of gente) if (daEquipe(a)) quantos.set(a.setor!, (quantos.get(a.setor!) ?? 0) + 1);
  const cheia = [...quantos].reduce<readonly [number, number] | null>((m, v) => (!m || v[1] > m[1] ? v : m), null);
  return cheia ? maisLento(gente, (a) => a.setor === cheia[0] && daEquipe(a)) : -1;
}

export interface Posto {
  readonly setor: Setor;
  /** `null`: na equipe. */
  readonly trator: number | null;
}

/**
 * Quem vai para onde, com todos os que são das áreas e os que estão parados. Primeiro os tratores, onde há mais serviço
 * e rua; depois uma pessoa em cada área; depois, onde falta mais. Quem já está no lugar certo fica.
 * `soParados`: os outros nem se mexem, e os tratores também não.
 */
export function repartir(estado: Estado, soParados = false): ReadonlyMap<number, Posto> {
  const campo = estado.campo!;
  const gente = estado.gente?.ajudantes ?? [];
  const areas = campo.setores.filter((s) => s.tipo !== 'pasto' && s.quartos.length);
  const ids = new Set(areas.map((s) => s.id));
  const postos = new Map<number, Posto>();
  const daTerra = gente.flatMap((a, i) => (a.funcao === null || (!soParados && a.setor !== undefined && ids.has(a.setor) && (daEquipe(a) || a.funcao === 'trator')) ? [i] : []));
  if (!areas.length || !daTerra.length) return postos;
  const fora = foraDoUso(estado);
  const uma = umaPessoa(estado);
  const resta = new Map(areas.map((s) => [s.id, servicoDaArea(estado, s, fora)]));
  const comRua = areas.filter((s) => daHorta(s) && bonusDoSetor(campo.estradas, s) > 0);
  const maior = (lista: readonly Setor[], nota: (s: Setor) => number) => lista.reduce((m, s) => (nota(s) > nota(m) ? s : m));

  const conta = new Map(areas.map((s) => [s.id, 0]));
  const comTrator = new Set<number>();
  if (soParados) {
    gente.forEach((a) => {
      if (a.setor === undefined || !ids.has(a.setor)) return;
      if (daEquipe(a)) conta.set(a.setor, conta.get(a.setor)! + 1);
      else if (a.funcao === 'trator') {
        comTrator.add(a.setor);
        resta.set(a.setor, resta.get(a.setor)! - fazOTrator(nivelDele(estado, a)));
      }
    });
  }

  // Os melhores tratores vão para onde há mais serviço. Quem dirige fora das áreas segue com o seu.
  const deFora = new Set(gente.flatMap((a, i) => (a.funcao === 'trator' && a.trator !== undefined && !daTerra.includes(i) ? [a.trator] : [])));
  const frota = soParados ? [] : campo.tratores.flatMap((nivel, n) => (deFora.has(n) ? [] : [{ n, nivel }])).sort((a, b) => b.nivel - a.nivel || a.n - b.n);
  const rotas: { setor: Setor; trator: number }[] = [];
  for (const { n, nivel } of frota.slice(0, daTerra.length - 1)) {
    if (!comRua.length) break;
    const setor = maior(comRua, (x) => resta.get(x.id)!);
    if (resta.get(setor.id)! < uma * TRATOR_VALE_A_PENA) break;
    resta.set(setor.id, resta.get(setor.id)! - fazOTrator(nivel));
    rotas.push({ setor, trator: n });
  }
  // Cada trator fica com o motorista que tinha; os outros, com quem faz menos com as mãos.
  const dirige = new Set<number>();
  const ordem = [...daTerra].sort((a, b) => Number(gente[b]!.funcao === 'trator') - Number(gente[a]!.funcao === 'trator') || gente[a]!.nivel - gente[b]!.nivel || a - b);
  for (const deles of [true, false]) {
    for (const rota of rotas) {
      if ([...postos.values()].some((p) => p.trator === rota.trator)) continue;
      const i = ordem.find((k) => !dirige.has(k) && (!deles || gente[k]!.trator === rota.trator));
      if (i === undefined) continue;
      dirige.add(i);
      postos.set(i, rota);
    }
  }

  const livres = new Set(daTerra.filter((i) => !postos.has(i)));
  const jaTinha = new Map(conta);
  for (const { setor } of rotas) comTrator.add(setor.id);
  const pede = areas.filter((s) => emPessoas(resta.get(s.id)!, uma, comTrator.has(s.id)) > 0);
  for (let n = 0; n < livres.size; n++) {
    const vazias = pede.filter((s) => conta.get(s.id) === 0);
    const s = maior(vazias.length ? vazias : areas, (x) => Math.max(0.001, resta.get(x.id)!) / (conta.get(x.id)! + 1));
    conta.set(s.id, conta.get(s.id)! + 1);
  }
  for (const [id, n] of jaTinha) conta.set(id, conta.get(id)! - n);
  for (const fica of [true, false]) {
    for (const s of areas) {
      for (const i of [...livres]) {
        if (!conta.get(s.id)) break;
        if (fica && gente[i]!.setor !== s.id) continue;
        livres.delete(i);
        conta.set(s.id, conta.get(s.id)! - 1);
        postos.set(i, { setor: s, trator: null });
      }
    }
  }
  return postos;
}
