import { describe, expect, it } from 'vitest';
import { PERFIS } from '../../robo/perfis';
import { LINHAS_GENTE, loteSozinho, lucro, partidasGente, partidasNovas } from '../../robo/tabela';

/** Os alvos de `docs/ETAPA-3.md`. Falhou depois de mexer em `src/dados/`? Rode `npm run robo`. */
const meio = (valores: number[]) => valores.sort((a, b) => a - b)[valores.length >> 1]!;

describe.each(PERFIS)('gente, perfil $nome', (perfil) => {
  it('contrata nos tempos do documento, e a mão rende pelo menos o dobro de um ajudante', () => {
    const partidas = partidasGente(perfil, 10, 32);
    for (const { nome, faixa, medir } of LINHAS_GENTE.filter((l) => l.faixa)) {
      const valor = meio(partidas.map(medir));
      expect(valor, nome).toBeGreaterThanOrEqual(faixa![0]);
      expect(valor, nome).toBeLessThanOrEqual(faixa![1]);
    }
    const mao = meio(partidasNovas(perfil, true, 10).map((p) => lucro(p, 10, 20)));
    expect(mao).toBeGreaterThanOrEqual(2 * loteSozinho('cenoura').porAjudante);
  }, 120_000);
});

it('um ajudante se paga em poucos minutos', () => {
  expect(loteSozinho('cenoura').pagaEm).toBeLessThan(10);
  // A alface rende pouco por viagem: guardando 80% do paiol fica em uns 18 minutos, guardando 50%, perto de 11.
  expect(loteSozinho('alface', 50).pagaEm).toBeLessThan(13);
});
