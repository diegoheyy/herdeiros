/**
 * CLIMA: a luz de fim de tarde e as sombras de nuvem.
 *
 * A luz é a da cena de arte aprovada, só no mapa: um tom quente nas camadas do mapa (tinta, não custa nada) e um
 * brilho fraco que vem do canto de cima. As nuvens são manchas macias presas ao mundo, que passam devagar.
 */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Ponto } from '../contratos';

/** O tom que multiplica o mapa. */
export const TOM = 0xfffbf3;

/** `c` multiplicada pelo tom, para o fundo, que não é uma camada. */
export function comTom(c: number): number {
  const canal = (d: number) => Math.round((((c >> d) & 255) * ((TOM >> d) & 255)) / 255) << d;
  return canal(16) | canal(8) | canal(0);
}

function pintar(largura: number, altura: number, desenho: (c: CanvasRenderingContext2D) => void): Texture {
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  desenho(tela.getContext('2d')!);
  return Texture.from(tela);
}

function mancha(c: CanvasRenderingContext2D, x: number, y: number, raio: number, dentro: string, fora: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, raio);
  g.addColorStop(0, dentro);
  g.addColorStop(1, fora);
  c.fillStyle = g;
  c.fillRect(x - raio, y - raio, raio * 2, raio * 2);
}

/** O brilho que soma luz, do canto de cima para a esquerda. Fica na tela, por cima do mapa e debaixo da luva. */
export function montarBrilho(): { readonly figura: Sprite; ajustar(largura: number, altura: number): void } {
  const figura = new Sprite(pintar(256, 256, (c) => mancha(c, 128, 128, 128, 'rgba(255,196,60,0.05)', 'rgba(255,196,60,0)')));
  figura.anchor.set(0.5);
  figura.blendMode = 'add';
  return {
    figura,
    ajustar(largura, altura) {
      figura.width = figura.height = Math.max(largura, altura * 0.8) * 2.2;
      figura.position.set(largura * 0.2, altura * 0.05);
    },
  };
}

/** Tamanho de uma nuvem no chão do mapa. */
const [LARGURA, ALTURA] = [1500, 900];
/** Pontos do mapa por segundo, para a direita e um pouco para baixo. */
const [ANDA_X, ANDA_Y] = [34, 9];
/** Abaixo deste zoom elas somem, aos poucos, para a troca não dar salto. */
const [SOME, INTEIRAS] = [0.22, 0.3];
const FORCA = 0.13;
/** Onde cada uma começa (parte do trecho que se repete) e o tamanho dela. */
const NUVENS = [
  { u: 0.42, v: 0.34, k: 1 },
  { u: 0.9, v: 0.72, k: 0.8 },
  { u: 0.13, v: 0.93, k: 1.15 },
] as const;
/** As bolas que formam o contorno de uma nuvem, na figura de 256 x 160. */
const BOLAS = [
  [78, 92, 66],
  [128, 70, 68],
  [178, 88, 70],
  [118, 100, 58],
  [210, 104, 44],
  [46, 106, 44],
] as const;

export interface Vista {
  /** O ponto do mapa no meio da tela. */
  readonly centro: Ponto;
  readonly largura: number;
  readonly altura: number;
  readonly zoom: number;
}

export function montarNuvens(): {
  readonly camada: Container;
  /** Põe cada uma no lugar; `naCamada` traduz do mapa para a camada. Devolve se alguma está na tela. */
  mover(ms: number, vista: Vista, ligadas: boolean, naCamada: (p: Ponto) => Ponto): boolean;
} {
  const textura = pintar(256, 160, (c) => {
    for (const [x, y, raio] of BOLAS) mancha(c, x, y, Math.min(raio, y, 160 - y, x, 256 - x), 'rgba(109,90,120,0.85)', 'rgba(109,90,120,0)');
  });
  const camada = new Container();
  const figuras = NUVENS.map(({ k }) => {
    const s = new Sprite(textura);
    s.anchor.set(0.5);
    s.setSize(LARGURA * k, ALTURA * k);
    camada.addChild(s);
    return s;
  });
  // Quanto o ponto está do meio, num trecho que se repete sem fim.
  const volta = (d: number, trecho: number) => ((((d + trecho / 2) % trecho) + trecho) % trecho) - trecho / 2;
  return {
    camada,
    mover(ms, vista, ligadas, naCamada) {
      const forca = ligadas ? FORCA * Math.min(1, Math.max(0, (vista.zoom - SOME) / (INTEIRAS - SOME))) : 0;
      camada.visible = forca > 0;
      if (!camada.visible) return false;
      camada.alpha = forca;
      // O trecho cobre a maior vista em que elas aparecem: a nuvem só troca de lado fora da tela.
      const [px, py] = [vista.largura / SOME + LARGURA * 1.2, vista.altura / SOME + ALTURA * 1.2];
      let alguma = false;
      NUVENS.forEach(({ u, v, k }, i) => {
        const dx = volta(u * px + (ANDA_X * ms) / 1000 - vista.centro.x, px);
        const dy = volta(v * py + (ANDA_Y * ms) / 1000 - vista.centro.y, py);
        figuras[i]!.position.copyFrom(naCamada({ x: vista.centro.x + dx, y: vista.centro.y + dy }));
        alguma ||= Math.abs(dx) < vista.largura / vista.zoom / 2 + (LARGURA * k) / 2 && Math.abs(dy) < vista.altura / vista.zoom / 2 + (ALTURA * k) / 2;
      });
      return alguma;
    },
  };
}
