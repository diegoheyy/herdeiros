import { describe, expect, it } from 'vitest';
import { ALTURA_DO_QUADRADO, LADO_DO_LOTE, LARGURA_DO_QUADRADO, doMundo, loteDoQuadrado, paraMundo } from '../../src/contratos';
import { lotesVisiveis } from '../../src/provisorio/visiveis';

const centroDoLote = (x: number, y: number) => paraMundo({ x: (x + 0.5) * LADO_DO_LOTE, y: (y + 0.5) * LADO_DO_LOTE });

describe('lotes visíveis', () => {
  it.each([
    ['celular em pé, afastado', 0, 1560, 3376],
    ['computador, a um milhão, afastado', 1_000_000, 7680, 4320],
  ])('%s: cobre a tela toda sem desenhar demais', (_nome, n, largura, altura) => {
    const centro = centroDoLote(n, -n);
    const lotes = lotesVisiveis(centro, largura, altura);
    const chaves = new Set(lotes.map((l) => `${l.x},${l.y}`));
    for (let px = 0; px <= largura; px += 60) {
      for (let py = 0; py <= altura; py += 60) {
        const q = doMundo({ x: centro.x - largura / 2 + px, y: centro.y - altura / 2 + py });
        const lote = loteDoQuadrado({ x: Math.floor(q.x), y: Math.floor(q.y) });
        expect(chaves).toContain(`${lote.x},${lote.y}`);
      }
    }
    // O losango do lote ocupa metade do retângulo em volta dele. A folga é a borda.
    const minimo = (largura * altura) / ((LADO_DO_LOTE ** 2 * LARGURA_DO_QUADRADO * ALTURA_DO_QUADRADO) / 2);
    expect(lotes.length).toBeLessThan(minimo * 2.5 + 8);
  });
});
