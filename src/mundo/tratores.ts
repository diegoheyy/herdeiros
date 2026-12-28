import { LADO_DO_LOTE, LADO_DO_QUARTO, LOTE_DA_SEDE, eEstrada, loteDoQuadrado, quadradoDoQuarto, type ChaveQuarto, type Ponto, type Setor } from '../contratos';

/**
 * POR ONDE OS TRATORES ANDAM: do pátio pela rua até a área, faixa por faixa enquanto há serviço, e de volta quando
 * acaba. É só desenho, conta pura: quem trabalha de verdade são as regras, com o jogo aberto ou não.
 *
 * TRÂNSITO: dois veículos nunca ficam um em cima do outro. Na estrada de casa cada um tem a sua faixa (trator pelo
 * acostamento de cima, caminhonete no meio, carreta embaixo). Entre tratores, quem sai primeiro confere o caminho
 * inteiro: se cruza com o de outro, tenta outra rua e, se não houver, espera onde está (no pátio ou rodando no
 * próprio pedaço da área). Quem está na área dá passagem.
 */
const naSede = (x: number, y: number): Ponto => ({ x: x + LOTE_DA_SEDE.x * LADO_DO_LOTE, y: y + LOTE_DA_SEDE.y * LADO_DO_LOTE });
/** A faixa dos tratores na estrada: acima da caminhonete, que fica no meio. */
export const FAIXA_DA_ESTRADA = naSede(0, 8.6).y;

/** O chão que um veículo ocupa, meio a meio. */
export interface Caixa {
  readonly x: number;
  readonly y: number;
  readonly mx: number;
  readonly my: number;
}
/** Meio comprimento e meia largura do trator desenhado. */
const COMPRIDO = 1.3;
const LARGO = 0.68;
export const caixaDe = (p: Ponto, anda: Ponto, comprido = COMPRIDO, largo = LARGO): Caixa => (anda.x ? { x: p.x, y: p.y, mx: comprido, my: largo } : { x: p.x, y: p.y, mx: largo, my: comprido });
export const bate = (a: Caixa, b: Caixa): boolean => Math.abs(a.x - b.x) < a.mx + b.mx - 0.001 && Math.abs(a.y - b.y) < a.my + b.my - 0.001;

const PARA_LA: Ponto = { x: 1, y: 0 };

/** As vagas, na ordem: duas no pátio (se ele é do quintal) e as outras na beira da estrada adiante. */
export function vagas(quantas: number, o: { readonly patio: boolean; ocupado(c: Caixa): boolean }): Ponto[] {
  const todas = [...(o.patio ? [naSede(13.4, 6.55), naSede(16.1, 6.55)] : []), ...Array.from({ length: quantas + 30 }, (_, k) => naSede(19.4 + 2.8 * k, 6.55))];
  const livres = todas.filter((p) => !o.ocupado(caixaDe(p, PARA_LA))).slice(0, quantas);
  for (let k = 0; livres.length < quantas; k++) livres.push(naSede(19.4 + 2.8 * (quantas + 30 + k), 6.55));
  return livres;
}
export const vagaDoTrator = (n: number): Ponto => vagas(n + 1, { patio: true, ocupado: () => false })[n]!;

/** Quadrados por segundo na rua, e no serviço (cada nível do trator anda mais). */
const NA_RUA = 4.5;
const NO_SERVICO = 1.6;
/** Parado este tempo sem serviço, volta para a vaga: antes disso é só o intervalo entre duas tarefas. */
const DESISTE_S = 5;
/** De quanto em quanto quem espera a vez confere de novo. */
const CONFERE_S = 0.25;

const chave = (x: number, y: number): string => `${x},${y}`;

/** Quanto custa passar por ali; `null` não passa. A rua vale 1, o terreno da casa é o último recurso. */
function custo(x: number, y: number, ruas: ReadonlySet<string>, ate: number): number | null {
  if (ruas.has(chave(x, y))) return 1;
  if (eEstrada({ x, y })) return x <= ate ? 1 : null;
  const { x: lx, y: ly } = loteDoQuadrado({ x, y });
  if (lx !== LOTE_DA_SEDE.x || ly !== LOTE_DA_SEDE.y) return null;
  const [c, l] = [x - lx * LADO_DO_LOTE, y - ly * LADO_DO_LOTE];
  if (l === 9 || l === 10) return 1;
  return c <= 4 && l >= 5 && l <= 8 ? null : 6; // a casa
}

