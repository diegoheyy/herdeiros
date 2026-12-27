import { describe, expect, it } from 'vitest';
import { Qualidade } from '../../src/mundo/qualidade';

/** `segundos` de movimento com quadros de `ms`; devolve as trocas. */
function mover(q: Qualidade, ms: number, segundos: number): number[] {
  const trocas: number[] = [];
  for (let i = 0; i * ms < segundos * 1000; i++) {
    const nova = q.registrar(ms);
    if (nova !== null) trocas.push(nova);
  }
  return trocas;
}

describe('qualidade automática', () => {
  it('quadro lento por 2 s desce um degrau, até o último', () => {
    const q = new Qualidade(2, null);
    expect(mover(q, 16.7, 8)).toEqual([]);
    expect(mover(q, 30, 2.1)).toEqual([1.5]);
    expect(mover(q, 30, 8)).toEqual([1.25, 1]);
  });

  it('com folga longa sobe, mas não volta ao que já se mostrou pesado', () => {
    const q = new Qualidade(2, 1);
    expect(mover(q, 16.7, 25)).toEqual([1.25, 1.5]);
    expect(mover(q, 30, 1.5)).toEqual([1.25]);
    expect(mover(q, 16.7, 60)).toEqual([]);
  });

  it('pausa longa não conta, e aparelho de um ponto por ponto não muda', () => {
    const q = new Qualidade(2, null);
    for (let i = 0; i < 20; i++) expect(q.registrar(900)).toBeNull();
    expect(mover(new Qualidade(1, null), 40, 10)).toEqual([]);
  });
});
