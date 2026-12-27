import { describe, expect, it, vi } from 'vitest';
import { chaveDoLote, repetir, type Evento } from '../../src/contratos';
import { COMECO, comecoFolgado, congelar, fazendaJogada, partida, regras } from './apoio';

describe('estado muda só por ação', () => {
  it('a mesma sequência dá sempre o mesmo estado, sem relógio e sem sorteio de fora', () => {
    const proibido = () => {
      throw new Error('as regras leram algo de fora');
    };
    const agora = vi.spyOn(Date, 'now').mockImplementation(proibido);
    const acaso = vi.spyOn(Math, 'random').mockImplementation(proibido);
    try {
      const uma = fazendaJogada();
      const outra = fazendaJogada();
      expect(outra).toEqual(uma);
      expect(uma).not.toEqual(repetir(regras, comecoFolgado(), partida(3000, 2)));
    } finally {
      agora.mockRestore();
      acaso.mockRestore();
    }
  });

  it('a partida de teste passa por todo tipo de evento que importa', () => {
    const vistos = new Set<Evento['tipo']>();
    let estado = comecoFolgado();
    for (const acao of partida(3000)) {
      const r = regras.aplicar(estado, acao);
      r.eventos.forEach((e) => vistos.add(e.tipo));
      estado = r.estado;
    }
    for (const tipo of ['limpou', 'preparou', 'plantou', 'regou', 'colheu', 'vendeu', 'comprouLote', 'comprouMelhoria', 'recusou'] as const) {
      expect(vistos, tipo).toContain(tipo);
    }
  });

  it('não mexe no estado recebido', () => {
    let estado = congelar(comecoFolgado());
    for (const acao of partida(500)) estado = congelar(regras.aplicar(estado, congelar(acao)).estado);
  });

  it('guarda só os lotes do jogador, e o que não mudou continua o mesmo objeto', () => {
    const inicio = regras.estadoInicial(1, COMECO);
    expect(Object.keys(inicio.lotes)).toEqual(['0,0']);
    regras.lote(inicio, { x: 9, y: 9 });
    const comDois = regras.aplicar({ ...inicio, moedas: regras.precoDoLote(inicio, { x: 1, y: 0 })! }, { tipo: 'comprarLote', em: COMECO, lote: { x: 1, y: 0 } }).estado;
    expect(Object.keys(comDois.lotes)).toEqual(['0,0', '1,0']);
    const { estado } = regras.aplicar(comDois, { tipo: 'limpar', em: COMECO, alvos: [{ x: 12, y: 0 }] });
    expect(estado.lotes['0,0']).toBe(comDois.lotes['0,0']);
    expect(estado.lotes['1,0']).not.toBe(comDois.lotes['1,0']);
  });

  it('planta cresce com o jogo fechado', () => {
    const alvos = [{ x: 0, y: 0 }];
    const estado = repetir(regras, regras.estadoInicial(1, COMECO), [
      { tipo: 'limpar', em: COMECO, alvos },
      { tipo: 'preparar', em: COMECO, alvos },
      { tipo: 'plantar', em: COMECO, alvos, cultura: 'alface' },
    ]);
    const cedo = regras.aplicar(estado, { tipo: 'colher', em: COMECO + 17_999, alvos });
    expect(cedo.eventos).toEqual([]);
    const depois = regras.aplicar(estado, { tipo: 'colher', em: COMECO + 86_400_000, alvos });
    expect(depois.eventos).toEqual([{ tipo: 'colheu', alvo: alvos[0], cultura: 'alface', quantidade: 1 }]);
  });

  it('o lote nasce sempre igual, e lotes diferentes são diferentes', () => {
    const inicio = regras.estadoInicial(1, COMECO);
    const longe = { x: 1_000_000, y: -1_000_000 };
    expect(regras.lote(inicio, longe)).toEqual(regras.lote(inicio, longe));
    expect(regras.lote(inicio, longe).quadrados).not.toEqual(regras.lote(inicio, { x: 0, y: 1 }).quadrados);
    expect(chaveDoLote(regras.lote(inicio, longe))).toBe('1000000,-1000000');
  });
});
