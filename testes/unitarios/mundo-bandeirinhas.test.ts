import { describe, expect, it } from 'vitest';
import { arrumar, PRACA } from '../../src/mundo/arrumacao';
import { coresDoVaral, lugarDaUltima, NO_VARAL } from '../../src/mundo/bandeirinhas';

describe('as bandeirinhas das metas', () => {
  it('uma por meta, até o varal encher', () => {
    expect(coresDoVaral(0)).toEqual([]);
    expect(coresDoVaral(5)).toHaveLength(5);
    expect(coresDoVaral(40)).toHaveLength(NO_VARAL);
  });

  it('da 13ª em diante, troca a cor das primeiras', () => {
    const [cheio, mais] = [coresDoVaral(12), coresDoVaral(13)];
    expect(mais[0]).not.toBe(cheio[0]);
    expect(mais.slice(1)).toEqual(cheio.slice(1));
    expect(lugarDaUltima(13)).toBe(0);
    expect(lugarDaUltima(20)).toBe(7);
  });

  it('o varal muda de lugar se uma fazenda antiga tem algo em cima dele', () => {
    const { x, y } = PRACA.varal;
    const ocupados = new Set([`${Math.floor(x)},${Math.floor(y)}`]);
    expect(arrumar(ocupados).varal).not.toEqual(PRACA.varal);
    // E não tira ninguém do lugar.
    expect(arrumar(new Set(['0,-6'])).casa).toEqual(PRACA.casa);
  });
});
