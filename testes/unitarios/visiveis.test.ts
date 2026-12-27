import { describe, expect, it } from 'vitest';
import { LADO_DO_LOTE, doMundo, loteDoQuadrado, paraMundo } from '../../src/contratos';
import { lotesVisiveis } from '../../src/provisorio/visiveis';

const centroDoLote = (x: number, y: number) => paraMundo({ x: (x + 0.5) * LADO_DO_LOTE, y: (y + 0.5) * LADO_DO_LOTE });

describe('lotes visíveis', () => {
  it.each([
    ['celular em pé', 0, 390, 844],
    ['computador, a um milhão', 1_000_000, 1920, 1080],
  ])('%s: cobre a tela toda sem desenhar demais', (_nome, n, largura, altura) => {
    const centro = centroDoLote(n, -n);
    const lotes = lotesVisiveis(centro, largura, altura);
    const chaves = new Set(lotes.map((l) => `${l.x},${l.y}`));
    for (let px = 0; px <= largura; px += 30) {
      for (let py = 0; py <= altura; py += 30) {
        const q = doMundo({ x: centro.x - largura / 2 + px, y: centro.y - altura / 2 + py });
        const lote = loteDoQuadrado({ x: Math.floor(q.x), y: Math.floor(q.y) });
        expect(chaves).toContain(`${lote.x},${lote.y}`);
      }
    }
    // Área de um lote: metade de 768 x 384. A folga é a borda.
    const minimo = (largura * altura) / (768 * 192);
    expect(lotes.length).toBeLessThan(minimo * 2.5 + 8);
  });
});
