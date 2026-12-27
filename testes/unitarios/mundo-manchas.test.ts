import { describe, expect, it } from 'vitest';
import { lugarDoAviso, manchas, repartir } from '../../src/mundo/manchas';

/** Os índices do retângulo do lote de 12 x 12. */
const area = (x0: number, y0: number, largura: number, altura: number) =>
  Array.from({ length: largura * altura }, (_, i) => (y0 + Math.floor(i / largura)) * 12 + x0 + (i % largura));
const avisos = (prontos: number[]) => manchas(prontos).flatMap(repartir).map((m) => lugarDoAviso(m, []));

describe('avisos de colher', () => {
  it('horta cheia tem um por quarto; metade colhida, um por quarto que sobra; uma planta, o dela', () => {
    expect(avisos(area(0, 0, 12, 12))).toHaveLength(4);
    expect(avisos(area(0, 0, 12, 6))).toHaveLength(2);
    expect(avisos(area(3, 3, 6, 6))).toHaveLength(1);
    expect(avisos([40])).toEqual([40]);
  });

  it('o que se encosta pela ponta é uma mancha só, e o separado não', () => {
    expect(manchas([0, 13, 26])).toHaveLength(1);
    expect(manchas([0, 2])).toHaveLength(2);
    expect(manchas([11, 12])).toHaveLength(2); // fim de uma fileira e começo da outra
  });

  it('não sai do lugar enquanto o quadrado dele estiver pronto', () => {
    const cheia = area(0, 0, 6, 6);
    const lugar = lugarDoAviso(cheia, [])!;
    expect(lugarDoAviso(cheia.filter((i) => i > 5), [lugar])).toBe(lugar);
    const sem = cheia.filter((i) => i !== lugar);
    expect(sem).toContain(lugarDoAviso(sem, [lugar]));
  });

  it('coberto, vai para o pronto livre mais perto; sem nenhum, fica sem', () => {
    const mancha = area(0, 0, 3, 1);
    expect(lugarDoAviso(mancha, [], (i) => i !== 1)).not.toBe(1);
    expect(lugarDoAviso([0], [], (i) => i !== 0, [0, 5])).toBe(5);
    expect(lugarDoAviso(mancha, [], () => false)).toBeNull();
  });
});
