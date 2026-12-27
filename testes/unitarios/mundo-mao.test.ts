import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sortear, type Ponto } from '../../src/contratos';
import { ESPERA_DO_SEGUNDO_DEDO_MS, Gesto } from '../../src/mao/gesto';
import { quadradosNoCaminho } from '../../src/mao/trajeto';

describe('caminho do dedo', () => {
  it('parado num quadrado, é só ele', () => {
    expect(quadradosNoCaminho({ x: 3.5, y: 4.5 }, { x: 3.6, y: 4.4 })).toEqual([{ x: 3, y: 4 }]);
  });

  it('salto de 30 quadrados não pula nenhum', () => {
    const lista = quadradosNoCaminho({ x: 0.5, y: 2.5 }, { x: 29.5, y: 2.5 });
    expect(lista).toEqual(Array.from({ length: 30 }, (_, x) => ({ x, y: 2 })));
    expect(quadradosNoCaminho({ x: 29.5, y: 2.5 }, { x: 0.5, y: 2.5 })).toEqual([...lista].reverse());
  });

  it('em diagonal pela quina, não pega os vizinhos que só raspou', () => {
    expect(quadradosNoCaminho({ x: 0.5, y: 0.52 }, { x: 3.5, y: 3.52 })).toEqual([0, 1, 2, 3].map((n) => ({ x: n, y: n })));
    expect(quadradosNoCaminho({ x: 0.5, y: 3.5 }, { x: 3.5, y: 0.5 })).toEqual([0, 1, 2, 3].map((n) => ({ x: n, y: 3 - n })));
  });

  it('qualquer reta, longe ou perto da origem: em ordem, sem repetir e sem pular o que atravessou', () => {
    for (let i = 0; i < 500; i++) {
      const longe = i % 2 ? 12_000_000 : 0;
      const n = (k: number) => longe + sortear(3, i, k) * 20 - 10;
      const [de, ate] = [{ x: n(1), y: n(2) }, { x: n(3), y: n(4) }];
      const lista = quadradosNoCaminho(de, ate).map((q) => `${q.x},${q.y}`);
      expect(new Set(lista).size).toBe(lista.length);
      // Confere andando de pouco em pouco: todo miolo por onde passou está na lista, na mesma ordem.
      const vistos: string[] = [];
      for (let k = 0; k <= 4000; k++) {
        const [x, y] = [de.x + ((ate.x - de.x) * k) / 4000, de.y + ((ate.y - de.y) * k) / 4000];
        const [fx, fy] = [x - Math.floor(x), y - Math.floor(y)];
        if (Math.min(fx, fy) < 0.08 || Math.max(fx, fy) > 0.92) continue;
        const chave = `${Math.floor(x)},${Math.floor(y)}`;
        if (vistos.at(-1) !== chave) vistos.push(chave);
      }
      expect(lista.filter((q) => vistos.includes(q))).toEqual(vistos);
    }
  });
});

describe('gesto', () => {
  let feito: string[];
  let ferramenta: boolean;
  let gesto: Gesto;
  const DEDO = { espera: true, soMapa: false };
  const p = (x: number, y = 0): Ponto => ({ x, y });

  beforeEach(() => {
    vi.useFakeTimers();
    feito = [];
    ferramenta = true;
    gesto = new Gesto(
      {
        aoApontar: () => {},
        aoComecarTrabalho: ({ x }) => feito.push(`começa ${x}`),
        aoTrabalhar: ({ x }) => feito.push(`trabalha ${x}`),
        aoPararTrabalho: () => feito.push('para'),
        aoMoverMapa: (de, para, fator) => feito.push(`mapa ${para.x - de.x} x${fator}`),
        aoTocar: ({ x }) => feito.push(`toque ${x}`),
        aoLargar: () => feito.push('larga'),
      },
      () => ferramenta,
    );
  });
  afterEach(() => vi.useRealTimers());

  it('com ferramenta, um dedo trabalha do ponto em que encostou', () => {
    gesto.encostar(1, p(0), DEDO);
    expect(feito).toEqual([]);
    gesto.mover(1, p(20));
    gesto.mover(1, p(40));
    gesto.soltar(1, p(40));
    expect(feito).toEqual(['começa 0', 'trabalha 20', 'trabalha 40', 'para', 'larga']);
  });

  it('com ferramenta, toque curto e dedo parado também trabalham', () => {
    gesto.encostar(1, p(5), DEDO);
    gesto.soltar(1, p(5));
    expect(feito).toEqual(['começa 5', 'para', 'larga']);
    feito = [];
    gesto.encostar(1, p(7), DEDO);
    vi.advanceTimersByTime(ESPERA_DO_SEGUNDO_DEDO_MS);
    expect(feito).toEqual(['começa 7']);
  });

  it('o segundo dedo, chegando logo, move o mapa sem ter trabalhado', () => {
    gesto.encostar(1, p(0), DEDO);
    vi.advanceTimersByTime(ESPERA_DO_SEGUNDO_DEDO_MS - 10);
    gesto.encostar(2, p(100), DEDO);
    vi.advanceTimersByTime(1000);
    gesto.mover(1, p(10));
    gesto.mover(2, p(110));
    gesto.soltar(2, p(110));
    gesto.mover(1, p(30)); // o dedo que ficou não pode começar a trabalhar
    gesto.soltar(1, p(30));
    expect(feito.some((f) => /começa|trabalha|toque/.test(f))).toBe(false);
    expect(feito).toEqual(['mapa 5 x0.9', `mapa 5 x${100 / 90}`, 'mapa 20 x1', 'larga']);
  });

  it('o segundo dedo no meio do trabalho para o trabalho', () => {
    gesto.encostar(1, p(0), DEDO);
    gesto.mover(1, p(20));
    gesto.encostar(2, p(100), DEDO);
    gesto.mover(1, p(40));
    expect(feito).toEqual(['começa 0', 'trabalha 20', 'para', `mapa 10 x${60 / 80}`]);
  });

  it('dedo tomado pelo sistema não vale como toque', () => {
    for (ferramenta of [true, false]) {
      gesto.encostar(1, p(0), DEDO);
      gesto.soltar(1, p(0), true);
    }
    expect(feito).toEqual(['larga', 'larga']);
  });

  it('mão livre: um dedo move, toque curto toca', () => {
    ferramenta = false;
    gesto.encostar(1, p(0), DEDO);
    gesto.mover(1, p(4));
    expect(feito).toEqual([]);
    gesto.mover(1, p(20));
    gesto.soltar(1, p(20));
    gesto.encostar(1, p(3), DEDO);
    gesto.soltar(1, p(3));
    expect(feito).toEqual(['mapa 20 x1', 'larga', 'toque 3', 'larga']);
  });

  it('mouse trabalha sem espera, e o outro botão move o mapa', () => {
    gesto.encostar(1, p(0), { espera: false, soMapa: false });
    expect(feito).toEqual(['começa 0']);
    gesto.soltar(1, p(0));
    feito = [];
    gesto.encostar(1, p(0), { espera: false, soMapa: true });
    gesto.mover(1, p(3));
    expect(feito).toEqual(['mapa 3 x1']);
  });

  it('trocar de ferramenta com o dedo na tela interrompe', () => {
    gesto.encostar(1, p(0), DEDO);
    gesto.mover(1, p(20));
    gesto.interromper();
    gesto.mover(1, p(40));
    expect(feito).toEqual(['começa 0', 'trabalha 20', 'para', 'mapa 20 x1']);
  });
});
