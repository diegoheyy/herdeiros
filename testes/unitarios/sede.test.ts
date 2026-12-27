import { describe, expect, it } from 'vitest';
import { LOTE_DA_SEDE, vizinhosDoLote } from '../../src/contratos';
import { COMECO, regras } from './apoio';

describe('sede', () => {
  const inicio = regras.estadoInicial(1, COMECO);

  it('encosta no lote inicial', () => {
    expect(vizinhosDoLote({ x: 0, y: 0 })).toContainEqual(LOTE_DA_SEDE);
  });

  it('não está à venda, e os outros vizinhos estão', () => {
    expect(regras.precoDoLote(inicio, LOTE_DA_SEDE)).toBeNull();
    const aVenda = vizinhosDoLote({ x: 0, y: 0 }).filter((v) => regras.precoDoLote(inicio, v) !== null);
    expect(aVenda).toHaveLength(3);
  });

  it('nasce limpa, sem dono, mato ou tralha', () => {
    const sede = regras.lote(inicio, LOTE_DA_SEDE);
    expect(sede.dono).toBe(false);
    expect(sede.quadrados.every((q) => q.chao === 'limpo' && !q.tralha && !q.planta)).toBe(true);
  });
});
