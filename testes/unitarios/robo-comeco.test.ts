import { beforeAll, describe, expect, it } from 'vitest';
import type { Estado, TempoDeJogo } from '../../src/contratos';
import { CRIACOES, SITUACOES, comparar, compararCriacao } from '../../robo/momentos';
import { APLICADO, DISTRAIDO, PERFIS, type Perfil } from '../../robo/perfis';
import { jogar, type Partida } from '../../robo/robo';
import { LINHAS_NOVAS, partidasNovas, regrasNovas as regras, semMelhorias } from '../../robo/tabela';

/**
 * O começo inteiro, jogado pelos dois perfis: os tempos são os de `docs/ETAPA-1-AJUSTES.md`.
 * Falhou depois de mexer em `src/dados/`? Rode `npm run robo` e veja a tabela.
 */
const meio = (valores: number[]) => valores.sort((a, b) => a - b)[valores.length >> 1]!;
const ESPERA = 120_000; // sobra para computador ocupado; livre, leva poucos segundos

describe.each(PERFIS)('começo, perfil $nome', (perfil: Perfil) => {
  let jogadas: Partida[];
  beforeAll(() => {
    jogadas = partidasNovas(perfil);
  }, ESPERA);

  it.each(LINHAS_NOVAS.filter((l) => l.faixa))('$nome: $alvo', ({ faixa, medir }) => {
    const valor = meio(jogadas.map(medir));
    expect(valor).toBeGreaterThanOrEqual(faixa![0]);
    expect(valor).toBeLessThanOrEqual(faixa![1]);
  });

  it('nem a partida mais azarada se arrasta', () => {
    for (const p of jogadas) {
      expect(p.primeiraColheita).toBeLessThan(75);
      expect(p.primeiraVenda).toBeLessThan(120);
      expect(p.primeiroOvo! / 60).toBeLessThan(5);
      expect(p.quartos[1]! / 60).toBeLessThan(5);
      expect(p.casas[0]! / 60).toBeLessThan(10);
      expect(p.casas[1]! / 60).toBeLessThan(22);
      expect(p.lotes[1]! / 60).toBeLessThan(18);
      for (const e of p.esperas) if (e.de < 600) expect(e.dura).toBeLessThanOrEqual(30);
    }
  });

  it('comprar melhoria não atrasa o 5º lote', () => {
    const sem = partidasNovas(semMelhorias(perfil), true, 20);
    const quinto = (ps: readonly Partida[]) => meio(ps.map((p) => p.lotes[4] ?? Infinity));
    // Com folga: no perfil aplicado, hoje, comprar chega uns 5% depois. Equilíbrio a rever quando se mexer nos preços.
    expect(quinto(jogadas.slice(0, 20))).toBeLessThan(quinto(sem) * 1.1);
  }, ESPERA);

  it('a mesma semente dá a mesma partida', () => {
    const de = () => jogar({ regras, perfil, semente: 7, minutos: 5, comGalinhas: true });
    expect(de()).toEqual(de());
  });

  it('comprar e cuidar das galinhas não atrasa o 2º lote', () => {
    const sem = partidasNovas(perfil, false, 30, 20);
    const segundo = (ps: readonly Partida[]) => meio(ps.map((p) => p.lotes[1] ?? Infinity));
    expect(segundo(jogadas.slice(0, 30))).toBeLessThan(segundo(sem) * 1.1);
  }, ESPERA);
});

describe('cuidar das galinhas vale a pena, e plantar continua valendo', () => {
  it.each(CRIACOES)('$nome', (criacao) => {
    for (const perfil of PERFIS) {
      const { com, sem, parte } = compararCriacao(criacao, perfil);
      // Já descontados a comida e o tempo do dedo.
      expect(com).toBeGreaterThan(sem);
      // A horta segue sendo a maior parte.
      expect(parte).toBeGreaterThan(0.08);
      expect(parte).toBeLessThan(0.4);
    }
  }, ESPERA);
});

describe('cada cultura continua tendo o seu momento no começo', () => {
  it.each([
    ['começo, com 25 moedas', 'alface'],
    ['jogando, 1 lote, mão 2x2', 'cenoura'],
    ['jogando, 12 lotes, mão 3x3', 'milho'],
    ['entra 2 min, sai 10 min', 'milho'],
  ])('%s: %s', (nome, cultura) => {
    expect(comparar(SITUACOES.find((s) => s.nome === nome)!, regras).melhor).toBe(cultura);
  }, ESPERA);
});

describe('nunca preso no começo', () => {
  const novo = regras.estadoInicial(3, Date.UTC(2026, 0, 1));
  const soGalinha: Estado = {
    ...novo,
    moedas: 0,
    galinheiro: { arrumado: true, galinhas: [{ comeu: null }], ovosGuardados: 0 },
  };
  const quebras: readonly (readonly [string, Estado])[] = [
    ['sem moeda no primeiro minuto', { ...novo, moedas: 0 }],
    ['só com uma galinha com fome', soGalinha],
    ['gastou tudo no quarto', { ...soGalinha, quartos: [true, true, false, false] }],
    ['só com a caminhonete na estrada', { ...soGalinha, viagem: { saiuEm: 0 as TempoDeJogo, itens: { alface: 1 }, moedas: 6 } }],
    ['gastou tudo na casinha', { ...soGalinha, casa: 2 }],
  ];

  it.each(quebras)('%s: os dois perfis voltam a crescer até o lote inteiro', (_nome, inicio) => {
    for (const perfil of [DISTRAIDO, APLICADO]) {
      const p = jogar({ regras, perfil, semente: 3, minutos: 20, inicio, comGalinhas: true });
      expect(p.estado.quartos).toEqual([true, true, true, true]);
      expect(p.primeiroOvo).not.toBeNull();
    }
  }, ESPERA);
});
