import { ALTURA_DO_QUADRADO, LADO_DO_LOTE, LARGURA_DO_QUADRADO, doMundo, paraMundo, type EnderecoLote, type Ponto } from '../contratos';

/**
 * A CÂMERA
 *
 * Só números, em precisão dupla (15 algarismos). Ninguém aqui anda sozinho: não há animação nem limite
 * escondido. O mapa só muda de lugar com `mover`, que é o dedo, ou a continuação curta do gesto dele
 * quando solta o mapa em movimento (`Deslize`, em `src/mao/movimento.ts`).
 */
export const ZOOM_MINIMO = 0.175;
export const ZOOM_MAXIMO = 1.5;
/** O jogo abre com a casa à vista e a horta à mão. Em quadrados. */
const CENTRO_AO_ABRIR: Ponto = { x: 4.5, y: 1.5 };

export class CameraDoMapa {
  /** Ponto do mundo no meio da tela. */
  centro: Ponto = paraMundo(CENTRO_AO_ABRIR);
  zoom = 1;
  largura = 1;
  altura = 1;

  /** Zoom em que o quadrado serve para o dedo no celular e não fica enorme no computador. */
  static zoomAoAbrir(largura: number, altura: number): number {
    return Math.min(0.9, Math.max(0.55, Math.min(largura, altura) / 1100));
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
    this.zoom = Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, this.zoom * fator));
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
  const meiaLargura = (LADO_DO_LOTE * LARGURA_DO_QUADRADO) / 2;
  const meiaAltura = (LADO_DO_LOTE * ALTURA_DO_QUADRADO) / 2;
  const lotes: EnderecoLote[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const meio = paraMundo({ x: (x + 0.5) * LADO_DO_LOTE, y: (y + 0.5) * LADO_DO_LOTE });
      const passaDosLados = meio.x + meiaLargura <= esquerda || meio.x - meiaLargura >= direita;
      const passaDeAltura = meio.y + meiaAltura <= cima || meio.y - meiaAltura >= baixo;
      if (!passaDosLados && !passaDeAltura) lotes.push({ x, y });
    }
  }
  return lotes.sort((a, b) => a.x + a.y - (b.x + b.y));
}
