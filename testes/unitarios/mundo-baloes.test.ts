import { describe, expect, it } from 'vitest';
import { empilhar, type Caixa } from '../../src/mundo/industria';

const balao = (x: number, y: number): Caixa => ({ x, y, largo: 260, alto: 60 });
const cobrem = (a: Caixa, b: Caixa) => Math.abs(a.x - b.x) < (a.largo + b.largo) / 2 && Math.abs(a.y - b.y) < (a.alto + b.alto) / 2;

describe('os balões das fábricas vizinhas', () => {
  it('longe um do outro, ficam onde estão', () => {
    expect(empilhar([balao(0, 0), balao(600, 0)])).toEqual([0, 0]);
  });

  it('juntos, o de trás sobe e nenhum cobre o outro', () => {
    // Três fábricas em fila, como no vídeo: cada uma um pouco mais à frente.
    const fila = [balao(0, 0), balao(96, 48), balao(192, 96)];
    const postos = empilhar(fila).map((y, i) => ({ ...fila[i]!, y }));
    expect(postos[2]!.y).toBe(96);
    for (const [i, a] of postos.entries()) for (const b of postos.slice(i + 1)) expect(cobrem(a, b)).toBe(false);
    for (const [i, p] of postos.entries()) expect(p.y).toBeLessThanOrEqual(fila[i]!.y);
  });
});
