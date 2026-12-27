import { describe, expect, it } from 'vitest';
import { eEstrada, quadradoDoIndice } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_V2 } from '../../src/salvar/v2';

const regras = criarRegras({ gerarLote, comecoNovo: true });

describe('estrada sem fim', () => {
  it('passa pelas linhas 9 e 10 de todo lote à direita da sede, sem mato nem tralha', () => {
    expect(eEstrada({ x: 12, y: -3 })).toBe(true);
    expect(eEstrada({ x: 1_200_000, y: -2 })).toBe(true);
    expect(eEstrada({ x: 11, y: -3 })).toBe(false); // ainda é a sede
    expect(eEstrada({ x: 12, y: -4 })).toBe(false);
    const lote = gerarLote(5, { x: 7, y: -1 });
    const faixa = lote.quadrados.filter((_, i) => eEstrada(quadradoDoIndice(lote, i)));
    expect(faixa).toHaveLength(24);
    expect(faixa.every((q) => q.chao === 'limpo' && !q.tralha)).toBe(true);
  });

  it('não é de ninguém, mesmo com o lote comprado, e não reclama', () => {
    const inicio = regras.estadoInicial(5, 0);
    const lote = { ...gerarLote(5, { x: 1, y: -1 }), dono: true };
    const estado = { ...inicio, lotes: { ...inicio.lotes, '1,-1': lote } };
    expect(regras.eDoJogador(estado, { x: 12, y: -3 })).toBe(false);
    const { eventos } = regras.aplicar(estado, { tipo: 'preparar', em: 1, alvos: [{ x: 12, y: -3 }] });
    expect(eventos).toEqual([]);
  });

  it('na conversão do progresso, a planta da faixa vira moeda e a faixa fica livre', () => {
    const mapa = Array.from({ length: 144 }, (_, i) => (i === 9 * 12 || i === 0 ? 1 : 0));
    const tipos = [{ chao: 'limpo' }, { chao: 'preparado', planta: { cultura: 'alface', plantadaEm: 1 } }];
    const { cabecalho, lotes } = FORMATO_V2.conversoes[1]!({ formato: 'herdeiros', versao: 1, salvoEm: 1, cabecalho: { moedas: 10 }, lotes: { '1,-1': { dono: true, tipos, mapa } } });
    expect((cabecalho as { moedas: number }).moedas).toBeGreaterThan(10);
    const novo = lotes['1,-1'] as { tipos: { chao: string }[]; mapa: number[] };
    expect(novo.tipos[novo.mapa[9 * 12]!]).toEqual({ chao: 'limpo' });
    expect(novo.mapa[0]).toBe(1); // fora da faixa, nada muda
  });
});
