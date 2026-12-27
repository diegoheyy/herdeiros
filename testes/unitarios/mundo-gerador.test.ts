import { describe, expect, it } from 'vitest';
import { LADO_DO_LOTE, LOTE_DA_SEDE, sortear, type Lote } from '../../src/contratos';
import { alturaDoMato, gerarLote } from '../../src/mundo/gerador';

const LOTES = Array.from({ length: 200 }, (_, i) => {
  const x = Math.floor(sortear(7, 1, i) * 2000) - 1000;
  return gerarLote(99, { x, y: 5 + i });
});
const temTralha = (lote: Lote, x: number, y: number) =>
  x >= 0 && y >= 0 && x < LADO_DO_LOTE && y < LADO_DO_LOTE && lote.quadrados[y * LADO_DO_LOTE + x]!.tralha !== null;
const posicoes = Array.from({ length: 144 }, (_, i) => [i % 12, Math.floor(i / 12)] as const);

describe('nascimento do lote', () => {
  it('mesma semente e endereço, mesmo lote; outra semente, outro lote', () => {
    expect(gerarLote(1, { x: 3, y: -4 })).toEqual(gerarLote(1, { x: 3, y: -4 }));
    expect(gerarLote(2, { x: 3, y: -4 })).not.toEqual(gerarLote(1, { x: 3, y: -4 }));
    expect(gerarLote(1, { x: 1e12, y: -1e12 })).not.toEqual(gerarLote(1, { x: 1e12 + 1, y: -1e12 }));
  });

  it('a sede nasce limpa, em qualquer semente', () => {
    for (const semente of [0, 1, 2 ** 32 - 1]) {
      expect(gerarLote(semente, LOTE_DA_SEDE).quadrados.every((q) => q.chao === 'limpo' && !q.tralha && !q.planta)).toBe(true);
    }
  });

  it('o resto é todo mato, com trabalho parecido em cada lote', () => {
    for (const lote of LOTES) {
      expect(lote.quadrados).toHaveLength(144);
      expect(lote.dono).toBe(false);
      expect(lote.quadrados.every((q) => q.chao === 'mato' && !q.planta)).toBe(true);
      const quantas = lote.quadrados.filter((q) => q.tralha).length;
      expect(quantas).toBeGreaterThanOrEqual(24);
      expect(quantas).toBeLessThanOrEqual(32);
    }
  });

  it('a tralha anda em grupo: quem tem vizinho com tralha é regra, não acaso', () => {
    let vizinhos = 0;
    let comTralha = 0;
    let total = 0;
    for (const lote of LOTES) {
      for (const [x, y] of posicoes) {
        if (!temTralha(lote, x, y)) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (x + dx < 0 || y + dy < 0 || x + dx > 11 || y + dy > 11) continue;
          total++;
          if (temTralha(lote, x + dx, y + dy)) vizinhos++;
        }
        comTralha++;
      }
    }
    const espalhada = comTralha / (LOTES.length * 144); // se fosse por igual, a chance do vizinho seria esta
    expect(vizinhos / total).toBeGreaterThan(espalhada * 2);
  });

  it('todo lote tem um descanso de 4 x 4 sem nenhuma tralha', () => {
    for (const lote of LOTES) {
      const achou = posicoes.some(
        ([x, y]) => x <= 8 && y <= 8 && posicoes.every(([i, j]) => i > 3 || j > 3 || !temTralha(lote, x + i, y + j)),
      );
      expect(achou, `lote ${lote.x},${lote.y}`).toBe(true);
    }
  });

  it('os 15 tipos aparecem', () => {
    expect(new Set(LOTES.flatMap((l) => l.quadrados.map((q) => q.tralha?.tipo))).size).toBe(16);
  });
});

describe('altura do mato', () => {
  it('tem moita e tem descanso, e muda devagar de um quadrado para o outro', () => {
    const alturas = Array.from({ length: 3600 }, (_, i) => alturaDoMato(5, { x: i % 60, y: Math.floor(i / 60) }));
    const parte = (f: (a: number) => boolean) => alturas.filter(f).length / alturas.length;
    expect(Math.min(...alturas)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...alturas)).toBeLessThanOrEqual(1);
    expect(parte((a) => a < 0.25)).toBeGreaterThan(0.2);
    expect(parte((a) => a > 0.7)).toBeGreaterThan(0.2);
    const saltos = alturas.slice(1).map((a, i) => Math.abs(a - alturas[i]!));
    expect(saltos.reduce((s, v) => s + v, 0) / saltos.length).toBeLessThan(0.15);
  });
});
