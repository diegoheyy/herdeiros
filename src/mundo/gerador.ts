import {
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  QUADRADOS_NO_LOTE,
  TRALHAS,
  eEstrada,
  mesmoLugar,
  noQuintalDaCasa,
  quadradoDoIndice,
  sortear,
  type EnderecoLote,
  type EnderecoQuadrado,
  type GeradorDeLote,
  type IdTralha,
  type Quadrado,
} from '../contratos';

/**
 * Como nasce um lote abandonado: tudo mato, com a tralha em dois ou três montes e chão calmo entre
 * eles. Cada monte tem um assunto (entulho de obra, lixo de cozinha, coisa de roça), para parecer
 * que alguém largou aquilo ali, e não que foi salpicado.
 *
 * Função pura, sem nada de tela. As regras também usam.
 */
const LIMPO: Quadrado = { chao: 'limpo', tralha: null, planta: null };
const MATO: Quadrado = { chao: 'mato', tralha: null, planta: null };
const COM_TRALHA = Object.fromEntries(
  TRALHAS.map((tipo) => [tipo, { chao: 'mato', tralha: { tipo }, planta: null } satisfies Quadrado]),
) as Record<IdTralha, Quadrado>;

const ASSUNTOS: readonly (readonly IdTralha[])[] = [
  ['telha', 'tijolo', 'tabua', 'telha', 'arame', 'balde'],
  ['lata', 'garrafa', 'panela', 'jornal', 'lata', 'bota'],
  ['toco', 'pedra', 'roda', 'caixote', 'pedra', 'arame'],
  ['pneu', 'lata', 'pneu', 'garrafa', 'tabua', 'caixote'],
];

/** Um número por assunto de sorteio, para um não repetir o resultado do outro. */
const S = { quantos: 101, onde: 102, tamanho: 103, assunto: 104, cai: 105, qual: 106, mato: 107 } as const;

/** Tralhas por lote. A faixa é estreita de propósito: todo lote dá mais ou menos o mesmo trabalho. */
const TRALHAS_MIN = 24;
const TRALHAS_MAX = 32;

export const gerarLote: GeradorDeLote = (semente, endereco) => {
  const { x, y } = endereco;
  if (mesmoLugar(endereco, LOTE_DA_SEDE)) {
    return { x, y, dono: false, quadrados: Array.from({ length: QUADRADOS_NO_LOTE }, () => LIMPO) };
  }

  const { montes, descanso } = montesDoLote(semente, endereco);
  // Cada quadrado ganha uma nota: quanto mais perto do meio de um monte, menor. Os de menor nota
  // recebem tralha. O sorteio na nota deixa a beira do monte irregular.
  const notas = Array.from({ length: QUADRADOS_NO_LOTE }, (_, indice) => {
    const q = quadradoDoIndice(endereco, indice);
    const [col, lin] = [indice % LADO_DO_LOTE, Math.floor(indice / LADO_DO_LOTE)];
    let nota = Infinity;
    let dono = 0;
    if (noDescanso(descanso, col, lin)) return { indice, dono, nota };
    montes.forEach((m, i) => {
      const n = Math.hypot(col + 0.5 - m.x, lin + 0.5 - m.y) / m.raio;
      if (n < nota) [nota, dono] = [n, i];
    });
    return { indice, dono, nota: nota + sortear(semente, S.cai, q.x, q.y) * 0.75 };
  });
  const quantas = TRALHAS_MIN + Math.floor(sortear(semente, S.quantos, x, y, 1) * (TRALHAS_MAX - TRALHAS_MIN + 1));
  notas.sort((a, b) => a.nota - b.nota || a.indice - b.indice);

  const quadrados = Array.from({ length: QUADRADOS_NO_LOTE }, () => MATO);
  for (const { indice, dono } of notas.slice(0, quantas)) {
    const q = quadradoDoIndice(endereco, indice);
    const tipos = montes[dono]!.tipos;
    quadrados[indice] = COM_TRALHA[tipos[Math.floor(sortear(semente, S.qual, q.x, q.y) * tipos.length)]!];
  }
  quadrados.forEach((_, indice) => {
    const q = quadradoDoIndice(endereco, indice);
    if (eEstrada(q) || noQuintalDaCasa(q)) quadrados[indice] = LIMPO;
  });
  return { x, y, dono: false, quadrados };
};

interface Monte {
  readonly x: number;
  readonly y: number;
  readonly raio: number;
  readonly tipos: readonly IdTralha[];
}

/** Um monte em dois ou três dos quatro quartos do lote. O miolo do último quarto fica sem tralha. */
function montesDoLote(semente: number, { x, y }: EnderecoLote): { montes: readonly Monte[]; descanso: number } {
  const sorte = (assunto: number, i: number) => sortear(semente, assunto, x, y, i);
  const quartos = [0, 1, 2, 3].sort((a, b) => sorte(S.onde, a) - sorte(S.onde, b));
  const descanso = quartos.pop()!;
  if (sorte(S.quantos, 0) < 0.35) quartos.pop();
  const primeiro = Math.floor(sorte(S.assunto, 9) * ASSUNTOS.length);
  const montes = quartos.map((quarto, i) => ({
    x: (quarto % 2) * 6 + 1.6 + sorte(S.onde, 10 + quarto) * 2.8,
    y: Math.floor(quarto / 2) * 6 + 1.6 + sorte(S.onde, 20 + quarto) * 2.8,
    raio: 1 + sorte(S.tamanho, quarto) * 0.7,
    tipos: ASSUNTOS[(primeiro + i) % ASSUNTOS.length]!,
  }));
  return { montes, descanso };
}

/** Os 4 x 4 do meio do quarto. */
function noDescanso(quarto: number, coluna: number, linha: number): boolean {
  const [c, l] = [coluna - (quarto % 2) * 6, linha - Math.floor(quarto / 2) * 6];
  return c >= 1 && c <= 4 && l >= 1 && l <= 4;
}

/**
 * Altura do mato neste quadrado, de 0 (ralo, quase chão) a 1 (moita alta). Só serve ao desenho: para
 * as regras, mato é mato. Muda devagar de um quadrado para o outro e atravessa a divisa dos lotes.
 */
export function alturaDoMato(semente: number, { x, y }: EnderecoQuadrado): number {
  const grande = ondula(semente, x / 4.5, y / 4.5, 0);
  const fina = sortear(semente, S.mato, x, y, 9);
  // Puxa para as pontas: ou é moita, ou é descanso.
  const k = Math.min(1, Math.max(0, (grande - 0.3) / 0.3));
  return Math.min(1, Math.max(0, k * k * (3 - 2 * k) * 0.8 + fina * 0.2));
}

/** Sorteio suavizado: valor em pontos de uma grade, com passagem macia entre eles. */
function ondula(semente: number, x: number, y: number, camada: number): number {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const macio = (t: number) => t * t * (3 - 2 * t);
  const [tx, ty] = [macio(x - x0), macio(y - y0)];
  const v = (i: number, j: number) => sortear(semente, S.mato, x0 + i, y0 + j, camada);
  const cima = v(0, 0) + (v(1, 0) - v(0, 0)) * tx;
  const baixo = v(0, 1) + (v(1, 1) - v(0, 1)) * tx;
  return cima + (baixo - cima) * ty;
}
