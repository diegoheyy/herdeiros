import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sortear, type Ponto } from '../../src/contratos';
import { Gesto } from '../../src/mao/gesto';
import { Deslize, Ritmo, perseguir } from '../../src/mao/movimento';
import { DESLIZE, GOLPE, LUVA, TOQUE } from '../../src/mao/suavidade';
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
        aoSoltarMapa: () => feito.push('solta o mapa'),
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
    vi.advanceTimersByTime(TOQUE.espera);
    expect(feito).toEqual(['começa 7']);
  });

  it('o segundo dedo, chegando logo, move o mapa sem ter trabalhado', () => {
    gesto.encostar(1, p(0), DEDO);
    vi.advanceTimersByTime(TOQUE.espera - 10);
    gesto.encostar(2, p(100), DEDO);
    vi.advanceTimersByTime(1000);
    gesto.mover(1, p(10));
    gesto.mover(2, p(110));
    gesto.soltar(2, p(110));
    gesto.mover(1, p(30)); // o dedo que ficou não pode começar a trabalhar
    gesto.soltar(1, p(30));
    expect(feito.some((f) => /começa|trabalha|toque/.test(f))).toBe(false);
    expect(feito).toEqual(['mapa 5 x0.9', `mapa 5 x${100 / 90}`, 'mapa 20 x1', 'solta o mapa', 'larga']);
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
    // Anda desde o primeiro ponto: a soma é sempre a distância do dedo, sem pulo no meio.
    gesto.mover(1, p(1));
    gesto.mover(1, p(4));
    gesto.mover(1, p(20));
    gesto.soltar(1, p(20));
    gesto.encostar(1, p(3), DEDO);
    gesto.soltar(1, p(3));
    expect(feito).toEqual(['mapa 1 x1', 'mapa 3 x1', 'mapa 16 x1', 'solta o mapa', 'larga', 'toque 3', 'larga']);
  });

  it('mão livre: dedo que treme um pouco ainda é toque, e não joga o mapa', () => {
    ferramenta = false;
    gesto.encostar(1, p(0), DEDO);
    gesto.mover(1, p(5));
    gesto.mover(1, p(2));
    gesto.soltar(1, p(2));
    expect(feito).toEqual(['mapa 5 x1', 'mapa -3 x1', 'toque 2', 'larga']);
  });

  it('mapa tomado pelo sistema não desliza', () => {
    ferramenta = false;
    gesto.encostar(1, p(0), DEDO);
    gesto.mover(1, p(30));
    gesto.soltar(1, p(30), true);
    expect(feito).toEqual(['mapa 30 x1', 'larga']);
  });

  it('pinça com os dedos quase juntos não dá salto de zoom', () => {
    gesto.encostar(1, p(0), DEDO);
    gesto.encostar(2, p(3), DEDO);
    gesto.mover(2, p(9));
    expect(feito).toEqual(['mapa 3 x1']);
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

describe('movimento por tempo', () => {
  const p = (x: number, y = 0): Ponto => ({ x, y });
  /** Arrasta 10 px a cada 10 ms (1 px por ms) e solta `espera` ms depois do último passo. */
  function arrastado(espera = 0, porPasso = 10, fator = 1): Deslize {
    const d = new Deslize();
    d.encostar(0);
    for (let t = 10; t <= 200; t += 10) d.anotar(p(0), p(porPasso), fator, t);
    d.soltar(200 + espera);
    return d;
  }
  /** Anda até parar, com tantos quadros por segundo. */
  function ateParar(d: Deslize, fps: number, comeco = 200): { andou: number; levou: number } {
    let [andou, t] = [0, comeco];
    while (d.ativo) andou += d.avancar((t += 1000 / fps)).x;
    return { andou, levou: t - comeco };
  }

  it('o mapa solto em movimento desliza pouco, para sozinho e nunca volta', () => {
    const d = arrastado();
    let antes = Infinity;
    for (let t = 210; d.ativo; t += 10) {
      const { x } = d.avancar(t);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThanOrEqual(antes); // sempre freando
      antes = x;
    }
    const { andou, levou } = ateParar(arrastado(), 60);
    expect(andou).toBeGreaterThan(DESLIZE.dura * 0.9);
    expect(andou).toBeLessThanOrEqual(DESLIZE.dura);
    expect(levou).toBeLessThan(1000);
  });

  it('desliza igual com 30, 60 e 120 quadros por segundo', () => {
    const [a, b, c] = [30, 60, 120].map((fps) => ateParar(arrastado(), fps).andou);
    expect(Math.abs(a! - b!)).toBeLessThan(2.5);
    expect(Math.abs(c! - b!)).toBeLessThan(2.5);
    const em100ms = [30, 60, 120, 240].map((fps) => {
      const d = arrastado();
      let andou = 0;
      for (let i = 1; i <= fps / 10; i++) andou += d.avancar(200 + (i * 1000) / fps).x;
      return andou;
    });
    for (const x of em100ms) expect(x).toBeCloseTo(em100ms[0]!, 6);
  });

  it('por mais forte que seja o arrasto, o deslize tem limite', () => {
    expect(ateParar(arrastado(0, 300), 60).andou).toBeLessThanOrEqual(DESLIZE.maxima * DESLIZE.dura);
  });

  it('não desliza com dedo que descansou, arrasto lento ou pinça', () => {
    expect(arrastado(DESLIZE.descanso + 1).ativo).toBe(false);
    expect(arrastado(0, 0.5).ativo).toBe(false);
    expect(arrastado(0, 10, 1.03).ativo).toBe(false);
  });

  it('celular lento: o arrasto que chega num passo só desliza como o que chega em muitos', () => {
    /** 100 px em 100 ms, em tantos passos. */
    const em = (passos: number) => {
      const d = new Deslize();
      d.encostar(1000);
      for (let i = 1; i <= passos; i++) d.anotar(p(0), p(100 / passos), 1, 1000 + (i * 100) / passos);
      d.soltar(1100);
      return ateParar(d, 60, 1100).andou;
    };
    const muitos = em(20);
    expect(muitos).toBeGreaterThan(100);
    for (const passos of [1, 2, 5]) expect(Math.abs(em(passos) - muitos)).toBeLessThan(5);
  });

  it('um passo só depois de segurar o dedo parado é lento, e não desliza; sem tempo nenhum, também não', () => {
    const d = new Deslize();
    d.encostar(0);
    d.anotar(p(0), p(30), 1, 800);
    d.soltar(800);
    expect(d.ativo).toBe(false);
    d.encostar(900);
    d.anotar(p(0), p(30), 1, 900);
    d.soltar(900);
    expect(d.ativo).toBe(false);
  });

  it('dedo que parou no meio e depois jogou desliza pela jogada, e não pela média com a parada', () => {
    const d = new Deslize();
    d.encostar(0);
    d.anotar(p(0), p(10), 1, 10);
    for (const t of [400, 410, 420, 430]) d.anotar(p(0), p(10), 1, t);
    d.soltar(430);
    expect(ateParar(d, 60, 430).andou).toBeGreaterThan(DESLIZE.dura * 0.85);
  });

  it('parar é na hora, e o gesto seguinte não herda a velocidade', () => {
    const d = arrastado();
    d.avancar(210);
    d.parar();
    expect(d.avancar(220)).toEqual({ x: 0, y: 0 });
    d.soltar(221);
    expect(d.ativo).toBe(false);
  });

  it('a luva chega ao dedo sem passar dele, e fica no mesmo lugar com qualquer número de quadros', () => {
    const lugares = [30, 60, 120].map((fps) => {
      let [x, antes] = [0, 0];
      for (let i = 1; i <= fps / 5; i++) {
        const dedo = (i * 1000) / fps; // 1 px por ms
        x = perseguir(x, antes, dedo, 1000 / fps, LUVA.demora);
        expect(x).toBeLessThan(dedo);
        antes = dedo;
      }
      return x;
    });
    for (const x of lugares) expect(x).toBeCloseTo(lugares[0]!, 6);
    expect(200 - lugares[0]!).toBeLessThan(LUVA.demora); // o atraso nunca passa disto
    expect(perseguir(lugares[0]!, 200, 200, 300, LUVA.demora)).toBeCloseTo(200, 0);
  });

  it('um quadrado dá um golpe; em sequência, um emenda no outro sem tranco e no ritmo', () => {
    const alturas = (batidas: number[], ate: number) => {
      const r = new Ritmo(GOLPE);
      return Array.from({ length: ate }, (_, t) => {
        if (batidas.includes(t)) r.bater(t);
        const { altura, lado } = r.em(t);
        return altura * lado;
      });
    };
    const um = alturas([0], 600);
    expect(Math.max(...um.map(Math.abs))).toBeGreaterThan(0.7);
    expect(um.slice(GOLPE.dura + 1).every((v) => v === 0)).toBe(true);

    const varios = alturas(Array.from({ length: 12 }, (_, i) => i * 50), 1200);
    const golpes = varios.filter((v, t) => t > 0 && Math.sign(v) !== Math.sign(varios[t - 1]!) && v !== 0).length;
    expect(golpes).toBeGreaterThanOrEqual(4);
    expect(Math.abs(varios.at(-1)!)).toBe(0);
    for (let t = 1; t < varios.length; t++) expect(Math.abs(varios[t]! - varios[t - 1]!)).toBeLessThan(0.05);
  });
});
