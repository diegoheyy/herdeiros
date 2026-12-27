import { beforeAll, describe, expect, it } from 'vitest';
import { PERFIS, type Perfil } from '../../robo/perfis';
import type { Partida } from '../../robo/robo';
import { LINHAS_ETAPA2, partidasEtapa2 } from '../../robo/tabela';

/**
 * Os tempos de `docs/ETAPA-2.md`, contados da casa com varanda. Falhou depois de mexer em
 * `src/dados/`? Rode `npm run robo` e veja a tabela.
 */
const meio = (valores: number[]) => valores.sort((a, b) => a - b)[valores.length >> 1]!;

describe.each(PERFIS)('Etapa 2, perfil $nome', (perfil: Perfil) => {
  let jogadas: Partida[];
  beforeAll(() => {
    jogadas = partidasEtapa2(perfil);
  }, 300_000); // são partidas de mais de duas horas de jogo

  it.each(LINHAS_ETAPA2.filter((l) => l.faixa))('$nome: $alvo', ({ faixa, medir }) => {
    const valor = meio(jogadas.map(medir));
    expect(valor).toBeGreaterThanOrEqual(faixa![0]);
    expect(valor).toBeLessThanOrEqual(faixa![1]);
  });
});
