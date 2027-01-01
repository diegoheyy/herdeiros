import { describe, expect, it } from 'vitest';
import { noQuintalDaCasa, type Estado, type Ponto } from '../../src/contratos';
import { MELHORIAS_POR_CASINHA, PRACA, arrumar, chaoDaSede, noPatio, ocupadosDoQuintal, passaPeloRamo, quantasCasinhas, saidaDoPatio, type Arrumacao } from '../../src/mundo/arrumacao';
import { cercaNaBorda, mouraoQueFalta, type Terreno } from '../../src/mundo/cercas';

const quadrado = ({ x, y }: Ponto) => `${Math.floor(x)},${Math.floor(y)}`;
const tudo = (a: Arrumacao): Ponto[] => [a.casa, a.quadro, a.galinheiro, a.paiol, a.esterqueira, a.mesa, a.sinuca, a.cadeira, ...a.casinhas, ...a.detalhes, ...a.enfeites];
const quarto = (x: number, y: number) => Array.from({ length: 36 }, (_, i) => `${x + (i % 6)},${y + Math.floor(i / 6)}`);

describe('arrumação do quintal', () => {
  it('a estrada e o pátio das máquinas ficam livres, e nada sai do quintal', () => {
    for (const { x, y } of tudo(PRACA)) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(18);
      expect(y).toBeGreaterThan(-6);
      expect(y).toBeLessThan(12);
      expect(noPatio(Math.floor(x), Math.floor(y))).toBe(false);
      expect(y >= 9 && y < 11).toBe(false);
    }
    for (let x = 1; x < 18; x++) expect([chaoDaSede(x, 9), chaoDaSede(x, 10)]).toEqual(['terra/estradaX', 'terra/estradaX']);
  });

  it('uma casinha a cada três melhorias, até seis; a fazenda do Diego, com 15, tem cinco', () => {
    expect([0, 1, 3, 4, 15, 16, 200].map((n) => quantasCasinhas(n, PRACA.casinhas.length))).toEqual([0, 1, 1, 2, 5, 6, 6]);
    expect(MELHORIAS_POR_CASINHA).toBe(3);
  });

  it('sem nada em cima, é a praça', () => {
    expect(arrumar(new Set())).toBe(PRACA);
  });

  it('uma coisa pequena em cima só mexe no que está debaixo dela', () => {
    const a = arrumar(new Set([quadrado(PRACA.mesa)]));
    expect(a.mesa).not.toEqual(PRACA.mesa);
    expect({ ...a, mesa: null }).toEqual({ ...PRACA, mesa: null });
  });

  it.each([
    ['curral nas casinhas', quarto(0, -6)],
    ['chiqueiro nas casinhas do fundo', quarto(6, -6)],
    ['curral no paiol', quarto(12, -6)],
    ['curral nas galinhas', quarto(12, 0)],
    ['fábrica na fonte', ['7,-1', '8,-1', '9,-1', '7,0', '8,0', '9,0', '7,1', '8,1', '9,1']],
    ['curral no paiol e nas casinhas', [...quarto(12, -6), ...quarto(0, -6)]],
  ])('%s: a coisa da casa dá lugar, e tudo continua existindo', (_, casas) => {
    const ocupados = new Set(casas);
    const a = arrumar(ocupados);
    expect(a.casinhas).toHaveLength(6);
    expect(a.detalhes).toHaveLength(10);
    expect(a.casa).toEqual(PRACA.casa);
    for (const lugar of tudo(a)) expect(ocupados.has(quadrado(lugar))).toBe(false);
    // Nada se põe por cima de outra coisa nem na estrada.
    const todos = tudo(a).filter((l) => l !== a.detalhes[2]);
    expect(new Set(todos.map((l) => `${l.x},${l.y}`)).size).toBe(todos.length);
    for (const { x, y } of todos) expect(noPatio(Math.floor(x), Math.floor(y)) || (y >= 9 && y < 11)).toBe(false);
  });

  it('acha o que uma fazenda antiga tem em cima do quintal, e só isso', () => {
    const estado = {
      bichos: { lugares: { curral: '0,-2:2', chiqueiro: '-1,-1:0' }, colmeias: [{ x: 13, y: -11 }, { x: 40, y: 3 }] },
      industria: { fabricas: [{ tipo: 'moinho', x: 16, y: -17 }] },
      campo: { arvores: [{ x: 8, y: -15 }], estradas: ['12,-13', '30,-13'] },
      sede: { quintal: [], predios: {} },
    } as unknown as Estado;
    const casas = ocupadosDoQuintal(estado);
    expect(casas.size).toBe(36 + 1 + 6 + 4 + 1); // da fábrica 3 x 3, uma coluna fica fora
    expect(casas.has('13,1')).toBe(true);
  });
});

describe('cerca do quintal', () => {
  const ruas = new Set(['18,-8']);
  const tudoMeu: Terreno = { meu: () => true, aVenda: () => false, quintal: noQuintalDaCasa, saida: saidaDoPatio, passagem: (q) => passaPeloRamo(q) || ruas.has(`${q.x},${q.y}`) };

  it('fecha a volta toda, menos na estrada, na saída do pátio, no ramo da horta e onde chega uma rua', () => {
    for (let k = 0; k < 18; k++) {
      expect(cercaNaBorda(tudoMeu, 'X', k, -18)).toBe('nova');
      expect(cercaNaBorda(tudoMeu, 'X', k, 0)).toBe(k === 4 || k === 5 ? null : 'nova');
      expect(cercaNaBorda(tudoMeu, 'Y', 0, k - 18)).toBe('nova');
      expect(cercaNaBorda(tudoMeu, 'Y', 18, k - 18)).toBe([-4, -3, -2, -1, -8].includes(k - 18) ? null : 'nova');
    }
    expect(cercaNaBorda(tudoMeu, 'X', 5, -12)).toBeNull(); // dentro do quintal não há cerca
    // Mais adiante, a cerca velha entre dois lotes à venda também deixa o acostamento livre.
    const aVenda: Terreno = { ...tudoMeu, meu: () => false, quintal: () => false, aVenda: () => true };
    for (let k = 0; k < 12; k++) expect(cercaNaBorda(aVenda, 'Y', 36, k - 12)).toBe(k >= 8 && k <= 11 ? null : 'velha');
    // E nenhum mourão fica sozinho no vão: só o da ponta de cada cerca.
    const dele: Terreno = { ...tudoMeu, meu: (q) => q.x < 36 && ![-3, -2].includes(q.y), quintal: () => false };
    expect([8, 9, 10, 11].filter((k) => mouraoQueFalta(dele, 36, k - 12))).toEqual([8]);
    expect(cercaNaBorda(tudoMeu, 'X', 30, 0)).toBeNull();
  });
});
