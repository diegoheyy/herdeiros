import {
  LADO_DA_FABRICA,
  LADO_DO_LOTE,
  LADO_DO_PREDIO,
  LADO_DO_QUINTAL,
  LADO_DO_QUARTO,
  LOTE_DA_SEDE,
  noQuintalDaCasa,
  quadradoDoQuarto,
  type EnderecoQuadrado,
  type Estado,
  type NomeDaFigura,
  type Ponto,
} from '../contratos';

/**
 * A ARRUMAÇÃO DO QUINTAL, "a praça no meio" (escolha do Diego em 2026-12-28): a fonte no centro, e em volta dela as
 * casinhas do pessoal, o descanso, as galinhas e o paiol, com caminhos ligando tudo.
 *
 * Cada coisa que cresce já tem o seu lugar guardado; enquanto não chega, ali há um canteiro ou uma árvore. Os
 * lugares são em quadrados, contados do canto do lote da casa: colunas 0 a 17, linhas -6 a 11.
 *
 * Numa fazenda antiga pode haver curral, fábrica ou árvore em cima do quintal. Eles não se mexem: a coisa da casa
 * vai para o lugar livre mais perto, e o enfeite some. Isso se decide ao abrir o jogo, e não muda com ele aberto,
 * para nada trocar de lugar sozinho.
 */
export interface Enfeite {
  readonly figura: NomeDaFigura;
  /** Qual das cores, de 0 a 2. */
  readonly cor?: number;
  readonly tamanho?: number;
}

export interface Arrumacao {
  readonly casa: Ponto;
  readonly quadro: Ponto;
  readonly galinheiro: Ponto;
  readonly paiol: Ponto;
  readonly esterqueira: Ponto;
  /** Na ordem em que se constroem. */
  readonly casinhas: readonly Ponto[];
  readonly mesa: Ponto;
  readonly sinuca: Ponto;
  readonly cadeira: Ponto;
  /** O meio do varal de bandeirinhas das metas. */
  readonly varal: Ponto;
  /** Os dez detalhes do nível 6 da casa em diante, na ordem. O terceiro são as luzes, no apoio da casa. */
  readonly detalhes: readonly Ponto[];
  /** O que está ali desde o primeiro dia. */
  readonly enfeites: readonly (Ponto & Enfeite)[];
}

/** O ninho, o cocho e o terreiro das galinhas acompanham o galinheiro. */
export const DO_GALINHEIRO = { ninho: { x: -1.7, y: 2.2 }, cocho: { x: 1.8, y: 2.2 }, terreiro: { x: -2.4, y: 2.9, largura: 5.4, altura: 2.6 } } as const;

/** Uma casinha a cada tantas melhorias do alojamento, até encher os lugares. O número continua contando. */
export const MELHORIAS_POR_CASINHA = 3;
export const quantasCasinhas = (alojamento: number, lugares: number): number => Math.min(lugares, Math.ceil(alojamento / MELHORIAS_POR_CASINHA));

const p = (x: number, y: number): Ponto => ({ x, y });
const canteiro = (cor: number): Enfeite => ({ figura: 'cenario/detalhe2', cor });
const arvore = (tamanho: number): Enfeite => ({ figura: 'cenario/laranja2', tamanho });

export const PRACA: Arrumacao = {
  casa: p(2.2, 8),
  quadro: p(11, 8.2),
  galinheiro: p(14.6, -0.6),
  paiol: p(14.4, -4),
  esterqueira: p(17, -4.6),
  casinhas: [p(1.6, 2), p(1.6, -1.2), p(1.6, -4.4), p(4.9, -4.4), p(8.1, -4.4), p(11, -4.4)],
  mesa: p(5.2, 3.6),
  sinuca: p(5.2, 0.4),
  cadeira: p(6.6, 5.4),
  varal: p(10.7, 3.9),
  detalhes: [p(1.3, 11.5), p(8.7, 11.5), p(2.2, 8), p(10.8, 5.4), p(7, 7.2), p(8.5, 0.5), p(9.8, -2.3), p(3.9, -2.6), p(10.5, 2.5), p(11.4, 11.5)],
  enfeites: [
    { ...p(6.6, 2.2), ...canteiro(0) },
    { ...p(10.4, -1), ...canteiro(1) },
    { ...p(6.8, 11.5), ...canteiro(2) },
    { ...p(11.1, 1), ...arvore(0.8) },
  ],
};

