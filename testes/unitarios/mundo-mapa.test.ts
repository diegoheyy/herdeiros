import { describe, expect, it } from 'vitest';
import { doMundo, loteDoQuadrado, paraMundo } from '../../src/contratos';
import { CameraDoMapa, ZOOM_MAXIMO, ZOOM_MINIMO, linhaVisivel, loteAparece, lotesVisiveis } from '../../src/mundo/camera';
import { DO_GALINHEIRO, PRACA } from '../../src/mundo/arrumacao';
import { GALINHAS, ondeAnda } from '../../src/mundo/galinhas';

const { ninho, cocho, terreiro } = DO_GALINHEIRO;
const { x: gx, y: gy } = PRACA.galinheiro;
import { precoCurto } from '../../src/mundo/miudezas';

function camera(largura = 390, altura = 844): CameraDoMapa {
  const c = new CameraDoMapa();
  Object.assign(c, { largura, altura, zoom: CameraDoMapa.zoomAoAbrir(largura, altura) });
  return c;
}

describe('câmera', () => {
  it.each([
    [360, 640],
    [390, 844],
    [844, 390],
    [1920, 1080],
  ])('em %i x %i, o quadrado abre com pelo menos 64 px de largura', (largura, altura) => {
    const { zoom } = camera(largura, altura);
    expect(zoom * 128).toBeGreaterThanOrEqual(64);
    expect(zoom).toBeLessThanOrEqual(1);
  });

  it('o chão fica preso no dedo, a um milhão de lotes, mesmo batendo no limite do zoom', () => {
    const c = camera();
    c.centro = paraMundo({ x: 12_000_006, y: -11_999_994 });
    for (const [de, para, fator] of [
      [{ x: 10, y: 20 }, { x: 300, y: 700 }, 1],
      [{ x: 200, y: 200 }, { x: 210, y: 190 }, 1.3],
      [{ x: 50, y: 60 }, { x: 50, y: 60 }, 100],
      [{ x: 50, y: 60 }, { x: 80, y: 60 }, 0.0001],
    ] as const) {
      const preso = c.noMundo(de);
      c.mover(de, para, fator);
      const agora = c.naTela(preso);
      expect(agora.x).toBeCloseTo(para.x, 4);
      expect(agora.y).toBeCloseTo(para.y, 4);
      expect(c.zoom).toBeGreaterThanOrEqual(ZOOM_MINIMO);
      expect(c.zoom).toBeLessThanOrEqual(ZOOM_MAXIMO);
    }
  });

  it.each([
    [360, 640],
    [390, 844],
    [844, 390],
    [1920, 1080],
  ])('em %i x %i a fazenda inteira cabe em "Ver de longe", e ainda dá para afastar bem mais', (largura, altura) => {
    const c = camera(largura, altura);
    const lotes = [{ x: -3, y: -2 }, { x: 2, y: -2 }, { x: -3, y: 2 }, { x: 2, y: 2 }];
    c.enquadrar(lotes);
    c.centro = c.fazenda.centro;
    c.zoom = c.fazenda.zoom;
    for (const l of lotes) {
      for (const [x, y] of [[0, 0], [12, 0], [0, 12], [12, 12]] as const) {
        const p = c.naTela(paraMundo({ x: l.x * 12 + x, y: l.y * 12 + y }));
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(largura);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(altura);
      }
    }
    c.mover({ x: 0, y: 0 }, { x: 0, y: 0 }, 0.0001);
    expect(c.zoom).toBeLessThanOrEqual(c.fazenda.zoom / 3.9);
    // Uma fazenda de um lote só também se vê de bem longe.
    c.enquadrar([{ x: 0, y: 0 }]);
    expect(c.minimo).toBe(ZOOM_MINIMO);
  });

  it('a linha da estrada traz os mesmos lotes que a conta inteira', () => {
    for (const cx of [0, 5000, -80_000]) {
      const naTela = [{ x: cx, y: 300 }, 9000, 6000, 230] as const;
      expect(linhaVisivel(-1, ...naTela).map((l) => l.x)).toEqual(lotesVisiveis(...naTela).filter((l) => l.y === -1).map((l) => l.x).sort((a, b) => a - b));
      expect(lotesVisiveis(...naTela).every((l) => loteAparece(l, ...naTela))).toBe(true);
    }
  });

  it.each([0, 1_000_000])('desenha todo lote que aparece, a %i lotes da origem', (longe) => {
    const centro = paraMundo({ x: (longe + 0.5) * 12, y: (-longe + 0.5) * 12 });
    const [largura, altura, folga] = [2200, 4800, 230];
    const lotes = lotesVisiveis(centro, largura, altura, folga);
    const chaves = new Set(lotes.map((l) => `${l.x},${l.y}`));
    for (let px = 0; px <= largura; px += 50) {
      for (let py = 0; py <= altura + folga; py += 50) {
        const q = doMundo({ x: centro.x - largura / 2 + px, y: centro.y - altura / 2 + py });
        const lote = loteDoQuadrado({ x: Math.floor(q.x), y: Math.floor(q.y) });
        expect(chaves).toContain(`${lote.x},${lote.y}`);
      }
    }
    expect(lotes.length).toBeLessThan(45);
    // Do fundo para a frente.
    expect(lotes.map((l) => l.x + l.y)).toEqual(lotes.map((l) => l.x + l.y).sort((a, b) => a - b));
  });
});

describe('preço na placa', () => {
  it.each([
    [0, '0'],
    [950, '950'],
    [1810, '1.810'],
    [99_999, '99.999'],
    [123_456, '123 mil'],
    [999_999, '999 mil'],
    [1_290_000, '1,2 mi'],
    [45_600_000_000, '45,6 bi'],
    [7e12, '7 tri'],
    [1e20, '999+ tri'],
  ])('%i vira %s', (moedas, texto) => expect(precoCurto(moedas)).toBe(texto));
});

describe('galinhas', () => {
  it('nunca uma em cima da outra, nem no ninho, no cocho ou no galinheiro', () => {
    const situacoes = ['chocando', 'comFome', 'comendo'] as const;
    for (let ms = 0; ms < 60_000; ms += 130) {
      const onde = Array.from({ length: GALINHAS }, (_, g) => ondeAnda(g, ms, situacoes[(g + Math.floor(ms / 9000)) % 3]).lugar);
      for (const [i, a] of onde.entries()) {
        expect(Math.hypot(a.x - gx - ninho.x, a.y - gy - ninho.y)).toBeGreaterThan(0.7); // ninho
        expect(Math.abs(a.x - gx - cocho.x) < 0.8 && Math.abs(a.y - gy - cocho.y) < 0.4).toBe(false); // cocho
        expect(a.y).toBeGreaterThan(gy + 1.5); // galinheiro
        for (const b of onde.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.2);
      }
    }
  });

  it('ficam no quintal e não dão salto', () => {
    for (let g = 0; g < GALINHAS; g++) {
      let antes = ondeAnda(g, 0).lugar;
      for (let ms = 100; ms < 120_000; ms += 100) {
        const { lugar } = ondeAnda(g, ms);
        expect(Math.hypot(lugar.x - antes.x, lugar.y - antes.y)).toBeLessThan(0.3);
        expect(lugar.x).toBeGreaterThanOrEqual(gx + terreiro.x);
        expect(lugar.x).toBeLessThanOrEqual(gx + terreiro.x + terreiro.largura);
        antes = lugar;
      }
    }
  });
});
