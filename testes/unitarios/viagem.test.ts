import { describe, expect, it } from 'vitest';
import { direcaoDoPasso } from '../../src/contratos';
import { NA_VAGA, VAGA, fimDaViagem, ondeVai } from '../../src/mundo/viagem';

const DURA = 8000;
/** Maior salto, de ms em ms, em quadrados. */
function maiorSalto(desfeitaAos: number | null, longe = 30, dura = DURA): number {
  let salto = 0;
  let antes = ondeVai(0, dura, desfeitaAos, longe);
  for (let t = 1; t <= dura * 1.2; t++) {
    const agora = ondeVai(t, dura, desfeitaAos, longe);
    salto = Math.max(salto, Math.hypot(agora.lugar.x - antes.lugar.x, agora.lugar.y - antes.lugar.y));
    antes = agora;
  }
  return salto;
}

describe('viagem da caminhonete', () => {
  it('sai da vaga, vai até onde mandaram e volta para a mesma vaga, virada do mesmo jeito', () => {
    expect(ondeVai(-1, DURA)).toEqual(NA_VAGA);
    expect(ondeVai(0, DURA)).toMatchObject({ lugar: VAGA, cheia: true });
    expect(ondeVai(DURA * 0.5, DURA, null, 40).lugar.x).toBeCloseTo(40);
    expect(ondeVai(DURA, DURA)).toEqual(NA_VAGA);
    const quase = ondeVai(DURA - 1, DURA);
    expect(quase.virada).toEqual(NA_VAGA.virada);
    expect(Math.hypot(quase.lugar.x - VAGA.x, quase.lugar.y - VAGA.y)).toBeLessThan(0.02);
    expect(fimDaViagem(DURA)).toBe(DURA);
  });

  it('vai cheia e volta vazia, sempre virada para um dos lados do quadrado', () => {
    const viradas = new Set<string>();
    for (let t = 0; t < DURA; t += 20) {
      const { cheia, virada } = ondeVai(t, DURA);
      viradas.add(direcaoDoPasso(virada.x, virada.y));
      expect(cheia).toBe(t < DURA / 2);
    }
    expect([...viradas].sort()).toEqual(['NE', 'NO', 'SE']);
  });

  it('nunca pula, perto ou longe', () => {
    for (const longe of [18, 40, 90]) expect(maiorSalto(null, longe)).toBeLessThan(longe / 1000);
  });

  it('desfeita em qualquer instante, volta sem pular e chega à vaga', () => {
    for (let quando = 0; quando < DURA; quando += 130) {
      expect(maiorSalto(quando), `desfeita aos ${quando} ms`).toBeLessThan(0.05);
      const fim = fimDaViagem(DURA, quando);
      expect(fim).toBeGreaterThanOrEqual(quando);
      expect(ondeVai(fim, DURA, quando)).toEqual(NA_VAGA);
      // Até desfazer, foi a viagem de sempre.
      if (quando > 0) expect(ondeVai(quando * 0.9, DURA, quando)).toEqual(ondeVai(quando * 0.9, DURA));
    }
  });

  it('desfeita na ida, volta de ré com a carga', () => {
    expect(ondeVai(2500, DURA, 2000)).toMatchObject({ cheia: true, virada: { x: 1, y: 0 } });
  });
});

describe('cavalo de pau na chegada', () => {
  it('só na volta com a figura do giro, sem salto, girando e parando na vaga', () => {
    let antes = ondeVai(0, DURA, null, 30, true);
    let girou = 0;
    for (let t = 1; t < DURA; t++) {
      const agora = ondeVai(t, DURA, null, 30, true);
      expect(Math.hypot(agora.lugar.x - antes.lugar.x, agora.lugar.y - antes.lugar.y)).toBeLessThan(0.05);
      if (agora.volta !== undefined) girou++;
      antes = agora;
    }
    expect(girou).toBeGreaterThan(1000);
    expect(Math.hypot(antes.lugar.x - VAGA.x, antes.lugar.y - VAGA.y)).toBeLessThan(0.02);
    expect(ondeVai(DURA, DURA, null, 30, true)).toEqual(NA_VAGA);
    expect(ondeVai(DURA * 0.9, DURA, null, 30).volta).toBeUndefined();
  });
});