/** O que guarda o lugar do que ainda não chegou. */
export const GUARDA_DA_CASINHA: readonly Enfeite[] = [canteiro(0), arvore(0.7), canteiro(1), canteiro(2), arvore(0.7), canteiro(0)];
export const GUARDA_DO_QUADRO = canteiro(1);
export const GUARDA_DO_PAIOL = arvore(0.9);
export const GUARDA_DO_DETALHE: Readonly<Record<number, Enfeite>> = { 5: arvore(1) };

/** O pátio de máquinas: só chão. Quem estaciona ali são os tratores e a carreta. */
export const noPatio = (coluna: number, linha: number): boolean => coluna >= 12 && coluna <= 17 && ((linha >= 6 && linha <= 8) || linha === 11);
const naRua = (coluna: number, linha: number): boolean => coluna >= 1 && (linha === 9 || linha === 10);
/** O ramo da estrada até a horta. */
const noRamo = (coluna: number, linha: number): boolean => linha === 11 && (coluna === 4 || coluna === 5);

const entre = (n: number, de: number, ate: number): boolean => n >= de && n <= ate;
/** O caminho de terra: a volta da fonte, a descida até a estrada, e um ramo para as casinhas e outro para as galinhas. */
export function noCaminho(x: number, y: number): boolean {
  if (entre(x, 7, 9) && entre(y, -1, 1)) return !(x === 8 && y === 0);
  return (x === 8 && entre(y, 2, 8)) || (y === 0 && entre(x, 10, 12)) || (y === -2 && entre(x, 3, 8)) || (y === -3 && entre(x, 7, 8)) || (x === 3 && entre(y, -1, 2));
}

/**
 * O chão de cada quadrado do quintal. A estrada entra pela porteira e passa na frente da casa; dela sai um ramo até
 * a horta, que é por onde a colheita chega à caminhonete.
 */
export function chaoDaSede(coluna: number, linha: number): 'terra/limpo' | 'terra/estradaX' | 'terra/estradaY' {
  if (naRua(coluna, linha)) return 'terra/estradaX';
  return noRamo(coluna, linha) || noPatio(coluna, linha) || noCaminho(coluna, linha) ? 'terra/estradaY' : 'terra/limpo';
}

/** Do mundo para a conta do quintal. */
export const doQuintal = ({ x, y }: EnderecoQuadrado): readonly [coluna: number, linha: number] => [x - LOTE_DA_SEDE.x * LADO_DO_LOTE, y - LOTE_DA_SEDE.y * LADO_DO_LOTE];

/** Onde a cerca do quintal se abre: no ramo da horta. As ruas do jogador se abrem sozinhas. */
export const passaPeloRamo = (q: EnderecoQuadrado): boolean => noRamo(...doQuintal(q));

/** Da porteira em diante, nenhuma cerca fecha o acostamento: por ele andam o trator (linha 8) e a carreta (11). */
export function saidaDoPatio(q: EnderecoQuadrado): boolean {
  const [coluna, linha] = doQuintal(q);
  return coluna >= LADO_DO_QUINTAL && (linha === 8 || linha === 11);
}

