import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  FIGURAS_DA_ETAPA_1,
  acertarRelogio,
  conferirIndice,
  criarJogo,
  direcaoDoPasso,
  doMundo,
  escolherQuadro,
  indiceNoLote,
  loteDoQuadrado,
  paraMundo,
  quadradoDoIndice,
  quadradosAoAlcance,
  sortear,
  tempoDeJogo,
  type Estado,
  type Figura,
  type IndiceDeFiguras,
  type Quadro,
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
  // O índice de exemplo é lido da própria documentação: se ela envelhecer, o teste acusa.
  const documentacao = readFileSync('src/contratos/figuras.ts', 'utf8');
  const exemplo = JSON.parse(
    /```json\n([\s\S]*?)```/.exec(documentacao)![1]!.replace(/^ \* ?/gm, ''),
  ) as IndiceDeFiguras;
  const quadro = (x: number): Quadro => ({ x, y: 0, largura: 10, altura: 10, apoio: { x: 5, y: 9 } });

  it('aceita o exemplo e aponta o que falta', () => {
    expect(conferirIndice(exemplo, ['planta/alface/3', 'movel/galinha'])).toEqual([]);
    expect(conferirIndice(exemplo, ['mao/foice'])).toEqual(['falta a figura mao/foice']);
  });

  it('aponta quadro e sombra fora da folha, e direção que falta', () => {
    const torto: IndiceDeFiguras = {
      ...exemplo,
      figuras: {
        'mao/foice': { modo: 'parada', folha: 0, quadros: [{ ...quadro(2040), sombra: quadro(-1) }] },
        'mao/cesto': { modo: 'parada', folha: 7, quadros: [quadro(0)] },
        'movel/caminhonete': {
          modo: 'movel',
          folha: 0,
          sequencias: { parada: { msPorQuadro: 100, direcoes: { SE: [quadro(0)], SO: [quadro(0)], NO: [] } } },
        },
      },
    };
    expect(conferirIndice(torto)).toEqual([
      'mao/foice: o quadro 0 sai da folha',
      'mao/foice: a sombra do quadro 0 sai da folha',
      'mao/cesto: a folha 7 não existe',
      'movel/caminhonete parada: falta a direção NE',
      'movel/caminhonete parada NO: sem nenhum quadro',
    ]);
  });

  it('a direção segue o passo no chão isométrico', () => {
    expect(direcaoDoPasso(1, 0)).toBe('SE');
    expect(direcaoDoPasso(0, 1)).toBe('SO');
    expect(direcaoDoPasso(-1, 0)).toBe('NO');
    expect(direcaoDoPasso(0, -1)).toBe('NE');
    expect([direcaoDoPasso(1, -1), direcaoDoPasso(1, 1), direcaoDoPasso(-1, 1), direcaoDoPasso(-1, -1)]).toEqual(['L', 'S', 'O', 'N']);
    // E é a direção em que o ponto anda na tela.
    const { x, y } = paraMundo({ x: 1, y: 0 });
    expect(x > 0 && y > 0).toBe(true);
  });

  it('escolhe o quadro pela sequência, direção e hora', () => {
    const [a, b, c, d] = [quadro(0), quadro(10), quadro(20), quadro(30)];
    const galinha: Figura = {
      modo: 'movel',
      folha: 0,
      sequencias: {
        parada: { msPorQuadro: 100, direcoes: { SE: [a], SO: [d] } },
        andando: { msPorQuadro: 100, direcoes: { SE: [a, b, c] } },
        ciscando: { msPorQuadro: 100, umaVez: true, direcoes: { SE: [b, c] } },
      },
    };
    expect(escolherQuadro(galinha, { ms: 0 })).toBe(a);
    expect(escolherQuadro(galinha, { ms: 250, sequencia: 'andando', direcao: 'SE' })).toBe(c);
    expect(escolherQuadro(galinha, { ms: 310, sequencia: 'andando', direcao: 'SE' })).toBe(a);
    expect(escolherQuadro(galinha, { ms: 9999, sequencia: 'ciscando' })).toBe(c);
    expect(escolherQuadro(galinha, { ms: 0, direcao: 'O' })).toBe(d); // a mais próxima de O é SO

    expect(escolherQuadro({ modo: 'animada', folha: 0, msPorQuadro: 50, quadros: [a, b] }, { ms: 60 })).toBe(b);
    expect(escolherQuadro({ modo: 'variada', folha: 0, quadros: [a, b, c] }, { ms: 0, variacao: 0.99 })).toBe(c);
    expect(escolherQuadro({ modo: 'parada', folha: 0, quadros: [a] }, { ms: 5000 })).toBe(a);
  });

  it('a lista da etapa 1 bate com o plano, sem repetição', () => {
    // 7 chãos, 3 culturas em 4 fases, 15 tralhas, 6 mãos, 6 do cenário e 2 que andam.
    expect(FIGURAS_DA_ETAPA_1).toHaveLength(7 + 12 + 15 + 6 + 8 + 2);
    expect(new Set(FIGURAS_DA_ETAPA_1).size).toBe(FIGURAS_DA_ETAPA_1.length);
  });
});
