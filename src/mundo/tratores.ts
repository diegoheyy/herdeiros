import { LADO_DO_LOTE, LADO_DO_QUARTO, LOTE_DA_SEDE, eEstrada, loteDoQuadrado, quadradoDoQuarto, type ChaveQuarto, type Ponto, type Setor } from '../contratos';

/**
 * POR ONDE OS TRATORES ANDAM: da porteira pela rua até a área, faixa por faixa enquanto há serviço, e de volta para a
 * porteira quando acaba. É só desenho, conta pura: quem trabalha de verdade são as regras, com o jogo aberto ou não.
 */
const naSede = (x: number, y: number): Ponto => ({ x: x + LOTE_DA_SEDE.x * LADO_DO_LOTE, y: y + LOTE_DA_SEDE.y * LADO_DO_LOTE });
/** Onde cada trator espera: na beira da estrada, depois da porteira. */
export const vagaDoTrator = (n: number): Ponto => naSede(19 + n * 2.6, 10.6);

/** Quadrados por segundo na rua, e no serviço (cada nível do trator anda mais). */
const NA_RUA = 4.5;
const NO_SERVICO = 1.6;
/** Parado este tempo sem serviço, volta para a porteira: antes disso é só o intervalo entre duas tarefas. */
const DESISTE_S = 5;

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
  /** Do mais perto da porteira para o mais longe. */
  readonly ordem: readonly string[];
}
const guardados = new WeakMap<readonly string[], Caminhos>();

/** Todos os caminhos que saem da porteira por estas ruas. */
function caminhos(estradas: readonly string[]): Caminhos {
  let feito = guardados.get(estradas);
  if (feito) return feito;
  const ruas = new Set(estradas);
  const ate = Math.max(naSede(20, 0).x, ...estradas.map((e) => Number(e.split(',')[0]))) + 1;
  const vaga = vagaDoTrator(0);
  const comeco = chave(Math.floor(vaga.x), Math.floor(vaga.y));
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
        const preco = custo(x + dx, y + dy, ruas, ate);
        const la = chave(x + dx, y + dy);
        if (preco === null || d + preco >= (longe.get(la) ?? Infinity)) continue;
        longe.set(la, d + preco);
        vem.set(la, aqui);
        (pilhas[d + preco] ??= []).push(la);
      }
    }
  }
  feito = { vem, ordem };
  guardados.set(estradas, feito);
  return feito;
}

const quartoEm = (x: number, y: number): ChaveQuarto => {
  const l = loteDoQuadrado({ x, y });
  return `${l.x},${l.y}:${(x - l.x * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 1) + (y - l.y * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 2)}` as ChaveQuarto;
};

