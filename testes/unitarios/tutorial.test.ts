import { describe, expect, it } from 'vitest';
import { criarJogo, tempoDeJogo, type Acao } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { CANTEIRO, TOTAL_DE_PASSOS, andar, passo } from '../../src/tela/passos';

const regras = criarRegras({ gerarLote, comecoNovo: true });

/** Faz exatamente o que a mãozinha mostra, como quem nunca viu o jogo. */
function seguir(semente: number) {
  let em = 1000;
  const jogo = criarJogo(regras, regras.estadoInicial(semente, em));
  const agora = () => tempoDeJogo(jogo.estado.relogio, em);
  let n = 0;
  const vistos = new Set<number>();
  for (let vez = 0; vez < 60 && n < TOTAL_DE_PASSOS; vez++) {
    vistos.add(n);
    const { gesto } = passo(regras, jogo.estado, agora(), n);
    em += 1000;
    const acoes: Acao[] = [];
    if (gesto.tipo === 'arrastar') {
      const alvos = gesto.ferramenta === 'pano' ? CANTEIRO : gesto.quadrados;
      const tipo = { pano: 'limpar', enxada: 'preparar', semente: 'plantar', regador: 'regar', cesto: 'colher' }[gesto.ferramenta as 'pano'] as 'limpar';
      acoes.push({ tipo, em, alvos, cultura: 'alface' } as Acao);
    } else if (gesto.tipo === 'vender') acoes.push({ tipo: 'vender', em });
    else if (gesto.tipo === 'tocar') {
      acoes.push(gesto.coisa === 'galinheiro' ? { tipo: 'arrumarGalinheiro', em } : { tipo: 'alimentar', em, galinha: 0, racao: 'alface' });
    } else em += 20_000;
    for (const acao of acoes) jogo.executar(acao);
    n = andar(regras, jogo.estado, agora(), n);
  }
  return { jogo, n, vistos, agora, em };
}

describe('mini tutorial', () => {
  it('só seguindo a mãozinha se vende a primeira colheita e se alimenta a galinha, e o ovo sai', () => {
    for (const semente of [1, 2, 99]) {
      const { jogo, n, vistos, em } = seguir(semente);
      expect(n).toBe(TOTAL_DE_PASSOS);
      expect([...vistos]).toEqual([0, 1, 2, 3, 4, 5, 6]);
      expect(jogo.estado.moedas).toBeGreaterThan(18);
      expect(regras.ovosNoNinho(jogo.estado, tempoDeJogo(jogo.estado.relogio, em + 120_000))).toBe(1);
    }
  });

  it('um desfazer que tira o que o passo precisa volta um passo', () => {
    const jogo = criarJogo(regras, regras.estadoInicial(1, 0));
    jogo.comecarGesto();
    jogo.executar({ tipo: 'limpar', em: 1, alvos: CANTEIRO });
    const agora = tempoDeJogo(jogo.estado.relogio, 1);
    expect(andar(regras, jogo.estado, agora, 0)).toBe(1);
    jogo.desfazer(2);
    expect(andar(regras, jogo.estado, agora, 1)).toBe(0);
  });
});
