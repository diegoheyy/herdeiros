import { beforeAll, describe, expect, it } from 'vitest';
import type { Estado } from '../../src/contratos';
import { SITUACOES, comparar, type Comparacao } from '../../robo/momentos';
import { APLICADO, DISTRAIDO, PERFIS, type Perfil } from '../../robo/perfis';
import { jogar, type Partida } from '../../robo/robo';
import { LINHAS, partidas, regrasDoRobo as regras, semMelhorias } from '../../robo/tabela';

/**
 * O robô joga e a economia tem de bater os tempos do plano. Falhou depois de mexer em `src/dados/`?
 * Rode `npm run robo` e veja a tabela inteira.
 */
const meio = (valores: number[]) => valores.sort((a, b) => a - b)[valores.length >> 1]!;
const quinto = (ps: readonly Partida[]) => meio(ps.map((p) => p.lotes[4] ?? Infinity));
const ESPERA = 120_000; // sobra para computador ocupado; livre, leva poucos segundos

describe.each(PERFIS)('perfil $nome', (perfil: Perfil) => {
  let jogadas: Partida[];
  beforeAll(() => {
    jogadas = partidas(perfil);
  }, ESPERA);

  it.each(LINHAS.filter((l) => l.faixa))('$nome: $alvo', ({ faixa, medir }) => {
    const valor = meio(jogadas.map(medir));
    expect(valor).toBeGreaterThanOrEqual(faixa![0]);
    expect(valor).toBeLessThanOrEqual(faixa![1]);
  });

  it('nem a partida mais azarada se arrasta, nem fica parada mais de 30 s nos 10 primeiros minutos', () => {
    // O alvo é cobrado do valor do meio, acima. Aqui, só um limite para o azar.
    for (const p of jogadas) {
      expect(p.primeiraColheita).toBeLessThan(70);
      expect(p.primeiraVenda).toBeLessThan(120);
      expect(p.lotes[1]! / 60).toBeLessThan(10);
      expect(p.lotes[4]! / 60).toBeLessThan(32);
      for (const e of p.esperas) if (e.de < 600) expect(e.dura).toBeLessThanOrEqual(30);
    }
  });

  it('comprar melhoria adianta o 5º lote, em vez de atrasar', () => {
    expect(quinto(jogadas)).toBeLessThan(quinto(partidas(semMelhorias(perfil))));
  }, ESPERA);

  it('a mesma semente dá a mesma partida', () => {
    const de = () => jogar({ regras, perfil, semente: 7, minutos: 5 });
    expect(de()).toEqual(de());
  });
});

describe('cada cultura tem o seu momento', () => {
  let comparadas: Map<string, Comparacao>;
  beforeAll(() => {
    comparadas = new Map(SITUACOES.map((s) => [s.nome, comparar(s)]));
  }, ESPERA);
  const melhorEm = (nome: string) => comparadas.get(nome)!.melhor;

  it('alface no começo, cenoura jogando, milho para quem sai e volta ou tem terra sobrando', () => {
    expect(melhorEm('começo, com 25 moedas')).toBe('alface');
    expect(melhorEm('jogando, 1 lote, mão 2x2')).toBe('cenoura');
    expect(melhorEm('jogando, 2 lotes, mão 3x3')).toBe('cenoura');
    expect(melhorEm('jogando, 12 lotes, mão 3x3')).toBe('milho');
    expect(melhorEm('entra 2 min, sai 10 min')).toBe('milho');
  });

  it('regar compensa em alguma delas', () => {
    expect(Math.max(...[...comparadas.values()].map((c) => c.ganhoDaRega))).toBeGreaterThan(0.1);
  });
});

describe('nunca preso', () => {
  const comum = regras.estadoInicial(3, Date.UTC(2026, 0, 1));
  const quebras: readonly (readonly [string, Estado])[] = [
    ['sem moeda no primeiro minuto', { ...comum, moedas: 0 }],
    ['gastou tudo no 2º lote', gastarTudo({ ...comum, moedas: regras.precoDoLote(comum, { x: 1, y: 0 })! })],
    ['só com o cesto', { ...comum, moedas: 0, cesto: { alface: 1 } }],
  ];

  it.each(quebras)('%s: os dois perfis voltam a crescer e compram outro lote', (_nome, inicio) => {
    for (const perfil of [DISTRAIDO, APLICADO]) {
      const p = jogar({ regras, perfil, semente: 3, minutos: 40, ateLotes: 2, inicio });
      expect(p.lotes).toHaveLength(2);
    }
  }, ESPERA);
});

function gastarTudo(estado: Estado): Estado {
  return regras.aplicar(estado, { tipo: 'comprarLote', em: estado.relogio.ultimaHora, lote: { x: 1, y: 0 } }).estado;
}
