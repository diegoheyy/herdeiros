import { describe, expect, it } from 'vitest';
import { FIGURA_DA_OBRA, OBRAS, type MapaColorido, type Obra } from '../../src/contratos';
import { corDoMapa, ePreviaDeObra, lugarDoPior, meioDaObra } from '../../src/mundo/natureza';

const obra: Obra = { id: 3, tipo: 'poco', x: 10, y: 4, nivel: 0 };

describe('o mapa de água, energia e solo', () => {
  it('vai do laranja ao verde, sem passar das pontas', () => {
    expect(corDoMapa(0)).toBe(0xe38d4f);
    expect(corDoMapa(1)).toBe(0x6fa84a);
    expect(corDoMapa(-1)).toBe(corDoMapa(0));
    expect(corDoMapa(2)).toBe(corDoMapa(1));
    expect(corDoMapa(0.5)).toBe(0xa99b4d);
  });

  it('põe o sinal no meio da mancha pior', () => {
    const mapa: MapaColorido = { manchas: [{ canto: { x: 12, y: 6 }, lado: 6, valor: 0 }], pior: { onde: { x: 12, y: 6 }, conselho: { tipo: 'porObra', obra: 'irrigador', canto: null } } };
    expect(lugarDoPior(mapa, [])).toEqual({ x: 15, y: 9 });
    expect(lugarDoPior({ manchas: [], pior: null }, [])).toBeNull();
  });

  it('com obra para mudar, o sinal fica em cima dela', () => {
    const mapa: MapaColorido = { manchas: [], pior: { onde: { x: 10, y: 4 }, conselho: { tipo: 'mudarObra', obra: 3 } } };
    expect(lugarDoPior(mapa, [obra])).toEqual(meioDaObra(obra));
    expect(meioDaObra(obra)).toEqual({ x: 11, y: 5 });
  });

  it('separa a prévia de obra das outras', () => {
    const quadrado = { x: 0, y: 0 };
    for (const o of OBRAS) expect(ePreviaDeObra({ o, quadrado, serve: true })).toBe(true);
    expect(ePreviaDeObra({ o: 'colmeia', quadrado, serve: true })).toBe(false);
    expect(ePreviaDeObra(null)).toBe(false);
    expect(Object.keys(FIGURA_DA_OBRA).sort()).toEqual([...OBRAS].sort());
  });
});
