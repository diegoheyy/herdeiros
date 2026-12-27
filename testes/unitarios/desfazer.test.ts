import { describe, expect, it } from 'vitest';
import { GESTOS_GUARDADOS, criarJogo, tempoDeJogo, type Estado, type Mudanca } from '../../src/contratos';
import { fazendaInteira, COMECO, comecoFolgado, congelar, partida, regras } from './apoio';

const em = COMECO + 1000;
const q = (n: number) => Array.from({ length: n }, (_, x) => ({ x, y: 0 }));
/** Tudo menos a hora. */
const fazenda = ({ relogio: _, ...resto }: Estado) => resto;

describe('desfazer', () => {
  it('volta a varrida inteira, e não um quadrado', () => {
    const jogo = criarJogo(regras, comecoFolgado());
    const antes = jogo.estado;
    expect(jogo.podeDesfazer).toBe(false);
    expect(jogo.desfazer(em)).toBe(false);

    jogo.comecarGesto();
    for (const alvo of q(8)) jogo.executar({ tipo: 'limpar', em, alvos: [alvo] });
    expect(jogo.estado.lotes['0,0']!.quadrados.slice(0, 8).every((x) => x.chao === 'limpo')).toBe(true);
    expect(jogo.podeDesfazer).toBe(true);
    expect(jogo.desfazer(em)).toBe(true);
    expect(fazenda(jogo.estado)).toEqual(fazenda(antes));
    expect(jogo.podeDesfazer).toBe(false);
  });

  it('compra, melhoria e venda voltam, uma de cada vez, com moedas e cesto', () => {
    const jogo = criarJogo(regras, { ...comecoFolgado(), cesto: { milho: 3 } });
    const passos = [fazenda(jogo.estado)];
    for (const acao of [
      { tipo: 'vender', em },
      { tipo: 'comprarLote', em, lote: { x: 1, y: 0 } },
      { tipo: 'comprarMelhoria', em, melhoria: 'mao' },
    ] as const) {
      jogo.comecarGesto();
      jogo.executar(acao);
      passos.push(fazenda(jogo.estado));
    }
    for (const passo of passos.slice(0, -1).reverse()) {
      jogo.desfazer(em);
      expect(fazenda(jogo.estado)).toEqual(passo);
    }
    expect(jogo.estado.lotes['1,0']).toBeUndefined();
  });

  it('o relógio não volta: o que estava plantado antes continua crescendo', () => {
    const jogo = criarJogo(regras, comecoFolgado());
    for (const tipo of ['limpar', 'preparar'] as const) jogo.executar({ tipo, em, alvos: q(2) });
    jogo.executar({ tipo: 'plantar', em, cultura: 'alface', alvos: q(1) });
    const fase = (quando: number) => regras.faseDaPlanta(jogo.estado.lotes['0,0']!.quadrados[0]!.planta!, tempoDeJogo(jogo.estado.relogio, quando));
    jogo.comecarGesto();
    jogo.executar({ tipo: 'plantar', em: em + 5000, cultura: 'alface', alvos: q(2) });
    jogo.desfazer(em + 60_000);
    expect(jogo.estado.lotes['0,0']!.quadrados[1]!.planta).toBeNull();
    expect(jogo.estado.relogio.ultimaHora).toBe(em + 60_000);
    expect(fase(em + 60_000)).toBe(3);
  });

  it('com o relógio do aparelho atrasado no meio, o tempo do jogo não anda para trás', () => {
    const jogo = criarJogo(regras, comecoFolgado());
    jogo.comecarGesto();
    jogo.executar({ tipo: 'limpar', em: em + 90_000, alvos: q(1) });
    const tempo = tempoDeJogo(jogo.estado.relogio, em + 90_000);
    jogo.desfazer(em);
    expect(tempoDeJogo(jogo.estado.relogio, em)).toBe(tempo);
  });

  it('guarda só os últimos, e o mais antigo sai sem avisar', () => {
    const jogo = criarJogo(regras, comecoFolgado());
    for (let x = 0; x < GESTOS_GUARDADOS + 2; x++) {
      jogo.comecarGesto();
      jogo.executar({ tipo: 'limpar', em, alvos: [{ x, y: 0 }] });
    }
    let voltas = 0;
    while (jogo.desfazer(em)) voltas++;
    expect(voltas).toBe(10);
    expect(jogo.estado.lotes['0,0']!.quadrados.map((x) => x.chao).filter((c) => c === 'limpo')).toHaveLength(2);
  });

  it('gesto que não mudou nada não ocupa lugar: nem a recusa, nem a hora que passou', () => {
    const jogo = criarJogo(regras, fazendaInteira());
    jogo.comecarGesto();
    jogo.executar({ tipo: 'vender', em });
    jogo.executar({ tipo: 'passarTempo', em: em + 1 });
    jogo.comecarGesto();
    jogo.executar({ tipo: 'colher', em, alvos: q(5) });
    expect(jogo.podeDesfazer).toBe(false);
  });

  it('quem ouve recebe a volta com o antes e o depois, sem eventos', () => {
    const jogo = criarJogo(regras, comecoFolgado());
    const vistas: Mudanca[] = [];
    jogo.aoMudar((m) => vistas.push(m));
    jogo.comecarGesto();
    jogo.executar({ tipo: 'limpar', em, alvos: q(1) });
    jogo.desfazer(em);
    expect(vistas.map((m) => m.acao.tipo)).toEqual(['limpar', 'desfazer']);
    expect(vistas[1]).toMatchObject({ antes: vistas[0]!.estado, estado: jogo.estado, eventos: [] });
    expect(() => jogo.desfazer(NaN)).toThrow('sem hora');
  });

  it('o que vem de um gesto ainda em curso, depois de desfazer, é um gesto novo', () => {
    const jogo = criarJogo(regras, comecoFolgado());
    for (const x of [0, 1]) {
      jogo.comecarGesto();
      jogo.executar({ tipo: 'limpar', em, alvos: [{ x, y: 0 }] });
    }
    jogo.desfazer(em);
    jogo.executar({ tipo: 'limpar', em, alvos: [{ x: 5, y: 0 }] });
    jogo.desfazer(em);
    const limpos = jogo.estado.lotes['0,0']!.quadrados.flatMap((x, i) => (x.chao === 'limpo' ? [i] : []));
    expect(limpos).toEqual([0]);
  });

  it('o que chega com o tempo não vira gesto, mesmo depois de um gesto que não fez nada', () => {
    // Como a moeda da viagem: chega na primeira ação depois da hora, qualquer que seja.
    const chega = (e: Estado, quando: number) => (quando >= em + 7000 && e.relogio.ultimaHora < em + 7000 ? { ...e, moedas: e.moedas + 5 } : e);
    const jogo = criarJogo({ aplicar: (e, a) => regras.aplicar(chega(e, a.em), a) }, comecoFolgado());
    jogo.comecarGesto();
    jogo.executar({ tipo: 'limpar', em, alvos: q(1) });
    jogo.comecarGesto();
    jogo.executar({ tipo: 'regar', em, alvos: q(3) });
    jogo.executar({ tipo: 'regar', em: em + 8000, alvos: q(3) }); // de carona num gesto que não fez nada
    jogo.executar({ tipo: 'passarTempo', em: em + 8500 });
    jogo.desfazer(em + 9000);
    expect(jogo.estado.lotes['0,0']!.quadrados[0]!.chao).toBe('mato');
    expect(jogo.podeDesfazer).toBe(false);
  });

  it('campo que ainda não existe no estado também volta', () => {
    const aplicar = (estado: Estado) => ({ estado: { ...estado, pomar: 2 } as Estado, eventos: [] });
    const jogo = criarJogo({ aplicar: (e, a) => (a.tipo === 'passarTempo' ? { estado: e, eventos: [] } : aplicar(e)) }, congelar(comecoFolgado()));
    jogo.comecarGesto();
    jogo.executar({ tipo: 'vender', em });
    expect(jogo.podeDesfazer).toBe(true);
    jogo.desfazer(em);
    expect('pomar' in jogo.estado).toBe(false);
  });

  it('numa partida qualquer, desfazer dá sempre a fazenda de antes do gesto', () => {
    const jogo = criarJogo(regras, congelar(comecoFolgado()));
    const pilha: Estado[] = [];
    let fim = COMECO;
    for (const acao of partida(1500, 7)) {
      fim = acao.em;
      const inteiro = jogo.estado;
      const antes = fazenda(inteiro);
      jogo.comecarGesto();
      jogo.executar(acao);
      const mudou = Object.entries(fazenda(jogo.estado)).some(([k, v]) => v !== antes[k as keyof typeof antes]);
      if (mudou) pilha.push(inteiro);
    }
    for (let i = 0; i < GESTOS_GUARDADOS; i++) {
      expect(jogo.desfazer(fim)).toBe(true);
      // O relógio não volta: a viagem que já tinha acabado entrega a moeda.
      const volta = regras.aplicar({ ...pilha.at(-1 - i)!, relogio: jogo.estado.relogio }, { tipo: 'passarTempo', em: fim }).estado;
      expect(fazenda(jogo.estado)).toEqual(fazenda(volta));
    }
    expect(jogo.podeDesfazer).toBe(false);
  });
});
