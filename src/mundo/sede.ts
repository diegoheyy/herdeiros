import { Graphics, type Container, type Sprite } from 'pixi.js';
import { direcaoDoPasso, paraMundo, sortear, type NomeDaSequencia, type Ponto } from '../contratos';
import type { Figuras } from './figuras';
import { sombraEm, sprite, vestir } from './lote-no-mapa';

/**
 * A SEDE: casinha virada para a horta, caminhonete na estrada, porteira na divisa. Os lugares são em
 * quadrados, contados do canto do lote da sede.
 */
const CASA: Ponto = { x: 2.2, y: 8 };
const CAMINHONETE: Ponto = { x: 7.6, y: 10 };
const PORTEIRA: Ponto = { x: 12, y: 10 };
/** Quintal das galinhas: atrás da caminhonete, longe da parede. */
const QUINTAL = { x: 5.4, y: 4.4, largura: 5, altura: 3.4 };
const GALINHAS = 3;

export interface SedeNoMapa {
  /** Fumaça e galinhas no instante `ms`. Conta pura: não depende de quando foi chamado antes. */
  mexer(ms: number): void;
}

export function montarSede(
  figuras: Figuras,
  chao: Container,
  sombras: Container,
  por: (fundo: number, coisa: Container) => void,
): SedeNoMapa {
  chao.addChild(desenharEstrada());

  const casa = paraMundo(CASA);
  const pecaDaCasa = figuras.peca('cenario/casinha');
  por(CASA.x + CASA.y, sprite(pecaDaCasa, casa));
  if (pecaDaCasa.sombra) sombras.addChild(sombraEm(pecaDaCasa.sombra, casa));
  const fumaca = sprite(figuras.peca('cenario/fumaca'), casa);
  por(CASA.x + CASA.y + 0.01, fumaca);

  const caminhonete = figuras.peca('movel/caminhonete', { direcao: 'SE' });
  por(CAMINHONETE.x + CAMINHONETE.y, sprite(caminhonete, paraMundo(CAMINHONETE)));
  if (caminhonete.sombra) sombras.addChild(sombraEm(caminhonete.sombra, paraMundo(CAMINHONETE)));

  const porteira = figuras.peca('cenario/porteira');
  por(PORTEIRA.x + PORTEIRA.y, sprite(porteira, paraMundo(PORTEIRA)));
  if (porteira.sombra) sombras.addChild(sombraEm(porteira.sombra, paraMundo(PORTEIRA)));

  const galinhas = Array.from({ length: GALINHAS }, (_, i) => {
    const peca = figuras.peca('movel/galinha');
    const corpo = sprite(peca, { x: 0, y: 0 });
    const sombra: Sprite | null = peca.sombra ? sombraEm(peca.sombra, { x: 0, y: 0 }) : null;
    por(CASA.x + CASA.y + 1 + i / 100, corpo);
    if (sombra) sombras.addChild(sombra);
    return { corpo, sombra };
  });

  const mexer = (ms: number): void => {
    vestir(fumaca, figuras.peca('cenario/fumaca', { ms }));
    galinhas.forEach(({ corpo, sombra }, i) => {
      const { lugar, sequencia, anda } = ondeAnda(i, ms);
      const peca = figuras.peca('movel/galinha', { ms, sequencia, direcao: direcaoDoPasso(anda.x, anda.y) });
      const p = paraMundo(lugar);
      vestir(corpo, peca);
      corpo.position.set(p.x, p.y);
      if (sombra && peca.sombra) {
        vestir(sombra, peca.sombra);
        sombra.position.set(p.x, p.y);
      }
    });
  };
  mexer(0);
  return { mexer };
}

/** Cada galinha tem uma vida em turnos de 6 s: anda até um lugar, cisca um pouco e escolhe outro. */
const TURNO_MS = 6000;
const ANDANDO = 0.45;

export function ondeAnda(galinha: number, ms: number): { lugar: Ponto; sequencia: NomeDaSequencia; anda: Ponto } {
  const tempo = ms / TURNO_MS + galinha * 0.37;
  const turno = Math.floor(tempo);
  const parte = tempo - turno;
  const parada = (n: number): Ponto => ({
    x: QUINTAL.x + sortear(77, galinha, n, 0) * QUINTAL.largura,
    y: QUINTAL.y + ((galinha + sortear(77, galinha, n, 1)) / GALINHAS) * QUINTAL.altura, // cada uma na sua faixa: não se atropelam
  });
  const [de, ate] = [parada(turno), parada(turno + 1)];
  const k = Math.min(1, parte / ANDANDO);
  return {
    lugar: { x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k },
    sequencia: parte < ANDANDO ? 'andando' : sortear(77, galinha, turno, 2) < 0.7 ? 'ciscando' : 'parada',
    anda: { x: ate.x - de.x, y: ate.y - de.y },
  };
}

/** Estrada de terra clara, com as duas marcas de roda, e o caminho até a porta. */
function desenharEstrada(): Graphics {
  const g = new Graphics();
  const beira = (x: number, y: number, i: number): Ponto => paraMundo({ x, y: y + 0.09 * Math.sin(i * 1.7) });
  const faixa = (x0: number, x1: number, y0: number, y1: number): Ponto[] => {
    const [ida, volta]: [Ponto[], Ponto[]] = [[], []];
    for (let i = 0; i <= 14; i++) {
      const x = x0 + ((x1 - x0) * i) / 14;
      ida.push(beira(x, y0, i));
      volta.unshift(beira(x, y1, i + 4));
    }
    return [...ida, ...volta];
  };
  g.poly(faixa(4.6, 12, 9.05, 10.95)).fill(0xf2e4c8);
  // Da porta à estrada, em curva.
  const inicio = paraMundo({ x: 1.55, y: 9.15 });
  const curva = (cx: number, cy: number, x: number, y: number) => {
    const [c, p] = [paraMundo({ x: cx, y: cy }), paraMundo({ x, y })];
    g.quadraticCurveTo(c.x, c.y, p.x, p.y);
  };
  g.moveTo(inicio.x, inicio.y);
  curva(1.7, 10.5, 3.2, 10.75);
  curva(4.2, 11.05, 5.2, 10.95);
  const quina = paraMundo({ x: 5.2, y: 9.05 });
  g.lineTo(quina.x, quina.y);
  curva(4.2, 9.1, 3.6, 9.55);
  curva(2.7, 10.05, 2.55, 9.15);
  g.closePath().fill(0xf2e4c8);
  for (const y of [9.5, 10.5]) g.poly(faixa(4.9, 12, y - 0.09, y + 0.09)).fill(0xe6d2ad);
  return g;
}
