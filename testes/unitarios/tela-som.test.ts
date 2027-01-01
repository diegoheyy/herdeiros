import { describe, expect, it } from 'vitest';
import type { Evento } from '../../src/contratos';
import { criarPartitura } from '../../src/som/partitura';
import { notaDaEscala } from '../../src/som/receitas';

const alvo = { x: 0, y: 0 };
const colheu: Evento = { tipo: 'colheu', alvo, cultura: 'alface', quantidade: 1 };
const limpou: Evento = { tipo: 'limpou', alvo, tralha: null, moedas: 0 };

describe('partitura', () => {
  it('a colheita sobe a cada pé e recomeça depois de uma pausa', () => {
    const tocar = criarPartitura();
    const passos = [0, 100, 200, 300, 2000, 2100].map((ms) => tocar([colheu], ms)[0]?.passo);
    expect(passos).toEqual([0, 1, 2, 3, 0, 1]);
  });

  it('a escala nunca desce', () => {
    const notas = Array.from({ length: 12 }, (_, i) => notaDaEscala(i));
    expect(notas).toEqual([...notas].sort((a, b) => a - b));
    expect(new Set(notas).size).toBe(12);
  });

  it('muitos de uma vez não viram uma parede de som', () => {
    const tocar = criarPartitura();
    expect(tocar(Array.from({ length: 25 }, () => colheu), 0)).toHaveLength(4);
    expect(tocar(Array.from({ length: 9 }, () => limpou), 0)).toHaveLength(1);
    expect(tocar([limpou], 10)).toHaveLength(0);
    expect(tocar([limpou], 100)).toHaveLength(1);
  });

  it('recusa repetida no arrasto toca uma por segundo', () => {
    const tocar = criarPartitura();
    const recusou: Evento = { tipo: 'recusou', acao: 'plantar', motivo: 'faltaDinheiro' };
    const tocadas = Array.from({ length: 21 }, (_, i) => tocar([recusou], i * 100).length);
    expect(tocadas.reduce((a, b) => a + b)).toBe(3);
  });

  it('tralha que rende moeda soa diferente de mato', () => {
    const lata: Evento = { tipo: 'limpou', alvo, tralha: 'lata', moedas: 1 };
    expect(criarPartitura()([lata], 0).map((n) => n.som)).toEqual(['foice', 'moeda']);
    expect(criarPartitura()([limpou], 0).map((n) => n.som)).toEqual(['foice']);
  });

  it('venda maior cai mais moeda, até um limite', () => {
    const vender = (alface: number) => criarPartitura()([{ tipo: 'caminhoneteVoltou', itens: { alface }, moedas: 1 }], 0)[0]?.passo;
    expect([1, 6, 500].map(vender)).toEqual([2, 3, 6]);
  });

  it('obra de água, de energia e meta recebida têm o próprio som', () => {
    const por = (obra: 'poco' | 'placa'): Evento => ({ tipo: 'posObra', obra, id: 1, onde: alvo, custo: 1, mudou: false });
    expect(criarPartitura()([por('poco')], 0).map((n) => n.som)).toEqual(['martelo', 'bomba']);
    expect(criarPartitura()([por('placa')], 0).map((n) => n.som)).toEqual(['martelo', 'estalo']);
    expect(criarPartitura()([{ tipo: 'recebeuMeta', numero: 1, moedas: 10, feitas: 1 }], 0).map((n) => n.som)).toEqual(['moeda', 'festa']);
  });
});
