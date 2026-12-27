import { describe, expect, it } from 'vitest';
import { LOTE_DA_SEDE, eEstrada, loteDoQuadrado, mesmoLugar, quartoDoQuadrado, type EnderecoQuadrado } from '../../src/contratos';
import { cercaNaBorda, mouraoQueFalta, type Terreno } from '../../src/mundo/cercas';

/** A sede, os pedaços do lote (0, 0) e os lotes comprados. */
function terreno(quartos: number, lotes: readonly string[]): Terreno {
  const meu = (q: EnderecoQuadrado): boolean => {
    const lote = loteDoQuadrado(q);
    if (mesmoLugar(lote, LOTE_DA_SEDE)) return true;
    if (lote.x === 0 && lote.y === 0) return (quartos & (1 << quartoDoQuadrado(q)!)) !== 0;
    return lotes.includes(`${lote.x},${lote.y}`);
  };
  return { meu, aVenda: (l) => quartos === 15 && !lotes.includes(`${l.x},${l.y}`) };
}

const VIZINHOS = ['1,-1', '1,0', '0,1', '-1,0', '-1,-1', '0,-2'];
const COMBINACOES: [number, string[]][] = [
  ...Array.from({ length: 8 }, (_, i): [number, string[]] => [1 | (i << 1), []]),
  ...Array.from({ length: 64 }, (_, i): [number, string[]] => [15, VIZINHOS.filter((_, k) => i & (1 << k))]),
];

describe('cercas', () => {
  it('toda divisa do que é do jogador é cercada, sem buraco nem sobra', () => {
    for (const [quartos, lotes] of COMBINACOES) {
      const t = terreno(quartos, lotes);
      for (let x = -13; x <= 25; x++) {
        for (let y = -25; y <= 25; y++) {
          for (const [lado, outro] of [['X', { x, y: y - 1 }], ['Y', { x: x - 1, y }]] as const) {
            const cerca = cercaNaBorda(t, lado, x, y);
            const divisa = t.meu({ x, y }) !== t.meu(outro);
            const naEstrada = lado === 'Y' && (eEstrada({ x, y }) || eEstrada(outro));
            const nova = cerca === 'nova';
            if (nova !== (divisa && !naEstrada)) expect({ quartos, lotes, lado, x, y, cerca }).toBeNull();
            if (cerca === 'velha' && (t.meu({ x, y }) || t.meu(outro))) expect({ quartos, lotes, lado, x, y }).toBeNull();
          }
          // Todo fim de fileira ganha mourão.
          const chega = cercaNaBorda(t, 'X', x - 1, y) ?? cercaNaBorda(t, 'Y', x, y - 1);
          const sai = cercaNaBorda(t, 'X', x, y) ?? cercaNaBorda(t, 'Y', x, y);
          expect(Boolean(sai || mouraoQueFalta(t, x, y))).toBe(Boolean(sai || chega));
        }
      }
    }
  });
});