/** O que uma fazenda antiga tem em cima do quintal, em quadrados dele. */
export function ocupadosDoQuintal({ bichos, campo, industria, sede }: Pick<Estado, 'bichos' | 'campo' | 'industria' | 'sede'>): ReadonlySet<string> {
  const casas = new Set<string>();
  const por = (q: EnderecoQuadrado, lado = 1) => {
    for (let i = 0; i < lado * lado; i++) {
      const casa = { x: q.x + (i % lado), y: q.y + Math.floor(i / lado) };
      if (noQuintalDaCasa(casa)) casas.add(doQuintal(casa).join());
    }
  };
  for (const quarto of [...Object.values(bichos?.lugares ?? {}), ...(bichos?.mais ?? []).map((m) => m.quarto)]) por(quadradoDoQuarto(quarto, 0), LADO_DO_QUARTO);
  for (const c of bichos?.colmeias ?? []) por(c);
  for (const f of industria?.fabricas ?? []) por(f, LADO_DA_FABRICA);
  for (const predio of Object.values(sede?.predios ?? {})) por(predio, LADO_DO_PREDIO);
  for (const a of campo?.arvores ?? []) por(a, 2);
  for (const e of campo?.estradas ?? []) {
    const [x, y] = e.split(',').map(Number) as [number, number];
    por({ x, y });
  }
  return casas;
}

/** Quanto cada coisa toma em volta do pé: para trás e para a frente, em x e em y. */
type Chao = readonly [x0: number, x1: number, y0: number, y1: number];
const CHAO = {
  casa: [-2.2, 2.8, -3, 0.9],
  quadro: [-0.7, 0.7, -0.4, 0.4],
  galinheiro: [-2.4, 3, -1.3, 5.4],
  paiol: [-1.7, 2, -1.3, 1.3],
  esterqueira: [-0.9, 0.9, -0.9, 0.9],
  casinha: [-1.2, 1.2, -1.1, 1.1],
  mesa: [-0.9, 0.9, -0.5, 0.5],
  sinuca: [-1.3, 1.3, -0.6, 0.6],
  cadeira: [-0.4, 0.4, -0.4, 0.4],
  varal: [-1.5, 1.5, -0.35, 0.35],
  detalhe: [-0.6, 0.6, -0.4, 0.4],
} as const satisfies Record<string, Chao>;

const area = (em: Ponto, [x0, x1, y0, y1]: Chao): Chao => [em.x + x0, em.x + x1, em.y + y0, em.y + y1];
const batem = (a: Chao, b: Chao): boolean => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
function quadradosDe([x0, x1, y0, y1]: Chao): readonly (readonly [number, number])[] {
  const lista: [number, number][] = [];
  for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) lista.push([x, y]);
  return lista;
}

