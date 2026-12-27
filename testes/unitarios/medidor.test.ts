import { describe, expect, it } from 'vitest';
import { ContaDeQuadros } from '../../src/medidor';

describe('medidor de quadros', () => {
  it('dá média, pior momento e desenhos por quadro', () => {
    const conta = new ContaDeQuadros();
    for (const [hora, desenhos] of [[0, 0], [16, 10], [32, 0], [132, 40]] as const) conta.registrar(hora, desenhos);
    const m = conta.medir();
    expect(m.quadros).toBe(3);
    expect(m.fpsMedio).toBeCloseTo(3000 / 132);
    expect(m.piorMs).toBe(100);
    expect(m.piorFps).toBe(10);
    expect(m.desenhosPorQuadro).toBe(25); // o quadro parado não entra
  });

  it('esquece o que passou da janela', () => {
    const conta = new ContaDeQuadros(1000);
    conta.registrar(0, 1);
    conta.registrar(500, 1); // travada de 500 ms
    for (let hora = 520; hora <= 1600; hora += 20) conta.registrar(hora, 1);
    expect(conta.medir().piorMs).toBe(20);
  });

  it('não conta o tempo com a aba escondida', () => {
    const conta = new ContaDeQuadros();
    conta.registrar(0, 1);
    conta.registrar(16, 1);
    conta.pausar();
    conta.registrar(60_000, 1);
    conta.registrar(60_016, 1);
    expect(conta.medir().piorMs).toBe(16);
  });
});
