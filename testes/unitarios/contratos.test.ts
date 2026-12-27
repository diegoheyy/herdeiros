import { describe, expect, it, vi } from 'vitest';
import {
  FIGURAS_DA_ETAPA_1,
  acertarRelogio,
  conferirIndice,
  criarJogo,
  doMundo,
  indiceNoLote,
  loteDoQuadrado,
  paraMundo,
  quadradoDoIndice,
  quadradosAoAlcance,
  sortear,
  tempoDeJogo,
  type Estado,
  type IndiceDeFiguras,
} from '../../src/contratos';

describe('endereços', () => {
  it('segue os exemplos do contrato, com número negativo', () => {
    expect(loteDoQuadrado({ x: -1, y: 13 })).toEqual({ x: -1, y: 1 });
    expect(indiceNoLote({ x: -1, y: 13 })).toBe(23);
    expect(quadradoDoIndice({ x: -1, y: 1 }, 23)).toEqual({ x: -1, y: 13 });
    expect(loteDoQuadrado({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });

  it.each([0, -1, 1_000_000, -1_000_000, 1e14])('vai e volta nos 144 quadrados do lote %d', (n) => {
    const lote = { x: n, y: -n + 0 };
    for (let i = 0; i < 144; i++) {
      const quadrado = quadradoDoIndice(lote, i);
      expect(loteDoQuadrado(quadrado)).toEqual(lote);
      expect(indiceNoLote(quadrado)).toBe(i);
    }
  });

  it('acha o quadrado certo a partir do ponto do mundo, a um milhão de lotes', () => {
    const quadrado = { x: 12_000_005, y: -11_999_993 };
    const ponto = paraMundo({ x: quadrado.x + 0.5, y: quadrado.y + 0.5 });
    const volta = doMundo(ponto);
    expect({ x: Math.floor(volta.x), y: Math.floor(volta.y) }).toEqual(quadrado);
  });

  it('dá o bloco que a mão alcança', () => {
    expect(quadradosAoAlcance({ x: 5, y: 5 }, 1)).toEqual([{ x: 5, y: 5 }]);
    expect(quadradosAoAlcance({ x: 5, y: 5 }, 3)).toHaveLength(9);
    expect(quadradosAoAlcance({ x: 5, y: 5 }, 3)[0]).toEqual({ x: 4, y: 4 });
  });
});

describe('sorteio', () => {
  it('repete o resultado e se espalha por igual', () => {
    expect(sortear(1, 2, 3)).toBe(sortear(1, 2, 3));
    const faixas = new Array<number>(10).fill(0);
    for (let i = 0; i < 20_000; i++) faixas[Math.floor(sortear(7, i % 200, Math.floor(i / 200)) * 10)]!++;
    for (const n of faixas) expect(Math.abs(n - 2000)).toBeLessThan(250);
  });

  it('não repete o mundo depois de 32 bits', () => {
    expect(sortear(1, 5)).not.toBe(sortear(1, 5 + 2 ** 32));
    expect(sortear(1, 5)).not.toBe(sortear(1, -5));
  });
});

describe('relógio', () => {
  it('nunca volta, mesmo com a hora do aparelho atrasada, e não fica preso', () => {
    let relogio = { ultimaHora: 10_000, ajuste: 0 };
    const antes = tempoDeJogo(relogio, 10_000);
    expect(tempoDeJogo(relogio, 4_000)).toBe(antes);
    relogio = acertarRelogio(relogio, 4_000);
    expect(tempoDeJogo(relogio, 4_000)).toBe(antes);
    expect(tempoDeJogo(relogio, 5_000)).toBe(antes + 1000);
  });
});

describe('jogo', () => {
  const regras = {
    aplicar: (estado: Estado) => ({ estado: { ...estado, moedas: estado.moedas + 1 }, eventos: [] }),
  };
  const inicio = { moedas: 0 } as Estado;

  it('avisa quem ouve, e um ouvinte com defeito não atrapalha os outros', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const jogo = criarJogo(regras, inicio);
    const vistos: number[] = [];
    jogo.aoMudar(() => {
      throw new Error('efeito quebrado');
    });
    const parar = jogo.aoMudar(({ antes, estado }) => vistos.push(antes.moedas, estado.moedas));
    jogo.executar({ tipo: 'passarTempo', em: 1 });
    parar();
    jogo.executar({ tipo: 'passarTempo', em: 2 });
    expect(vistos).toEqual([0, 1]);
    expect(jogo.estado.moedas).toBe(2);
    expect(erro).toHaveBeenCalledTimes(2);
    erro.mockRestore();
  });

  it('recusa ação sem hora', () => {
    const jogo = criarJogo(regras, inicio);
    expect(() => jogo.executar({ tipo: 'passarTempo', em: NaN })).toThrow('sem hora');
  });
});

describe('figuras', () => {
  const exemplo: IndiceDeFiguras = {
    formato: 1,
    folhas: [{ arquivo: 'folha-1.webp', largura: 2048, altura: 2048, pixelsPorQuadrado: 128 }],
    figuras: {
      'planta/alface/3': {
        folha: 0,
        modo: 'animada',
        msPorQuadro: 250,
        ancora: { x: 64, y: 80 },
        quadros: [
          { x: 0, y: 0, largura: 128, altura: 112 },
          { x: 128, y: 0, largura: 128, altura: 112 },
        ],
      },
    },
  };

  it('aceita o exemplo e aponta o que falta e o que sai da folha', () => {
    expect(conferirIndice(exemplo)).toEqual([]);
    expect(conferirIndice(exemplo, ['mao/pano'])).toEqual(['falta a figura mao/pano']);
    const torto: IndiceDeFiguras = {
      ...exemplo,
      figuras: { 'mao/pano': { folha: 0, modo: 'parada', ancora: { x: 0, y: 0 }, quadros: [{ x: 2000, y: 0, largura: 64, altura: 64 }] } },
    };
    expect(conferirIndice(torto)).toEqual(['mao/pano: o quadro 0 sai da folha']);
  });

  it('a lista da etapa 1 bate com o plano, sem repetição', () => {
    // 4 terras, 3 culturas em 4 fases, 15 tralhas, 6 mãos e 8 do cenário.
    expect(FIGURAS_DA_ETAPA_1).toHaveLength(4 + 12 + 15 + 6 + 8);
    expect(new Set(FIGURAS_DA_ETAPA_1).size).toBe(FIGURAS_DA_ETAPA_1.length);
  });
});
