import { describe, expect, it } from 'vitest';
import { CULTURAS, FERRAMENTAS, MELHORIAS, type Estado, type Evento, type Regras } from '../../src/contratos';
import { ganhoDaMelhoria, quantosNoCesto, tempoDaCultura } from '../../src/tela/contas';
import { DICAS, aprendidas, escolherDica, type Momento } from '../../src/tela/dicas';
import { duracao, faltam, moedas, numero } from '../../src/tela/textos';
import { fazendaInteira, COMECO, congelar, regras } from './apoio';

const inicio = congelar(fazendaInteira());
const com = (mais: Partial<Estado>): Estado => congelar({ ...inicio, ...mais });

describe('textos', () => {
  it('número inteiro até 9 algarismos, e curto depois, sem nunca aumentar', () => {
    expect(numero(0)).toBe('0');
    expect(numero(123_456_789)).toBe('123.456.789');
    expect(numero(999_999_999)).toBe('999.999.999');
    expect(numero(1_239_999_999)).toBe('1,23 bi');
    expect(numero(999_999_999_999)).toBe('999,99 bi');
    expect(numero(5e15)).toBe('5 qua');
  });

  it('singular e plural', () => {
    expect(moedas(1)).toBe('1 moeda');
    expect(faltam(1)).toBe('Falta 1 moeda');
    expect(faltam(40)).toBe('Faltam 40 moedas');
  });

  it('tempo arredonda para cima', () => {
    expect(duracao(0)).toBe('1 s');
    expect(duracao(19_001)).toBe('20 s');
    expect(duracao(60_000)).toBe('1 min');
    expect(duracao(90_000)).toBe('1 min 30 s');
    expect(duracao(3_600_000)).toBe('1 h');
    expect(duracao(3_600_001 + 59_000)).toBe('1 h 1 min');
  });
});

describe('contas feitas pelas regras', () => {
  it('valor do cesto é o que a venda paga', () => {
    const cheio = com({ cesto: { alface: 3, milho: 2 } });
    const saiu = regras.aplicar(cheio, { tipo: 'vender', em: COMECO }).estado;
    const vendido = regras.aplicar(saiu, { tipo: 'passarTempo', em: COMECO + 9000 }).estado;
    expect(quantosNoCesto(cheio.cesto)).toBe(5);
    expect(regras.valorDoCesto(cheio)).toBe(vendido.moedas - cheio.moedas);
    expect(regras.valorDoCesto(inicio)).toBe(0);
  });

  it('tempo da cultura', () => {
    expect(CULTURAS.map((c) => tempoDaCultura(regras, c))).toEqual([17_000, 60_000, 300_000]);
  });

  it('diz o que se ganha, e quantos níveis faltam quando o próximo não muda nada', () => {
    expect(ganhoDaMelhoria(regras, inicio, 'cesto')).toBe('Cabem 47, em vez de 27');
    expect(ganhoDaMelhoria(regras, inicio, 'mao')).toBe('Colhe 2 x 2 de uma vez');
    const deDoisEmDois: Regras = { ...regras, alcance: (e) => 1 + Math.floor(e.melhorias.mao / 2) };
    expect(ganhoDaMelhoria(deDoisEmDois, inicio, 'mao')).toBe('Pega 2 x 2 de uma vez, em 2 níveis');
    expect(ganhoDaMelhoria(regras, com({ melhorias: { mao: 0, cesto: 0, regador: 1 } }), 'regador')).toBe('Rega 3 x 3 de uma vez');
  });

  it('nomeia o que cresce quando é uma ferramenta só, ou duas', () => {
    const cresce = (...quais: string[]): Regras => ({ ...regras, tamanhoDoCesto: () => 12, alcance: (e, f) => (quais.includes(f) ? 1 + e.melhorias.mao : 1) });
    expect(ganhoDaMelhoria(cresce('semente'), inicio, 'mao')).toBe('Planta 2 x 2 de uma vez');
    expect(ganhoDaMelhoria(cresce('foice', 'enxada'), inicio, 'mao')).toBe('Limpa e prepara 2 x 2 de uma vez');
  });

  it('melhoria que não aparece nos números ainda diz alguma coisa', () => {
    const paradas: Regras = { ...regras, alcance: () => 1, tamanhoDoCesto: () => 12 };
    for (const m of MELHORIAS) expect(ganhoDaMelhoria(paradas, inicio, m).length).toBeGreaterThan(10);
  });
});

describe('dicas', () => {
  const nada: Momento = {
    ferramenta: 'livre', temMato: false, limpos: 0, jaLimpou: 0, temCanteiroVazio: false, temPlantaSeca: false,
    temPronta: false, noCesto: 0, cestoCheio: false, podeComprarLote: false, podeMelhorar: false, comDedo: true, temOvo: false, podeComprarPedaco: false, podeAumentarCasa: false,
  };
  const qual = (m: Partial<Momento>, feitas: string[] = []) => escolherDica({ ...nada, ...m }, new Set(feitas))?.id ?? null;

  it('cada momento pede a sua, e o que já foi feito não volta', () => {
    expect(qual({})).toBeNull();
    expect(qual({ temMato: true })).toBe('tocar');
    expect(qual({ temMato: true, jaLimpou: 1 })).toBe('foice');
    expect(qual({ temMato: true, jaLimpou: 1 }, ['foice'])).toBeNull();
    expect(qual({ temMato: true, limpos: 6, jaLimpou: 6 })).toBe('enxada');
    expect(qual({ temMato: true, temPronta: true })).toBe('cesto');
    expect(qual({ noCesto: 3 })).toBe('vender');
  });

  it('não manda pegar a ferramenta que já está na mão', () => {
    for (const ferramenta of FERRAMENTAS) {
      const dica = escolherDica({ ...nada, ferramenta, limpos: 9, temCanteiroVazio: true, temPlantaSeca: true, temPronta: true }, new Set());
      if (ferramenta !== 'livre') expect(dica?.alvo).not.toBe(ferramenta);
    }
  });

  it('não há ordem obrigatória: quem vende sem regar não é cobrado pelo passo anterior', () => {
    const feitas = aprendidas([{ tipo: 'caminhoneteSaiu', itens: { alface: 1 }, moedas: 5 }], 'livre');
    expect(feitas).toEqual(['vender']);
    expect(qual({ noCesto: 0 }, feitas)).toBeNull();
  });

  it('toda dica cabe em duas linhas de celular e pode ser aprendida', () => {
    const alvo = { x: 0, y: 0 };
    const eventos: Evento[] = [
      { tipo: 'limpou', alvo, tralha: null, moedas: 0 }, { tipo: 'preparou', alvo }, { tipo: 'plantou', alvo, cultura: 'alface', custo: 2 },
      { tipo: 'regou', alvo }, { tipo: 'colheu', alvo, cultura: 'alface', quantidade: 1 }, { tipo: 'caminhoneteSaiu', itens: {}, moedas: 1 },
      { tipo: 'comprouLote', lote: alvo, custo: 1 }, { tipo: 'comprouMelhoria', melhoria: 'mao', nivel: 1, custo: 1 },
      { tipo: 'recolheuOvos', quantidade: 1 }, { tipo: 'comprouQuarto', quarto: 1, custo: 1 }, { tipo: 'melhorouCasa', nivel: 2, custo: 1 },
    ];
    const aprende = new Set(aprendidas(eventos, 'foice'));
    for (const d of DICAS) {
      expect(d.texto.length, d.id).toBeLessThanOrEqual(64);
      expect(d.soAviso || aprende.has(d.id), d.id).toBe(true);
    }
  });
});