interface Caminhos {
  readonly vem: ReadonlyMap<string, string | null>;
  /** Do mais perto do pátio para o mais longe. */
  readonly ordem: readonly string[];
}
const guardados = new WeakMap<readonly string[], Caminhos>();

/** Todos os caminhos que saem da estrada de casa por estas ruas. `evitar`: passa por ali só se não houver outro. */
function caminhos(estradas: readonly string[], evitar?: ReadonlySet<string>): Caminhos {
  let feito = evitar ? undefined : guardados.get(estradas);
  if (feito) return feito;
  const ruas = new Set(estradas);
  const ate = Math.max(naSede(20, 0).x, ...estradas.map((e) => Number(e.split(',')[0]))) + 1;
  const raiz = naSede(15, 9);
  const comeco = chave(raiz.x, raiz.y);
  const vem = new Map<string, string | null>([[comeco, null]]);
  const ordem: string[] = [];
  // Os custos são inteiros e pequenos: uma pilha por distância basta.
  const pilhas: string[][] = [[comeco]];
  const longe = new Map([[comeco, 0]]);
  const prontos = new Set<string>();
  for (let d = 0; d < pilhas.length; d++) {
    for (const aqui of pilhas[d] ?? []) {
      if (prontos.has(aqui)) continue;
      prontos.add(aqui);
      ordem.push(aqui);
      const [x, y] = aqui.split(',').map(Number) as [number, number];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const base = custo(x + dx, y + dy, ruas, ate);
        const la = chave(x + dx, y + dy);
        const preco = base === null ? null : base + (evitar?.has(la) ? 40 : 0);
        if (preco === null || d + preco >= (longe.get(la) ?? Infinity)) continue;
        longe.set(la, d + preco);
        vem.set(la, aqui);
        (pilhas[d + preco] ??= []).push(la);
      }
    }
  }
  feito = { vem, ordem };
  if (!evitar) guardados.set(estradas, feito);
  return feito;
}

const quartoEm = (x: number, y: number): ChaveQuarto => {
  const l = loteDoQuadrado({ x, y });
  return `${l.x},${l.y}:${(x - l.x * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 1) + (y - l.y * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 2)}` as ChaveQuarto;
};

/** Da estrada de casa até a rua que encosta na área, quadrado por quadrado. `null`: nenhuma rua chega lá. */
export function rotaAte(estradas: readonly string[], setor: Pick<Setor, 'quartos'>, evitar?: ReadonlySet<string>): Ponto[] | null {
  const { vem, ordem } = caminhos(estradas, evitar);
  const dele = new Set(setor.quartos);
  const chegada = ordem.find((texto) => {
    const [x, y] = texto.split(',').map(Number) as [number, number];
    return dele.has(quartoEm(x, y)) || dele.has(quartoEm(x + 1, y)) || dele.has(quartoEm(x - 1, y)) || dele.has(quartoEm(x, y + 1)) || dele.has(quartoEm(x, y - 1));
  });
  if (chegada === undefined) return null;
  const rota: Ponto[] = [];
  for (let aqui: string | null | undefined = chegada; aqui; aqui = vem.get(aqui)) {
    const [x, y] = aqui.split(',').map(Number) as [number, number];
    rota.push({ x: x + 0.5, y: y + 0.5 });
  }
  return rota.reverse();
}

/** As faixas do serviço do trator `i` de `k` na mesma área: cada um fica com as suas fileiras, sem sair dos quartos. */
export function faixas(setor: Pick<Setor, 'quartos'>, i = 0, k = 1): Ponto[] {
  const fileiras = [...setor.quartos].sort().flatMap((quarto) => {
    const zero = quadradoDoQuarto(quarto, 0);
    const em = (x: number, y: number): Ponto => ({ x: zero.x + x, y: zero.y + y });
    const [perto, fim] = [1.35, LADO_DO_QUARTO - 1.35];
    return [[em(perto, 1.5), em(fim, 1.5)], [em(fim, 4.5), em(perto, 4.5)]];
  });
  return fileiras.slice(Math.floor((i * fileiras.length) / k), Math.floor(((i + 1) * fileiras.length) / k)).flat();
}

