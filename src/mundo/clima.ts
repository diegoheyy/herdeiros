/**
 * CLIMA: a luz de fim de tarde e as sombras de nuvem.
 *
 * A luz é o tom quente da cena de arte aprovada, só no mapa: tinta nas camadas, que não custa nada. O brilho do
 * canto, que a cena também tinha, pintava a tela inteira de novo (1 ms por quadro) e ficou de fora.
 * As nuvens são manchas macias presas ao mundo, que passam devagar.
 */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Ponto } from '../contratos';

/** O tom que multiplica o mapa. */
export const TOM = 0xfff6e6;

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

/** Tamanho de uma nuvem no chão do mapa. */
const [LARGURA, ALTURA] = [1500, 900];
/** Pontos do mapa por segundo, para a direita e um pouco para baixo. */
const [ANDA_X, ANDA_Y] = [34, 9];
/** Abaixo deste zoom elas somem, aos poucos, para a troca não dar salto. */
const [SOME, INTEIRAS] = [0.22, 0.3];
const FORCA = 0.13;
/** O tempo que uma nuvem anda, no máximo, de um desenho para o outro: depois de parada, segue de onde estava. */
const PASSO_MAXIMO_MS = 500;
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
  /** Para os testes: uma no meio da tela, ou todas fora dela. O lugar de verdade é conta do horário. */
  fixar(onde: 'naTela' | 'fora'): void;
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
  // O relógio delas só anda quando há desenho.
  let relogio = 0;
  let ultimo = 0;
  let fixas: 'naTela' | 'fora' | null = null;
  return {
    camada,
    fixar(onde) {
      fixas = onde;
    },
    mover(ms, vista, ligadas, naCamada) {
      relogio += Math.min(PASSO_MAXIMO_MS, ms - ultimo);
      ultimo = ms;
      const forca = ligadas ? FORCA * Math.min(1, Math.max(0, (vista.zoom - SOME) / (INTEIRAS - SOME))) : 0;
      camada.visible = forca > 0 && fixas !== 'fora';
      if (!camada.visible) return false;
      camada.alpha = forca;
      // O trecho cobre a maior vista em que elas aparecem: a nuvem só troca de lado fora da tela.
      const [px, py] = [vista.largura / SOME + LARGURA * 1.2, vista.altura / SOME + ALTURA * 1.2];
      let alguma = false;
      NUVENS.forEach(({ u, v, k }, i) => {
        figuras[i]!.visible = !fixas || i === 0;
        if (!figuras[i]!.visible) return;
        const dx = fixas ? 0 : volta(u * px + (ANDA_X * relogio) / 1000 - vista.centro.x, px);
        const dy = fixas ? 0 : volta(v * py + (ANDA_Y * relogio) / 1000 - vista.centro.y, py);
        figuras[i]!.position.copyFrom(naCamada({ x: vista.centro.x + dx, y: vista.centro.y + dy }));
        alguma ||= Math.abs(dx) < vista.largura / vista.zoom / 2 + (LARGURA * k) / 2 && Math.abs(dy) < vista.altura / vista.zoom / 2 + (ALTURA * k) / 2;
      });
      return alguma;
    },
  };
}
