import { describe, expect, it } from 'vitest';
import type { Setor } from '../../src/contratos';
import { moverTrator, rotaAte, tratorNaVaga, vagaDoTrator } from '../../src/mundo/tratores';

// O lote (1, 0) fica abaixo da estrada da caminhonete; a rua desce por x = 18.
const setor: Setor = { id: 1, tipo: 'horta', nome: '', cor: 0, quartos: ['1,1:0'], cultura: 'alface' };
const rua = Array.from({ length: 15 }, (_, i) => `18,${i - 1}`);
const o = { n: 0, nivel: 0, setor, estradas: rua };

describe('trator na rua', () => {
  it('o caminho só usa estrada, e sem rua que chegue não há caminho', () => {
    const rota = rotaAte(rua, setor)!;
    expect(rota.length).toBeGreaterThan(10);
    for (const p of rota) expect(p.y < 0 || Math.floor(p.x) === 18).toBe(true);
    for (let i = 1; i < rota.length; i++) expect(Math.abs(rota[i]!.x - rota[i - 1]!.x) + Math.abs(rota[i]!.y - rota[i - 1]!.y)).toBe(1);
    expect(rotaAte(rua.slice(4), setor)).toBeNull();
  });

  it('vai da porteira até a área, trabalha, e volta quando acaba, sem nenhum salto', () => {
    const t = tratorNaVaga(0);
    const onde = new Set<string>();
    const andar = (vezes: number, temServico: boolean) => {
      for (let i = 0; i < vezes; i++) {
        const antes = t.lugar;
        moverTrator(t, 0.1, { ...o, temServico });
        onde.add(t.onde);
        expect(Math.hypot(t.lugar.x - antes.x, t.lugar.y - antes.y)).toBeLessThan(0.6);
      }
    };
    andar(100, true);
    expect(t.onde).toBe('servico');
    expect(t.lugar.x).toBeGreaterThanOrEqual(12);
    expect(t.lugar.y).toBeGreaterThanOrEqual(12);
    andar(20, false);
    expect(t.onde).toBe('servico'); // intervalo entre tarefas não manda para casa
    andar(150, false);
    expect(t.onde).toBe('vaga');
    expect(t.lugar).toEqual(vagaDoTrator(0));
    expect([...onde].sort()).toEqual(['indo', 'servico', 'vaga', 'voltando']);
  });

  it('chamado no meio da volta, dá meia-volta de onde está', () => {
    const t = tratorNaVaga(0);
    for (let i = 0; i < 100; i++) moverTrator(t, 0.1, { ...o, temServico: true });
    for (let i = 0; i < 65; i++) moverTrator(t, 0.1, { ...o, temServico: false });
    expect(t.onde).toBe('voltando');
    const antes = t.lugar;
    moverTrator(t, 0.1, { ...o, temServico: true });
    expect(t.onde).toBe('indo');
    expect(Math.hypot(t.lugar.x - antes.x, t.lugar.y - antes.y)).toBeLessThan(0.6);
  });
});