export interface Trator {
  lugar: Ponto;
  anda: Ponto;
  /** `vaga` é o lugar dele, parado. */
  onde: 'vaga' | 'indo' | 'servico' | 'voltando';
  /** O que falta andar nesta viagem. */
  falta: Ponto[];
  /** Na área, para qual ponto das faixas vai. */
  ponto: number;
  /** Há quanto tempo está sem serviço. */
  ocioso: number;
  /** De que área é o caminho: mudou, vai de novo. */
  area: string;
  /** Há quanto tempo quer andar e não pode. */
  preso: number;
  /** Quanto falta para conferir de novo se pode sair. */
  confere: number;
  /** O chão do caminho inteiro desta viagem, calculado só na saída, e quanto dele já andou. */
  rastro: Passo[];
  andou: number;
  /** O caminho que está pedindo a quem trabalha na área; `null` se não pede nada. */
  quer: Passo[] | null;
}

interface Passo {
  readonly c: Caixa;
  /** Para que lado vai ali. */
  readonly d: string;
}

const novo = { preso: 0, confere: 0, quer: null, andou: 0 };
export const tratorNaVaga = (n: number, vaga: Ponto = vagaDoTrator(n)): Trator => ({ ...novo, falta: [], rastro: [], lugar: vaga, anda: PARA_LA, onde: 'vaga', ponto: 0, ocioso: Infinity, area: '' });

/** Já trabalhando: para quando o jogo abre, ou com "reduzir movimento". */
export function tratorNaArea(setor: Setor, faixa: readonly Ponto[] = faixas(setor)): Trator {
  return { ...novo, falta: [], rastro: [], lugar: faixa[0] ?? faixas(setor)[0]!, anda: PARA_LA, onde: 'servico', ponto: 1, ocioso: 0, area: setor.quartos.join() };
}

const virar = (de: Ponto, ate: Ponto, anda: Ponto): Ponto => {
  const [dx, dy] = [ate.x - de.x, ate.y - de.y];
  if (Math.hypot(dx, dy) <= 0.01) return anda;
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
};

/** Anda `quanto` pelos pontos de `falta`, gastando os que alcança. Devolve o que sobrou. */
function andar(t: Pick<Trator, 'lugar' | 'anda' | 'falta'>, quanto: number): number {
  while (t.falta.length && quanto > 0) {
    const ate = t.falta[0]!;
    const [dx, dy] = [ate.x - t.lugar.x, ate.y - t.lugar.y];
    const tamanho = Math.hypot(dx, dy);
    t.anda = virar(t.lugar, ate, t.anda);
    if (tamanho > quanto) {
      t.lugar = { x: t.lugar.x + (dx / tamanho) * quanto, y: t.lugar.y + (dy / tamanho) * quanto };
      return 0;
    }
    t.lugar = ate;
    t.falta.shift();
    quanto -= tamanho;
  }
  return quanto;
}

const AMOSTRA = 0.3;
/** O que falta do chão de quem está viajando. */
const adiante = (t: Trator): Passo[] => t.rastro.slice(Math.floor(t.andou / AMOSTRA));

/** O chão por onde passa quem vai de `de` pelos pontos. */
function rastro(de: Ponto, anda: Ponto, falta: readonly Ponto[]): Passo[] {
  const t = { lugar: de, anda, falta: [...falta] };
  const passos: Passo[] = [{ c: caixaDe(de, anda), d: `${anda.x},${anda.y}` }];
  for (let i = 0; i < 4000 && t.falta.length; i++) {
    andar(t, AMOSTRA);
    passos.push({ c: caixaDe(t.lugar, t.anda), d: `${t.anda.x},${t.anda.y}` });
  }
  return passos;
}

