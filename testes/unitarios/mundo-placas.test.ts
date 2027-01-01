import { describe, expect, it } from 'vitest';
import { afastar, juntar } from '../../src/mundo/campo';
import type { Caixa } from '../../src/mundo/industria';

const placa = (x: number, y: number): Caixa => ({ x, y, largo: 100, alto: 60 });
const cobrem = (a: Caixa, b: Caixa) => Math.abs(a.x - b.x) < (a.largo + b.largo) / 2 - 1 && Math.abs(a.y - b.y) < (a.alto + b.alto) / 2 - 1;

describe('as placas das áreas vistas de longe', () => {
  it('que não se cobrem ficam no lugar', () => {
    const caixas = [placa(0, 0), placa(300, 0)];
    expect(afastar(caixas)).toEqual(caixas);
    expect(juntar(caixas, 6)).toEqual([[0], [1]]);
  });

  it('que se cobrem se afastam até todas aparecerem', () => {
    const postas = afastar([placa(0, 0), placa(40, 10), placa(20, -30)]);
    for (const [i, a] of postas.entries()) for (const b of postas.slice(i + 1)) expect(cobrem(a, b)).toBe(false);
  });

  it('não andam para longe, e as que sobram coladas viram um grupo', () => {
    const muitas = Array.from({ length: 12 }, () => placa(0, 0));
    for (const p of afastar(muitas)) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(80);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(96);
    }
    expect(juntar(afastar(muitas), 6).some((g) => g.length > 1)).toBe(true);
    expect(juntar([placa(0, 0), placa(90, 0), placa(180, 0)], 6)).toEqual([[0, 1, 2]]);
  });
});
