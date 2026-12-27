import { describe, expect, it } from 'vitest';
import type { Ajudante, Estado } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { COMECO, congelar } from './apoio';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true });
const um = (funcao: Ajudante['funcao']): Ajudante => ({ funcao, cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: COMECO as Ajudante['terminaEm'], cursor: 0, feito: 0, contratadoEm: COMECO as Ajudante['contratadoEm'] });
const fazenda = (moedas: number, ...ajudantes: Ajudante[]): Estado => congelar({ ...regras.estadoInicial(1, COMECO), casa: 3, moedas, gente: { ajudantes, alojamento: 0 } });

describe('reserva de salário', () => {
  it('guarda 2 minutos de quem tem serviço, no máximo o que há', () => {
    expect(regras.reservado(fazenda(350, um('limpar'), um('colher'), um(null)))).toBe(24);
    expect(regras.reservado(fazenda(5, um('limpar'), um('colher')))).toBe(5);
    expect(regras.reservado(fazenda(350))).toBe(0);
  });

  it('compra só usa o que passa da reserva', () => {
    const preco = regras.precoDaMelhoria(fazenda(0), 'cesto')!;
    const comprar = (moedas: number) => regras.aplicar(fazenda(moedas, um('limpar')), { tipo: 'comprarMelhoria', em: COMECO, melhoria: 'cesto' });
    expect(comprar(preco + 11).eventos).toContainEqual(expect.objectContaining({ tipo: 'recusou', motivo: 'faltaDinheiro' }));
    expect(comprar(preco + 12).estado.moedas).toBe(12);
  });

  it('a semente mais barata sempre se compra; a mais cara não mexe na reserva', () => {
    const plantar = (cultura: 'alface' | 'milho') => {
      let estado = fazenda(regras.precoDaSemente(cultura), um('limpar'), um('limpar'), um('limpar'));
      const alvos = [{ x: 0, y: 0 }];
      for (const tipo of ['limpar', 'preparar'] as const) estado = regras.aplicar(estado, { tipo, em: COMECO, alvos }).estado;
      estado = { ...estado, moedas: regras.precoDaSemente(cultura) };
      return regras.aplicar(estado, { tipo: 'plantar', em: COMECO, alvos, cultura }).eventos.map((e) => e.tipo);
    };
    expect(plantar('alface')).toContain('plantou');
    expect(plantar('milho')).toContain('recusou');
  });
});