const maisPerto = (pontos: readonly Ponto[], de: Ponto): number => pontos.reduce((m, p, i) => (Math.hypot(p.x - de.x, p.y - de.y) < Math.hypot(pontos[m]!.x - de.x, pontos[m]!.y - de.y) ? i : m), 0);
/** As linhas 9 e 10 da casa, em qualquer coluna. */
const naEstrada = (p: Ponto): boolean => p.y >= naSede(0, 9).y && p.y < naSede(0, 11).y;

/** Onde se anda em cada quadrado: na faixa da estrada de casa e, em rua de 2 ou mais, cada sentido do seu lado. */
function pista(rota: readonly Ponto[], ruas: ReadonlySet<string>): Ponto[] {
  return rota.map((p, i) => {
    if (naEstrada(p)) return { x: p.x, y: FAIXA_DA_ESTRADA };
    const [a, b] = i > 0 ? [rota[i - 1]!, p] : [p, rota[i + 1] ?? p];
    const [rx, ry] = [-Math.sign(b.y - a.y), Math.sign(b.x - a.x)];
    const tem = (q: Ponto, s: number): boolean => ruas.has(chave(Math.floor(q.x) + rx * s, Math.floor(q.y) + ry * s));
    const quanto = !rx && !ry ? 0 : tem(a, 1) && tem(b, 1) ? 1.2 : tem(a, -1) && tem(b, -1) ? 0.2 : 0;
    return { x: p.x + rx * quanto, y: p.y + ry * quanto };
  });
}

/** O quanto da rota ainda é a estrada de casa, contado do começo dela. */
const naFrente = (rota: readonly Ponto[]): number => {
  let i = 0;
  while (i + 1 < rota.length && rota[i + 1]!.y === FAIXA_DA_ESTRADA) i++;
  return i;
};

/** Os pontos de onde está até a área: quem está na vaga desce reto para a faixa; quem está no caminho não volta. */
function ida(de: Ponto, rota: readonly Ponto[], destino: Ponto): Ponto[] {
  const i = naFrente(rota);
  return de.y <= FAIXA_DA_ESTRADA + 0.1 && naSede(0, 0).y < de.y ? [{ x: de.x, y: FAIXA_DA_ESTRADA }, ...rota.slice(i), destino] : [...rota.slice(maisPerto(rota, de)), destino];
}

/** Os pontos de onde está até a vaga. */
function casa(de: Ponto, rota: readonly Ponto[] | null, vaga: Ponto): Ponto[] {
  const fim = [{ x: vaga.x, y: FAIXA_DA_ESTRADA }, vaga];
  if (!rota || (de.y <= FAIXA_DA_ESTRADA + 0.1 && de.y > naSede(0, 0).y)) return [{ x: de.x, y: FAIXA_DA_ESTRADA }, ...fim];
  const volta = [...rota].reverse();
  const i = volta.length - 1 - naFrente(rota);
  const daqui = maisPerto(volta, de);
  return daqui > i ? [{ x: de.x, y: FAIXA_DA_ESTRADA }, ...fim] : [...volta.slice(daqui, i + 1), ...fim];
}

/** O caminho da estrada de casa até a área passa por cima disto? Serve para não estacionar nada ali. */
export function tapaCaminho(estradas: readonly string[], setor: Pick<Setor, 'quartos'>, c: Caixa): boolean {
  const crua = rotaAte(estradas, setor);
  if (!crua) return false;
  const [de, ...resto] = pista(crua, new Set(estradas));
  return invade(c, rastro(de!, PARA_LA, resto));
}

/** Um trator e o que se sabe dele agora. */
export interface DaFrota {
  readonly t: Trator;
  readonly vaga: Ponto;
  readonly nivel: number;
  readonly temServico: boolean;
  /** `null`: sem motorista (ou sem área), o lugar dele é a vaga. */
  readonly setor: Setor | null;
  /** As faixas dele na área. */
  readonly faixa: readonly Ponto[];
}

export interface Transito {
  readonly estradas: readonly string[];
  /** Os outros veículos parados. */
  readonly paradas: readonly Caixa[];
  /** O chão que os outros veículos em movimento ocupam agora e logo adiante. */
  readonly passando: readonly Caixa[];
}

