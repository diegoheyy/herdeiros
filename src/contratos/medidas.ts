/**
 * MEDIDAS E ENDEREÇOS
 *
 * Três jeitos de falar de lugar, sempre com estes nomes:
 *
 * - **Endereço de lote** `{ x, y }`: inteiro, pode ser negativo, sem limite prático.
 * - **Endereço de quadrado** `{ x, y }`: inteiro, contado no mundo todo (não dentro do lote).
 *   O lote (1, 0) tem os quadrados de x = 12 até 23.
 * - **Ponto do mundo** `{ x, y }`: em unidades de desenho, depois da vista isométrica.
 *
 * Exemplo:
 * ```ts
 * loteDoQuadrado({ x: -1, y: 13 });      // { x: -1, y: 1 }
 * indiceNoLote({ x: -1, y: 13 });        // 23  (coluna 11, linha 1)
 * quadradoDoIndice({ x: -1, y: 1 }, 23); // { x: -1, y: 13 }
 * ```
 *
 * CUIDADO ao desenhar longe da origem: a placa de vídeo só tem 7 algarismos de precisão. Nunca
 * mande a ela um ponto do mundo inteiro; subtraia a câmera antes (`src/mundo/index.ts` mostra).
 */

/** Quadrados em cada lado do lote. */
export const LADO_DO_LOTE = 12;
export const QUADRADOS_NO_LOTE = LADO_DO_LOTE * LADO_DO_LOTE;

/**
 * Tamanho do losango de um quadrado, em unidades do mundo (1 unidade = 1 px do CSS com zoom 1).
 * É a medida de `docs/ESTILO.md`. No celular em pé, o lote inteiro aparece com zoom perto de 0,25.
 */
export const LARGURA_DO_QUADRADO = 128;
export const ALTURA_DO_QUADRADO = 64;
/** Quanto subir na tela para cada unidade de altura (uma unidade = o lado de um quadrado). */
export const SUBIDA_POR_ALTURA = 78.4;

export interface EnderecoLote {
  readonly x: number;
  readonly y: number;
}

export interface EnderecoQuadrado {
  readonly x: number;
  readonly y: number;
}

export interface Ponto {
  readonly x: number;
  readonly y: number;
}

/** Endereço do lote escrito como texto, para servir de chave: `"3,-2"`. */
export type ChaveLote = `${number},${number}`;

export function chaveDoLote(lote: EnderecoLote): ChaveLote {
  return `${lote.x},${lote.y}`;
}

export function mesmoLugar(a: Ponto, b: Ponto): boolean {
  return a.x === b.x && a.y === b.y;
}

/**
 * Onde ficam a casinha, a caminhonete, a porteira e a estrada. Encosta no lote inicial (0, 0), pelo
 * lado de cima e da direita, para a casa não tapar a horta. Não está à venda, não se planta nela e
 * nasce limpa, sem mato nem tralha.
 */
export const LOTE_DA_SEDE: EnderecoLote = { x: 0, y: -1 };

/**
 * A ESTRADA sai da porteira e segue sem fim para o lado de x crescente, pelas linhas 9 e 10 dos lotes à direita
 * da sede. Ali não nasce mato nem tralha, não há cerca atravessada e não se planta.
 */
export const LINHAS_DA_ESTRADA: readonly number[] = [9, 10];

export function eEstrada(quadrado: EnderecoQuadrado): boolean {
  const lote = loteDoQuadrado(quadrado);
  return lote.y === LOTE_DA_SEDE.y && lote.x > LOTE_DA_SEDE.x && LINHAS_DA_ESTRADA.includes(quadrado.y - lote.y * LADO_DO_LOTE);
}

export function loteDoQuadrado(quadrado: EnderecoQuadrado): EnderecoLote {
  // "+ 0" troca -0 por 0.
  return {
    x: Math.floor(quadrado.x / LADO_DO_LOTE) + 0,
    y: Math.floor(quadrado.y / LADO_DO_LOTE) + 0,
  };
}

/** Posição do quadrado na lista `lote.quadrados`: de 0 a 143, linha por linha. */
export function indiceNoLote(quadrado: EnderecoQuadrado): number {
  const lote = loteDoQuadrado(quadrado);
  const coluna = quadrado.x - lote.x * LADO_DO_LOTE;
  const linha = quadrado.y - lote.y * LADO_DO_LOTE;
  return linha * LADO_DO_LOTE + coluna;
}

export function quadradoDoIndice(lote: EnderecoLote, indice: number): EnderecoQuadrado {
  return {
    x: lote.x * LADO_DO_LOTE + (indice % LADO_DO_LOTE),
    y: lote.y * LADO_DO_LOTE + Math.floor(indice / LADO_DO_LOTE),
  };
}

/** Os quatro lotes que encostam de lado (diagonal não conta). */
export function vizinhosDoLote(lote: EnderecoLote): readonly EnderecoLote[] {
  return [
    { x: lote.x + 1, y: lote.y },
    { x: lote.x - 1, y: lote.y },
    { x: lote.x, y: lote.y + 1 },
    { x: lote.x, y: lote.y - 1 },
  ];
}

/**
 * Quadrados que a mão pega de uma vez, num bloco de `lado` x `lado` em volta de `centro`.
 * O `lado` vem de `regras.alcance(estado, ferramenta)`. A mão e o robô usam esta mesma conta.
 */
export function quadradosAoAlcance(
  centro: EnderecoQuadrado,
  lado: number,
): readonly EnderecoQuadrado[] {
  const recuo = Math.floor((lado - 1) / 2);
  const lista: EnderecoQuadrado[] = [];
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      lista.push({ x: centro.x - recuo + x, y: centro.y - recuo + y });
    }
  }
  return lista;
}

/**
 * Vista isométrica: x cresce para a direita e para baixo; y, para a esquerda e para baixo.
 * Aceita fração: o centro do quadrado (3, 4) é `paraMundo({ x: 3.5, y: 4.5 })`.
 */
export function paraMundo(p: Ponto): Ponto {
  return {
    x: (p.x - p.y) * (LARGURA_DO_QUADRADO / 2),
    y: (p.x + p.y) * (ALTURA_DO_QUADRADO / 2),
  };
}

/** O contrário de `paraMundo`. Use `Math.floor` em x e y para saber qual é o quadrado. */
export function doMundo(p: Ponto): Ponto {
  const a = p.x / (LARGURA_DO_QUADRADO / 2);
  const b = p.y / (ALTURA_DO_QUADRADO / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}