/** Tudo no lugar da praça, menos o que tiver algo em cima: esse vai para o lugar livre mais perto. */
export function arrumar(ocupados: ReadonlySet<string>): Arrumacao {
  if (!ocupados.size) return PRACA;
  const desocupado = (a: Chao) => quadradosDe(a).every(([x, y]) => !ocupados.has(`${x},${y}`));
  /** Quem ainda cabe no lugar da praça tem preferência nele. */
  const daPraca: Chao[] = [
    area(PRACA.casa, CHAO.casa),
    area(PRACA.quadro, CHAO.quadro),
    area(PRACA.galinheiro, CHAO.galinheiro),
    area(PRACA.paiol, CHAO.paiol),
    area(PRACA.mesa, CHAO.mesa),
    area(PRACA.sinuca, CHAO.sinuca),
    area(PRACA.esterqueira, CHAO.esterqueira),
    ...PRACA.casinhas.map((c) => area(c, CHAO.casinha)),
    area(PRACA.cadeira, CHAO.cadeira),
    ...PRACA.detalhes.map((d) => area(d, CHAO.detalhe)),
    area(PRACA.varal, CHAO.varal),
  ].filter(desocupado);
  const postos: Chao[] = [];
  const mudados: Chao[] = [];

  /** O lugar livre mais perto. `aperto` 0: longe dos caminhos e de tudo; 1: pode no caminho; 2: pode tirar o lugar de outro. */
  function procurar(em: Ponto, chao: Chao, aperto: number): Ponto | null {
    let [melhor, menor]: [Ponto | null, number] = [null, Infinity];
    const evita = aperto < 2 ? [...postos, ...daPraca] : postos;
    for (let x = 0.5; x < 18; x += 0.5) {
      for (let y = -5.5; y < 9; y += 0.5) {
        const longe = Math.hypot(x - em.x, y - em.y);
        const a = area({ x, y }, chao);
        if (longe >= menor || a[0] < 0 || a[1] > 18 || a[2] < -6 || a[3] > 9 || evita.some((b) => batem(a, b))) continue;
        if (quadradosDe(a).some(([c, l]) => ocupados.has(`${c},${l}`) || noPatio(c, l) || naRua(c, l) || (aperto < 1 && noCaminho(c, l)))) continue;
        [melhor, menor] = [{ x, y }, longe];
      }
    }
    return melhor;
  }

  function por(em: Ponto, chao: Chao): Ponto {
    const nele = area(em, chao);
    if (desocupado(nele) && !mudados.some((b) => batem(nele, b))) {
      postos.push(nele);
      return em;
    }
    const lugar = procurar(em, chao, 0) ?? procurar(em, chao, 1) ?? procurar(em, chao, 2) ?? em;
    postos.push(area(lugar, chao));
    mudados.push(area(lugar, chao));
    return lugar;
  }

  // O que não pode faltar escolhe primeiro. A casa e o quadro ficam no lote da casa, onde nunca houve nada em cima.
  const casa = por(PRACA.casa, CHAO.casa);
  const quadro = por(PRACA.quadro, CHAO.quadro);
  const galinheiro = por(PRACA.galinheiro, CHAO.galinheiro);
  const paiol = por(PRACA.paiol, CHAO.paiol);
  return {
    casa,
    quadro,
    galinheiro,
    paiol,
    mesa: por(PRACA.mesa, CHAO.mesa),
    sinuca: por(PRACA.sinuca, CHAO.sinuca),
    esterqueira: por(PRACA.esterqueira, CHAO.esterqueira),
    casinhas: PRACA.casinhas.map((c) => por(c, CHAO.casinha)),
    cadeira: por(PRACA.cadeira, CHAO.cadeira),
    detalhes: PRACA.detalhes.map((d, i) => (i === 2 ? casa : d.y > 9 ? d : por(d, CHAO.detalhe))),
    // Por último: enfeite não tira o lugar de ninguém.
    varal: por(PRACA.varal, CHAO.varal),
    enfeites: PRACA.enfeites.filter((e) => e.y > 9 || (desocupado(area(e, CHAO.detalhe)) && !mudados.some((b) => batem(area(e, CHAO.detalhe), b)))),
  };
}

/** A arrumação da fazenda aberta. Quem desenha e quem ouve o toque leem daqui. */
export let aqui: Arrumacao = PRACA;
export function arrumarPara(estado: Estado): void {
  aqui = arrumar(ocupadosDoQuintal(estado));
}

/** Os quadrados do quintal com uma construção em cima, para os tratores darem a volta. */
let contados: { de: Arrumacao; quadrados: ReadonlySet<string> } | null = null;
export function dePe(): ReadonlySet<string> {
  if (contados?.de !== aqui) {
    const { casa, quadro, galinheiro, paiol, esterqueira, casinhas, mesa, sinuca } = aqui;
    const chaos = [area(casa, CHAO.casa), area(quadro, CHAO.quadro), area(galinheiro, CHAO.galinheiro), area(paiol, CHAO.paiol), area(esterqueira, CHAO.esterqueira), area(mesa, CHAO.mesa), area(sinuca, CHAO.sinuca), ...casinhas.map((c) => area(c, CHAO.casinha))];
    contados = { de: aqui, quadrados: new Set(chaos.flatMap(quadradosDe).map(([x, y]) => `${x},${y}`)) };
  }
  return contados.quadrados;
}