const viajando = (t: Trator): boolean => t.onde === 'indo' || t.onde === 'voltando';
const caixaDele = (t: Trator): Caixa => caixaDe(t.lugar, t.anda);
/** Bate ali e antes não batia: quem já está em cima pode sair. */
const entra = (antes: Caixa, depois: Caixa, c: Caixa): boolean => bate(depois, c) && !bate(antes, c);
const invade = (c: Caixa, passos: readonly Passo[]): boolean => passos.some((p) => bate(p.c, c));

/** Pode sair por este caminho? `pede`: só quem trabalha na área está na frente. */
function podeSair(eu: Trator, meu: readonly Passo[], frota: readonly DaFrota[], o: Transito, rastros: ReadonlyMap<Trator, Passo[]>): { resposta: 'sim' | 'nao' | 'pede'; no: Caixa[] } {
  const aqui = caixaDele(eu);
  const fim = meu.at(-1)!;
  const no: Caixa[] = [];
  let pede = false;
  const parado = (c: Caixa): boolean => !bate(aqui, c) && invade(c, meu);
  for (const c of o.paradas) if (parado(c)) no.push(c);
  for (const { t } of frota) {
    if (t === eu) continue;
    const dele = rastros.get(t);
    if (viajando(t) && dele) {
      // Atrás um do outro, no mesmo sentido, pode. Cruzar ou vir de frente, espera.
      const la = dele.at(-1)!;
      const contra = meu.some((m) => bate(m.c, la.c) || dele.some((p) => p.d !== m.d && bate(p.c, m.c))) || invade(fim.c, dele);
      if (contra) no.push(...dele.map((p) => p.c));
    } else if (parado(caixaDele(t))) {
      if (t.onde === 'servico') pede = true;
      else no.push(caixaDele(t));
    }
  }
  return { resposta: no.length ? 'nao' : pede ? 'pede' : 'sim', no };
}

/** Os quadrados debaixo destas caixas. */
function quadrados(caixas: readonly Caixa[]): Set<string> {
  const todos = new Set<string>();
  for (const c of caixas) for (let x = Math.floor(c.x - c.mx); x < c.x + c.mx; x++) for (let y = Math.floor(c.y - c.my); y < c.y + c.my; y++) todos.add(chave(x, y));
  return todos;
}

/** Tenta sair para a área (`ir`) ou para a vaga: pelo caminho de sempre e, se não der, por outra rua. */
function sair(m: DaFrota, frota: readonly DaFrota[], o: Transito, rastros: Map<Trator, Passo[]>, ir: boolean): boolean {
  const { t, setor, vaga, faixa } = m;
  const ruas = new Set(o.estradas);
  let evitar: Set<string> | undefined;
  for (let vez = 0; vez < 2; vez++) {
    const crua = setor && rotaAte(o.estradas, setor, evitar);
    const rota = crua && pista(crua, ruas);
    if (ir && !rota) {
      // Sem rua que chegue, já está lá; só quando o lugar está livre.
      const la = caixaDe(faixa[0]!, PARA_LA);
      if (frota.some((x) => x.t !== t && bate(la, caixaDele(x.t)))) return false;
      Object.assign(t, tratorNaArea(setor!, faixa));
      return true;
    }
    const ponto = ir ? maisPerto(faixa, rota!.at(-1)!) : 0;
    const falta = ir ? ida(t.lugar, rota!, faixa[ponto]!) : casa(t.lugar, rota, vaga);
    const meu = rastro(t.lugar, t.anda, falta);
    const { resposta, no } = podeSair(t, meu, frota, o, rastros);
    if (resposta === 'sim') {
      Object.assign(t, { falta, ponto, onde: ir ? 'indo' : 'voltando', quer: null, preso: 0, rastro: meu, andou: 0 });
      if (ir) t.area = setor!.quartos.join();
      rastros.set(t, meu);
      return true;
    }
    if (resposta === 'pede') {
      if (!viajando(t)) t.quer = meu;
      return false;
    }
    if (!setor) return false;
    evitar = quadrados(no);
  }
  t.quer = null;
  return false;
}

