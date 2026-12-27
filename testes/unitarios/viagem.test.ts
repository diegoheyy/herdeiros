import { describe, expect, it } from 'vitest';
import { direcaoDoPasso } from '../../src/contratos';
import { NA_VAGA, VAGA, fimDaViagem, ondeVai } from '../../src/mundo/viagem';

const DURA = 8000;
/** Maior salto do que se vê, de ms em ms, em quadrados. Enquanto está sumida, mudar de lugar não conta. */
function maiorSalto(desfeitaAos: number | null, dura = DURA): number {
  let salto = 0;
  let piscada = 0;
  let antes = ondeVai(0, dura, desfeitaAos);
  for (let t = 1; t <= dura * 1.6; t++) {
    const agora = ondeVai(t, dura, desfeitaAos);
    if (antes.aparece > 0.02 && agora.aparece > 0.02) salto = Math.max(salto, Math.hypot(agora.lugar.x - antes.lugar.x, agora.lugar.y - antes.lugar.y));
    piscada = Math.max(piscada, Math.abs(agora.aparece - antes.aparece));
    antes = agora;
  }
  expect(piscada).toBeLessThan(0.02);
  return salto;
}

describe('viagem da caminhonete', () => {
  it('sai da vaga, some na estrada e volta para a mesma vaga, virada do mesmo jeito', () => {
    expect(ondeVai(-1, DURA)).toEqual(NA_VAGA);
    expect(ondeVai(0, DURA)).toMatchObject({ lugar: VAGA, cheia: true });
    expect(ondeVai(DURA * 0.45, DURA).aparece).toBe(0);
    expect(ondeVai(DURA, DURA)).toEqual(NA_VAGA);
    const quase = ondeVai(DURA - 1, DURA);
    expect(quase.virada).toEqual(NA_VAGA.virada);
    expect(Math.hypot(quase.lugar.x - VAGA.x, quase.lugar.y - VAGA.y)).toBeLessThan(0.02);
    expect(fimDaViagem(DURA)).toBe(DURA);
  });

  it('vai cheia e volta vazia, sempre virada para um dos lados do quadrado', () => {
    const viradas = new Set<string>();
    for (let t = 0; t < DURA; t += 20) {
      const { cheia, aparece, virada } = ondeVai(t, DURA);
      viradas.add(direcaoDoPasso(virada.x, virada.y));
      if (aparece > 0) expect(cheia).toBe(t < DURA / 2);
    }
    expect([...viradas].sort()).toEqual(['NO', 'SE', 'SO']);
  });

  it('nunca pula, com viagem curta ou longa', () => {
    for (const dura of [3000, DURA, 30_000]) expect(maiorSalto(null, dura)).toBeLessThan(40 / dura);
  });

  it('desfeita em qualquer instante, volta sem pular e chega à vaga', () => {
    for (let quando = 0; quando < DURA; quando += 130) {
      expect(maiorSalto(quando), `desfeita aos ${quando} ms`).toBeLessThan(0.02);
      const fim = fimDaViagem(DURA, quando);
      expect(fim).toBeGreaterThanOrEqual(quando);
      expect(ondeVai(fim, DURA, quando)).toEqual(NA_VAGA);
      // Até desfazer, foi a viagem de sempre.
      if (quando > 0) expect(ondeVai(quando * 0.9, DURA, quando)).toEqual(ondeVai(quando * 0.9, DURA));
    }
  });

  it('desfeita com ela sumida, volta já, com a carga', () => {
    const volta = ondeVai(3200 + 1500, DURA, 3200);
    expect(volta).toMatchObject({ cheia: true });
    expect(volta.aparece).toBeGreaterThan(0.9);
    expect(fimDaViagem(DURA, 3200)).toBeLessThan(DURA);
  });
});