/** Da porteira até a rua que encosta na área. `null`: nenhuma rua chega lá. */
export function rotaAte(estradas: readonly string[], setor: Pick<Setor, 'quartos'>): Ponto[] | null {
  const { vem, ordem } = caminhos(estradas);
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

/** As faixas do serviço: 3 fileiras de cada vez, indo e voltando. */
export function faixas(setor: Pick<Setor, 'quartos'>): Ponto[] {
  return [...setor.quartos].sort().flatMap((quarto) => {
    const zero = quadradoDoQuarto(quarto, 0);
    const em = (x: number, y: number): Ponto => ({ x: zero.x + x, y: zero.y + y });
    return [em(0.8, 1.5), em(LADO_DO_QUARTO - 0.8, 1.5), em(LADO_DO_QUARTO - 0.8, 4.5), em(0.8, 4.5)];
  });
}

export interface Trator {
  lugar: Ponto;
  anda: Ponto;
  /** `vaga` é na porteira. */
  onde: 'vaga' | 'indo' | 'servico' | 'voltando';
  /** O que falta andar nesta viagem. */
  falta: Ponto[];
  /** Na área, para qual ponto das faixas vai. */
  ponto: number;
  /** Há quanto tempo está sem serviço. */
  ocioso: number;
  /** De que área é o caminho: mudou, vai de novo. */
  area: string;
}

export const tratorNaVaga = (n: number): Trator => ({ lugar: vagaDoTrator(n), anda: { x: 1, y: 0 }, onde: 'vaga', falta: [], ponto: 0, ocioso: Infinity, area: '' });

/** Já trabalhando: para quando o jogo abre, ou com "reduzir movimento". */
export function tratorNaArea(setor: Setor): Trator {
  return { lugar: faixas(setor)[0]!, anda: { x: 1, y: 0 }, onde: 'servico', falta: [], ponto: 1, ocioso: 0, area: setor.quartos.join() };
}

/** Anda `quanto` pelos pontos de `falta`, gastando os que alcança. Devolve o que sobrou. */
function andar(t: Trator, quanto: number): number {
  while (t.falta.length && quanto > 0) {
    const ate = t.falta[0]!;
    const [dx, dy] = [ate.x - t.lugar.x, ate.y - t.lugar.y];
    const tamanho = Math.hypot(dx, dy);
    if (tamanho > 0.01) t.anda = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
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

const maisPerto = (pontos: readonly Ponto[], de: Ponto): number => pontos.reduce((m, p, i) => (Math.hypot(p.x - de.x, p.y - de.y) < Math.hypot(pontos[m]!.x - de.x, pontos[m]!.y - de.y) ? i : m), 0);

/** Da rua mais perto de onde está em diante: quem já está no caminho não volta ao começo dele. */
const dali = (rota: readonly Ponto[], de: Ponto): Ponto[] => rota.slice(maisPerto(rota, de));

/** Um passo de `segundos`. `n` é a vaga dele na porteira. */
export function moverTrator(t: Trator, segundos: number, o: { readonly n: number; readonly nivel: number; readonly temServico: boolean; readonly setor: Setor | null; readonly estradas: readonly string[] }): void {
  t.ocioso = o.temServico ? 0 : t.ocioso + segundos;
  const area = o.setor?.quartos.join() ?? '';
  const rota = o.setor && rotaAte(o.estradas, o.setor);
  const faixa = o.setor ? faixas(o.setor) : [];
  // Mudou de área no meio: larga tudo e vai para a nova de onde estiver.
  const outra = area !== t.area && t.onde !== 'vaga';
  if (o.setor && o.temServico && (outra || t.onde === 'vaga' || t.onde === 'voltando')) {
    t.area = area;
    if (!rota) return void Object.assign(t, tratorNaArea(o.setor)); // sem rua que chegue, já está lá
    t.ponto = maisPerto(faixa, rota.at(-1)!);
    t.falta = [...dali(rota, t.lugar), faixa[t.ponto]!];
    t.onde = 'indo';
  } else if ((t.onde === 'servico' || t.onde === 'indo') && (!o.setor || t.ocioso > DESISTE_S)) {
    t.falta = [...(rota ? [...rota].reverse().slice(maisPerto([...rota].reverse(), t.lugar)) : []), vagaDoTrator(o.n)];
    if (!rota) t.lugar = vagaDoTrator(o.n);
    t.onde = 'voltando';
  }
  if (t.onde === 'indo' || t.onde === 'voltando') {
    andar(t, NA_RUA * segundos);
    if (!t.falta.length) t.onde = t.onde === 'indo' ? 'servico' : 'vaga';
    if (t.onde === 'vaga') t.anda = { x: 1, y: 0 };
    return;
  }
  if (t.onde === 'vaga') return void (t.lugar = vagaDoTrator(o.n));
  if (!o.temServico || !faixa.length) return;
  let resta = NO_SERVICO * (1 + o.nivel * 0.12) * segundos;
  while (resta > 0.001) {
    t.falta = [faixa[t.ponto % faixa.length]!];
    resta = andar(t, resta);
    if (!t.falta.length) t.ponto++;
  }
  t.falta = [];
}