/** Um passo de `segundos` de todos os tratores juntos. */
export function moverFrota(frota: readonly DaFrota[], segundos: number, o: Transito): void {
  if (segundos <= 0) return;
  const rastros = new Map<Trator, Passo[]>();
  for (const { t } of frota) if (viajando(t)) rastros.set(t, adiante(t));

  for (const m of frota) {
    const { t, setor, vaga, faixa } = m;
    const trabalha = m.temServico && setor !== null && faixa.length > 0;
    t.ocioso = m.temServico ? 0 : t.ocioso + segundos;
    const area = setor?.quartos.join() ?? '';
    // Mudou de área no meio: larga tudo e vai para a nova de onde estiver.
    const ir = trabalha && (t.onde === 'vaga' || t.onde === 'voltando' || area !== t.area);
    const voltar = !trabalha && (((t.onde === 'servico' || t.onde === 'indo') && (!setor || t.ocioso > DESISTE_S)) || (t.onde === 'vaga' && (t.lugar.x !== vaga.x || t.lugar.y !== vaga.y)));
    t.confere -= segundos;
    if (!ir && !voltar) t.quer = null;
    else if (t.confere <= 0 && !sair(m, frota, o, rastros, ir)) t.confere = CONFERE_S;
  }

  for (const m of frota) {
    const { t } = m;
    if (viajando(t)) {
      const depois = { lugar: t.lugar, anda: t.anda, falta: [...t.falta] };
      andar(depois, NA_RUA * segundos);
      const [antes, la] = [caixaDele(t), caixaDe(depois.lugar, depois.anda)];
      if (frota.some((x) => x.t !== t && entra(antes, la, caixaDele(x.t))) || o.passando.some((c) => entra(antes, la, c)) || o.paradas.some((c) => entra(antes, la, c))) {
        t.preso += segundos;
        continue;
      }
      t.preso = 0;
      Object.assign(t, depois);
      t.andou += NA_RUA * segundos;
      if (!t.falta.length) t.onde = t.onde === 'indo' ? 'servico' : 'vaga';
      if (t.onde === 'vaga') t.anda = PARA_LA;
      if (viajando(t)) rastros.set(t, adiante(t));
      else rastros.delete(t);
    } else if (t.onde === 'servico') trabalhar(m, frota, segundos, o, rastros);
    else t.anda = PARA_LA;
  }
}

/** Na área: segue as faixas dele, e dá passagem a quem vem pela rua. */
function trabalhar(m: DaFrota, frota: readonly DaFrota[], segundos: number, o: Transito, rastros: ReadonlyMap<Trator, Passo[]>): void {
  const { t, faixa } = m;
  if (!faixa.length) return;
  const aqui = caixaDele(t);
  const pedidos = frota.flatMap((x) => (x.t === t ? [] : [rastros.get(x.t) ?? x.t.quer ?? []])).filter((p) => p.length);
  const naFrente = pedidos.some((p) => invade(aqui, p));
  if (!m.temServico && !t.quer && !naFrente) return void (t.preso = 0);
  let resta = NO_SERVICO * (1 + m.nivel * 0.12) * segundos;
  while (resta > 0.001) {
    const depois = { lugar: t.lugar, anda: t.anda, falta: [faixa[t.ponto % faixa.length]!] };
    resta = andar(depois, resta);
    const la = caixaDe(depois.lugar, depois.anda);
    const fechado =
      frota.some((x) => x.t !== t && entra(aqui, la, caixaDele(x.t))) ||
      o.passando.some((c) => entra(aqui, la, c)) ||
      o.paradas.some((c) => entra(aqui, la, c)) ||
      pedidos.some((p) => invade(la, p) && !invade(aqui, p));
    if (fechado) {
      t.preso += segundos;
      if (t.preso > 1.5) [t.ponto, t.preso] = [t.ponto + 1, 0];
      return;
    }
    t.preso = 0;
    [t.lugar, t.anda] = [depois.lugar, depois.anda];
    if (!depois.falta.length) t.ponto++;
  }
}
