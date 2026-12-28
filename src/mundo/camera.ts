import { ALTURA_DO_QUADRADO, LADO_DO_LOTE, LARGURA_DO_QUADRADO, doMundo, paraMundo, type EnderecoLote, type Ponto } from '../contratos';

/**
 * A CÂMERA
 *
 * Só números, em precisão dupla (15 algarismos). Ninguém aqui anda sozinho: não há animação nem limite
 * escondido. O mapa só muda de lugar com `mover`, que é o dedo, ou a continuação curta do gesto dele
 * quando solta o mapa em movimento (`Deslize`, em `src/mao/movimento.ts`).
 */
/** O mais longe de uma fazenda pequena. Na grande dá para afastar até ela ser só um pedaço da tela (`enquadrar`). */
export const ZOOM_MINIMO = 0.04;
/** Quantas vezes mais longe do que a fazenda inteira na tela ainda se pode ir. */
const ALEM_DA_FAZENDA = 4;
/** Por maior que seja a fazenda, mais longe que isto cada lote é um ponto. */
const ZOOM_DO_FIM = 0.004;
/** O mais perto que "Ver de longe" para, numa fazenda pequena. */
const VER_DE_LONGE = 0.175;
/** Quanto da tela a fazenda inteira ocupa, vista do mais longe: sobra a beira e o lugar dos botões. */
const OCUPA = { largura: 0.92, altura: 0.72 } as const;
export const ZOOM_MAXIMO = 1.5;
/** O jogo abre com a casa à vista e a horta à mão. Em quadrados. */
const CENTRO_AO_ABRIR: Ponto = { x: 4.4, y: 1.8 };

export class CameraDoMapa {
  /** Ponto do mundo no meio da tela. */
  centro: Ponto = paraMundo(CENTRO_AO_ABRIR);
  zoom = 1;
  largura = 1;
  altura = 1;
  /** O mais longe que dá para ver agora. */
  minimo = ZOOM_MINIMO;
  /** Onde a fazenda inteira cabe na tela, e o meio dela, em ponto do mundo. */
  fazenda: { readonly zoom: number; readonly centro: Ponto } = { zoom: VER_DE_LONGE, centro: { x: 0, y: 0 } };

  /** Zoom em que o quadrado serve para o dedo no celular e não fica enorme no computador. */
  static zoomAoAbrir(largura: number, altura: number): number {
    return Math.min(0.9, Math.max(0.55, Math.min(largura, altura) / 1100));
  }

  /** Acerta o mais longe por estes lotes, que são a fazenda inteira. */
  enquadrar(lotes: readonly EnderecoLote[]): void {
    const meiaLargura = (LADO_DO_LOTE * LARGURA_DO_QUADRADO) / 2;
    const cantos = lotes.map(cantoDoLote);
    const [x0, x1] = [Math.min(...cantos.map((c) => c.x)) - meiaLargura, Math.max(...cantos.map((c) => c.x)) + meiaLargura];
    const [y0, y1] = [Math.min(...cantos.map((c) => c.y)), Math.max(...cantos.map((c) => c.y)) + LADO_DO_LOTE * ALTURA_DO_QUADRADO];
    const cabe = Math.min((this.largura * OCUPA.largura) / (x1 - x0), (this.altura * OCUPA.altura) / (y1 - y0));
    this.minimo = Math.min(ZOOM_MINIMO, Math.max(ZOOM_DO_FIM, cabe / ALEM_DA_FAZENDA));
    this.fazenda = { zoom: Math.min(VER_DE_LONGE, Math.max(this.minimo, cabe)), centro: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } };
  }

  noMundo(p: Ponto): Ponto {
    return {
      x: this.centro.x + (p.x - this.largura / 2) / this.zoom,
      y: this.centro.y + (p.y - this.altura / 2) / this.zoom,
    };
  }

  naTela(p: Ponto): Ponto {
    return {
      x: (p.x - this.centro.x) * this.zoom + this.largura / 2,
      y: (p.y - this.centro.y) * this.zoom + this.altura / 2,
    };
  }

  /** Lugar do chão debaixo de um ponto da tela, em quadrados e com fração. */
  noChao(p: Ponto): Ponto {
    return doMundo(this.noMundo(p));
  }

  /** O ponto do mundo que estava em `de` passa a estar em `para`, com o zoom novo. */
  mover(de: Ponto, para: Ponto, fator = 1): void {
    const preso = this.noMundo(de);
    this.zoom = Math.min(ZOOM_MAXIMO, Math.max(this.minimo, this.zoom * fator));
    this.centro = {
      x: preso.x - (para.x - this.largura / 2) / this.zoom,
      y: preso.y - (para.y - this.altura / 2) / this.zoom,
    };
  }
}

/** Canto de trás do lote, em ponto do mundo. */
export function cantoDoLote(lote: EnderecoLote): Ponto {
  return paraMundo({ x: lote.x * LADO_DO_LOTE, y: lote.y * LADO_DO_LOTE });
}

/** Se o lote toca o retângulo do mundo que está na tela. */
export function loteAparece(lote: EnderecoLote, centro: Ponto, largura: number, altura: number, folga = 0): boolean {
  const { x, y } = cantoDoLote(lote);
  const [meiaLargura, alto] = [(LADO_DO_LOTE * LARGURA_DO_QUADRADO) / 2, LADO_DO_LOTE * ALTURA_DO_QUADRADO];
  return x + meiaLargura > centro.x - largura / 2 && x - meiaLargura < centro.x + largura / 2 && y + alto > centro.y - altura / 2 && y < centro.y + altura / 2 + folga;
}

/** Os lotes de uma linha (o mesmo `y`) que aparecem na tela: é por onde passa a estrada sem fim. */
export function linhaVisivel(y: number, centro: Ponto, largura: number, altura: number, folga = 0): EnderecoLote[] {
  const meia = (LADO_DO_LOTE * LARGURA_DO_QUADRADO) / 2;
  const [de, ate] = [Math.floor((centro.x - largura / 2) / meia) + y - 1, Math.ceil((centro.x + largura / 2) / meia) + y + 1];
  return Array.from({ length: ate - de + 1 }, (_, i) => ({ x: de + i, y })).filter((l) => loteAparece(l, centro, largura, altura, folga));
}

/**
 * Lotes que aparecem num retângulo do mundo, do fundo para a frente. `folga` é quanto uma coisa alta
 * pode subir além do seu lote: um lote logo abaixo da tela ainda mostra a ponta do milho.
 */
export function lotesVisiveis(centro: Ponto, largura: number, altura: number, folga = 0): EnderecoLote[] {
  const [esquerda, direita] = [centro.x - largura / 2, centro.x + largura / 2];
  const [cima, baixo] = [centro.y - altura / 2, centro.y + altura / 2 + folga];
  const cantos = [
    [esquerda, cima],
    [direita, cima],
    [esquerda, baixo],
    [direita, baixo],
  ].map(([x, y]) => doMundo({ x: x!, y: y! }));
  const limite = (valores: number[]) =>
    [Math.floor(Math.min(...valores) / LADO_DO_LOTE), Math.floor(Math.max(...valores) / LADO_DO_LOTE)] as const;
  const [x0, x1] = limite(cantos.map((c) => c.x));
  const [y0, y1] = limite(cantos.map((c) => c.y));

  // O retângulo da tela, visto no chão, é um losango: tira os lotes que só estão nas pontas.
  const lotes: EnderecoLote[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (loteAparece({ x, y }, centro, largura, altura, folga)) lotes.push({ x, y });
    }
  }
  return lotes.sort((a, b) => a.x + a.y - (b.x + b.y));
}
