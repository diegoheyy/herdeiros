import { describe, expect, it } from 'vitest';
import { criarJogo, tempoDeJogo, type Acao } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { CANTEIRO, TOTAL_DE_PASSOS, andar, passo } from '../../src/tela/passos';

const regras = criarRegras({ gerarLote });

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
      const alvos = gesto.ferramenta === 'foice' ? CANTEIRO : gesto.quadrados;
      const tipo = { foice: 'limpar', enxada: 'preparar', semente: 'plantar', regador: 'regar', cesto: 'colher' }[gesto.ferramenta as 'foice'] as 'limpar';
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

describe('o tutorial nunca prende', () => {
  const tudo = Array.from({ length: 36 }, (_, i) => ({ x: i % 6, y: Math.floor(i / 6) }));
  const longeDoCanteiro = tudo.filter((q) => q.y >= 3);

  /** Quem planta fora do canteiro até acabar o dinheiro, como o Diego fez. */
  function gastouTudoLonge() {
    const jogo = criarJogo(regras, regras.estadoInicial(1, 0));
    let em = 1;
    const fazer = (acao: object) => jogo.executar({ em: (em += 10), ...acao } as Acao);
    fazer({ tipo: 'limpar', alvos: tudo });
    fazer({ tipo: 'preparar', alvos: tudo });
    fazer({ tipo: 'plantar', alvos: longeDoCanteiro, cultura: 'alface' });
    fazer({ tipo: 'plantar', alvos: tudo.filter((q) => q.y < 2), cultura: 'alface' });
    return { jogo, em, fazer };
  }

  it('gastando tudo fora do canteiro, o passo anda para a espera e depois para a colheita', () => {
    const { jogo, em } = gastouTudoLonge();
    expect(jogo.estado.moedas).toBeLessThan(regras.precoDaSemente('alface'));
    const logo = tempoDeJogo(jogo.estado.relogio, em);
    const n = andar(regras, jogo.estado, logo, 2);
    expect(n).toBeGreaterThanOrEqual(3);
    const depois = tempoDeJogo(jogo.estado.relogio, em + 600_000);
    expect(andar(regras, jogo.estado, depois, 2)).toBe(4);
    const { gesto } = passo(regras, jogo.estado, depois, 4);
    expect(gesto.tipo).toBe('arrastar');
  });

  it('esperando, o passo diz até quando', () => {
    const { jogo, em, fazer } = gastouTudoLonge();
    fazer({ tipo: 'regar', alvos: tudo });
    const agora = tempoDeJogo(jogo.estado.relogio, em + 20);
    const { texto, gesto } = passo(regras, jogo.estado, agora, andar(regras, jogo.estado, agora, 2));
    expect(texto).toBe('Espere crescer');
    expect(gesto.tipo === 'esperar' && gesto.ate > agora).toBe(true);
  });

  it('em qualquer passo de partida, quem já colheu é mandado vender', () => {
    const { jogo, em, fazer } = gastouTudoLonge();
    jogo.executar({ tipo: 'colher', em: em + 600_000, alvos: tudo });
    void fazer;
    const agora = tempoDeJogo(jogo.estado.relogio, em + 600_000);
    for (let n = 0; n <= 5; n++) expect(andar(regras, jogo.estado, agora, n)).toBe(5);
  });
});
