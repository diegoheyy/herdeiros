import { describe, expect, it } from 'vitest';
import {
  CULTURAS,
  LOTE_DA_SEDE,
  comLote,
  comoTempoDeJogo,
  criarJogo,
  repetir,
  sortear,
  tempoDeJogo,
  type Acao,
  type EnderecoQuadrado,
  type Estado,
  type IdCultura,
  type Planta,
  type Quadrado,
} from '../../src/contratos';
import {
  DADOS_DAS_CULTURAS,
  HORAS_ACEITAS_FORA,
  MOEDAS_NO_COMECO,
  NIVEIS_DA_MAO,
  SUCATA,
  VIZINHA_DA,
} from '../../src/dados';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';
import { fazendaInteira, COMECO, congelar, partida } from './apoio';

const regras = criarRegras({ gerarLote });
const inicio = fazendaInteira();
const HORA = 3_600_000;
const TERRA: Quadrado = { chao: 'preparado', tralha: null, planta: null };
const A: EnderecoQuadrado = { x: 0, y: 0 };

/** Fazenda com o primeiro lote inteiro preparado, com `planta` em todos os quadrados se for dada. */
function preparada(mudar: Partial<Estado> = {}, planta: Planta | null = null): Estado {
  const lote = regras.lote(inicio, A);
  return comLote({ ...inicio, ...mudar }, { ...lote, quadrados: lote.quadrados.map(() => ({ ...TERRA, planta })) });
}

const planta = (cultura: IdCultura, regadaDepois: number | null = null): Planta => ({
  cultura,
  plantadaEm: comoTempoDeJogo(COMECO),
  regadaEm: regadaDepois === null ? null : comoTempoDeJogo(COMECO + regadaDepois),
});
const ms = (cultura: IdCultura) => DADOS_DAS_CULTURAS[cultura].segundos * 1000;
const noQuadrado = (estado: Estado, { x, y }: EnderecoQuadrado) => estado.lotes['0,0']!.quadrados[y * 12 + x]!;

describe('trabalho na terra', () => {
  it('vai do mato à venda', () => {
    const alvos = [A];
    const jogo = criarJogo(regras, inicio);
    const tipos = [
      ...jogo.executar({ tipo: 'limpar', em: COMECO, alvos }),
      ...jogo.executar({ tipo: 'preparar', em: COMECO, alvos }),
      ...jogo.executar({ tipo: 'plantar', em: COMECO, alvos, cultura: 'alface' }),
      ...jogo.executar({ tipo: 'colher', em: COMECO + ms('alface') - 1, alvos }),
      ...jogo.executar({ tipo: 'colher', em: COMECO + ms('alface'), alvos }),
      ...jogo.executar({ tipo: 'vender', em: COMECO + ms('alface') }),
      ...jogo.executar({ tipo: 'passarTempo', em: COMECO + ms('alface') + 8000 }),
    ].map((e) => e.tipo);
    expect(tipos).toEqual(['limpou', 'preparou', 'plantou', 'colheu', 'caminhoneteSaiu', 'caminhoneteVoltou']);
    const { semente, venda } = DADOS_DAS_CULTURAS.alface;
    expect(jogo.estado.moedas).toBeGreaterThanOrEqual(MOEDAS_NO_COMECO + venda - semente);
    expect(noQuadrado(jogo.estado, A)).toEqual(TERRA);
  });

  it('mato e tralha saem numa limpeza só, e a tralha rende sucata', () => {
    const lote = regras.lote(inicio, A);
    const estado = comLote(inicio, { ...lote, quadrados: lote.quadrados.with(0, { chao: 'mato', tralha: { tipo: 'pneu' }, planta: null }) });
    const r = regras.aplicar(estado, { tipo: 'limpar', em: COMECO, alvos: [A] });
    expect(noQuadrado(r.estado, A)).toEqual({ chao: 'limpo', tralha: null, planta: null });
    expect(r.eventos).toEqual([{ tipo: 'limpou', alvo: A, tralha: 'pneu', moedas: SUCATA.pneu }]);
    expect(r.estado.moedas).toBe(MOEDAS_NO_COMECO + SUCATA.pneu);
  });

  it('plantar gasta primeiro a semente ganha, depois cobra, e avisa uma vez quando falta moeda', () => {
    const alvos = [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 }));
    const r = regras.aplicar(preparada({ moedas: 5, sementes: { alface: 1 } }), { tipo: 'plantar', em: COMECO, alvos, cultura: 'alface' });
    expect(r.eventos.map((e) => (e.tipo === 'plantou' ? e.custo : e.tipo))).toEqual([0, 2, 2, 'recusou']);
    expect(r.estado.moedas).toBe(1);
  });

  it('alvo repetido na mesma ação conta uma vez só', () => {
    const r = regras.aplicar(preparada({ moedas: 100 }), { tipo: 'plantar', em: COMECO, alvos: [A, A, A], cultura: 'alface' });
    expect(r.eventos).toHaveLength(1);
    expect(r.estado.moedas).toBe(98);
  });

  it('a colheita para no cesto cheio, e o que sobrou continua na terra', () => {
    const cheio = preparada({}, planta('alface'));
    const alvos = Array.from({ length: 144 }, (_, i) => ({ x: i % 12, y: Math.floor(i / 12) }));
    const r = regras.aplicar(cheio, { tipo: 'colher', em: COMECO + HORA, alvos });
    const cabe = regras.tamanhoDoCesto(cheio);
    expect(r.estado.cesto.alface).toBe(cabe);
    expect(r.eventos.filter((e) => e.tipo === 'recusou')).toEqual([{ tipo: 'recusou', acao: 'colher', motivo: 'cestoCheio' }]);
    expect(r.estado.lotes['0,0']!.quadrados.filter((q) => q.planta)).toHaveLength(144 - cabe);
  });

  it('planta nunca morre', () => {
    const r = regras.aplicar(preparada({}, planta('milho')), { tipo: 'colher', em: COMECO + 365 * 24 * HORA, alvos: [A] });
    expect(r.eventos[0]?.tipo).toBe('colheu');
  });
});

describe('beirada, sede e lote dos outros', () => {
  const limpar = (alvos: EnderecoQuadrado[]) => regras.aplicar(inicio, { tipo: 'limpar', em: COMECO, alvos });

  it('mão grande na beirada não reclama do pedaço que caiu no vizinho', () => {
    expect(limpar([{ x: 11, y: 3 }, { x: 12, y: 3 }]).eventos.map((e) => e.tipo)).toEqual(['limpou']);
  });

  it('trabalhar só em lote que não é seu avisa', () => {
    const r = limpar([{ x: 12, y: 3 }]);
    expect(r.eventos).toEqual([{ tipo: 'recusou', acao: 'limpar', motivo: 'loteDeOutro' }]);
    expect(r.estado.lotes).toBe(inicio.lotes);
  });

  it('na sede não se planta nem se compra', () => {
    expect(limpar([{ x: 3, y: -3 }]).eventos).toEqual([]);
    expect(regras.precoDoLote(inicio, LOTE_DA_SEDE)).toBeNull();
    const r = regras.aplicar({ ...inicio, moedas: 1e9 }, { tipo: 'comprarLote', em: COMECO, lote: LOTE_DA_SEDE });
    expect(r.eventos).toEqual([{ tipo: 'recusou', acao: 'comprarLote', motivo: 'loteJaComprado' }]);
    // Ela também não serve de vizinha: o lote atrás da casa só abre por outro lado.
    expect(regras.precoDoLote(inicio, { x: 0, y: -2 })).toBeNull();
  });
});

describe('compras', () => {
  it('o lote sobe de preço sempre, e cada vez menos em proporção', () => {
    let estado: Estado = { ...inicio, moedas: 1e12 };
    const precos: number[] = [];
    for (let x = 1; x <= 60; x++) {
      precos.push(regras.precoDoLote(estado, { x, y: 0 })!);
      estado = regras.aplicar(estado, { tipo: 'comprarLote', em: COMECO, lote: { x, y: 0 } }).estado;
    }
    for (let i = 1; i < precos.length; i++) expect(precos[i]!).toBeGreaterThan(precos[i - 1]!);
    expect(precos[1]! / precos[0]!).toBeGreaterThan(2);
    expect(precos[59]! / precos[58]!).toBeLessThan(1.1);
    expect(precos.every(Number.isInteger)).toBe(true);
    expect(estado.moedas).toBe(1e12 - precos.reduce((a, b) => a + b));
  });

  it('todo nível de toda melhoria muda alguma coisa, até o máximo', () => {
    const FERRAMENTAS_QUE_MUDAM = ['foice', 'enxada', 'semente', 'regador', 'cesto'] as const;
    for (const melhoria of ['mao', 'cesto', 'regador'] as const) {
      let estado: Estado = { ...inicio, moedas: 1e9 };
      let antes = 0;
      let preco: number | null;
      while ((preco = regras.precoDaMelhoria(estado, melhoria)) !== null) {
        const efeito = (e: Estado) =>
          regras.tamanhoDoCesto(e) + FERRAMENTAS_QUE_MUDAM.reduce((soma, f) => soma + regras.alcance(e, f), 0);
        expect(preco).toBeGreaterThan(antes);
        antes = preco;
        const novo = regras.aplicar(estado, { tipo: 'comprarMelhoria', em: COMECO, melhoria }).estado;
        expect(novo.moedas).toBe(estado.moedas - preco);
        expect(efeito(novo)).toBeGreaterThan(efeito(estado));
        estado = novo;
      }
      const r = regras.aplicar(estado, { tipo: 'comprarMelhoria', em: COMECO, melhoria });
      expect(r.eventos).toEqual([{ tipo: 'recusou', acao: 'comprarMelhoria', motivo: 'melhoriaNoMaximo' }]);
    }
    expect(regras.alcance({ ...inicio, melhorias: { mao: NIVEIS_DA_MAO.length, cesto: 0, regador: 0 } }, 'livre')).toBe(1);
  });
});

describe('crescimento', () => {
  it.each(CULTURAS)('%s: a fase só sobe, a tela e a colheita concordam, com e sem rega', (cultura) => {
    for (const rega of [null, 0, ms(cultura) * 0.4, ms(cultura) - 1]) {
      const pe = planta(cultura, rega);
      const pronta = regras.prontaEm(pe);
      let fase = 0;
      for (let t = 0; t <= ms(cultura); t += 250) {
        const agora = comoTempoDeJogo(COMECO + t);
        const nova = regras.faseDaPlanta(pe, agora);
        expect(nova).toBeGreaterThanOrEqual(fase);
        expect(nova === 3).toBe(agora >= pronta);
        fase = nova;
      }
      expect(fase).toBe(3);
    }
  });

  it('regar adianta, quanto antes melhor, uma vez por planta; quem não rega não perde nada', () => {
    const semRegar = regras.prontaEm(planta('milho'));
    expect(semRegar).toBe(COMECO + ms('milho'));
    expect(regras.prontaEm(planta('milho', 0))).toBeLessThan(regras.prontaEm(planta('milho', 60_000)));
    expect(regras.prontaEm(planta('milho', 60_000))).toBeLessThan(semRegar);

    const estado = preparada({}, planta('milho'));
    const regar = (e: Estado, depois: number) => regras.aplicar(e, { tipo: 'regar', em: COMECO + depois, alvos: [A] });
    const uma = regar(estado, 1000);
    expect(uma.eventos).toEqual([{ tipo: 'regou', alvo: A }]);
    expect(regras.estaMolhada(noQuadrado(uma.estado, A).planta!, comoTempoDeJogo(COMECO + 2000))).toBe(true);
    expect(regar(uma.estado, 5000).eventos).toEqual([]);
    expect(regar(estado, HORA).eventos).toEqual([]);
  });
});

describe('relógio', () => {
  const plantado = preparada({}, planta('milho'));
  const passar = (estado: Estado, em: number) => regras.aplicar(estado, { tipo: 'passarTempo', em }).estado;
  const agora = (estado: Estado) => tempoDeJogo(estado.relogio, estado.relogio.ultimaHora);

  it('voltar o relógio não trava o crescimento nem mata a planta', () => {
    const voltou = passar(passar(plantado, COMECO + 60_000), COMECO - 24 * HORA);
    expect(agora(voltou)).toBe(COMECO + 60_000);
    expect(agora(passar(voltou, COMECO - 24 * HORA + ms('milho') - 60_000))).toBe(COMECO + ms('milho'));
  });

  it('adiantar o relógio um ano vale no máximo umas horas, e consertar não prende ninguém', () => {
    const adiantou = passar(plantado, COMECO + 365 * 24 * HORA);
    expect(agora(adiantou)).toBe(COMECO + HORAS_ACEITAS_FORA * HORA);
    const consertou = passar(adiantou, COMECO + 60_000);
    expect(agora(consertou)).toBe(agora(adiantou));
    expect(agora(passar(consertou, COMECO + 120_000))).toBe(agora(adiantou) + 60_000);
  });

  it('quem viajou ou ficou uma semana fora colhe tudo', () => {
    const volta = COMECO + 7 * 24 * HORA;
    const r = regras.aplicar(plantado, { tipo: 'colher', em: volta, alvos: [A] });
    expect(r.eventos[0]?.tipo).toBe('colheu');
    // E o que plantar agora cresce no tempo certo.
    const { estado } = regras.aplicar({ ...r.estado, moedas: 100 }, { tipo: 'plantar', em: volta, alvos: [A], cultura: 'alface' });
    expect(regras.prontaEm(noQuadrado(estado, A).planta!) - agora(estado)).toBe(ms('alface'));
  });

  it('salva e abre igual depois de um relógio adiantado', () => {
    const adiantou = passar(plantado, COMECO + 365 * 24 * HORA);
    expect(adiantou.relogio.ajuste).toBeLessThan(0);
    const salvo = JSON.parse(JSON.stringify(empacotar(adiantou, COMECO, FORMATO_ATUAL)));
    expect(desempacotar(salvo, FORMATO_ATUAL)).toEqual(adiantou);
  });

  it('o limite é bem maior que a cultura mais lenta', () => {
    const maisLenta = Math.max(...CULTURAS.map(ms));
    expect(HORAS_ACEITAS_FORA * HORA).toBeGreaterThan(maisLenta * 10);
  });

  it('o tempo de jogo nunca volta, com o relógio do aparelho pulando para todo lado', () => {
    let estado = inicio;
    for (let i = 0; i < 2000; i++) {
      const novo = passar(estado, COMECO + Math.round((sortear(5, i) - 0.5) * 1000 * HORA));
      expect(agora(novo)).toBeGreaterThanOrEqual(agora(estado));
      estado = novo;
    }
  });
});

describe('vizinha', () => {
  it('ajuda só quem ficou sem moeda, semente, planta e cesto', () => {
    const passar = (estado: Estado) => regras.aplicar(estado, { tipo: 'passarTempo', em: COMECO });
    const zerada = preparada({ moedas: 1 });
    const r = passar(zerada);
    expect(r.eventos).toEqual([{ tipo: 'vizinhaAjudou', ...VIZINHA_DA }]);
    expect(r.estado.sementes).toEqual({ [VIZINHA_DA.cultura]: VIZINHA_DA.quantidade });
    expect(passar(r.estado).eventos).toEqual([]);
    expect(passar({ ...zerada, moedas: 2 }).eventos).toEqual([]);
    expect(passar({ ...zerada, cesto: { alface: 1 } }).eventos).toEqual([]);
    expect(passar(preparada({ moedas: 0 }, planta('milho'))).eventos).toEqual([]);
  });

  it('gastar tudo num lote e colher o que a vizinha deu tira do aperto', () => {
    const preco = regras.precoDoLote(inicio, { x: 1, y: 0 })!;
    const quebrado = regras.aplicar(preparada({ moedas: preco }), { tipo: 'comprarLote', em: COMECO, lote: { x: 1, y: 0 } });
    expect(quebrado.eventos.map((e) => e.tipo)).toEqual(['comprouLote', 'vizinhaAjudou']);
    const alvos = Array.from({ length: VIZINHA_DA.quantidade }, (_, x) => ({ x, y: 0 }));
    const fim = repetir(regras, quebrado.estado, [
      { tipo: 'plantar', em: COMECO, alvos, cultura: 'alface' },
      { tipo: 'colher', em: COMECO + ms('alface'), alvos },
      { tipo: 'vender', em: COMECO + ms('alface') },
      { tipo: 'passarTempo', em: COMECO + ms('alface') + 8000 },
    ]);
    expect(fim.moedas).toBe(VIZINHA_DA.quantidade * DADOS_DAS_CULTURAS.alface.venda);
  });
});

describe('partida qualquer', () => {
  /** Os números que nunca podem quebrar, seja o que for que o jogador faça. */
  function conferir(estado: Estado) {
    expect(Number.isInteger(estado.moedas) && estado.moedas >= 0).toBe(true);
    const noCesto = Object.values(estado.cesto).reduce((a, b) => a + b, 0);
    expect(noCesto).toBeLessThanOrEqual(regras.tamanhoDoCesto(estado));
    for (const n of [...Object.values(estado.cesto), ...Object.values(estado.sementes)]) expect(n).toBeGreaterThanOrEqual(0);
    for (const lote of Object.values(estado.lotes)) {
      expect(lote.quadrados).toHaveLength(144);
      for (const q of lote.quadrados) {
        if (q.planta) expect(q.chao).toBe('preparado');
        if (q.tralha) expect(q.chao).not.toBe('preparado');
      }
    }
  }

  it('é sempre igual, não mexe no estado recebido e mantém tudo no lugar', () => {
    for (const semente of [1, 2, 3]) {
      const acoes: Acao[] = partida(1500, semente);
      let estado = congelar(fazendaInteira(semente));
      acoes.forEach((acao, i) => {
        estado = congelar(regras.aplicar(estado, congelar(acao)).estado);
        if (i % 50 === 0) conferir(estado);
      });
      conferir(estado);
      expect(repetir(regras, fazendaInteira(semente), acoes)).toEqual(estado);
    }
  });

  it('lote que não mudou continua o mesmo objeto', () => {
    const dois = regras.aplicar({ ...inicio, moedas: 1000 }, { tipo: 'comprarLote', em: COMECO, lote: { x: 1, y: 0 } }).estado;
    const { estado } = regras.aplicar(dois, { tipo: 'limpar', em: COMECO, alvos: [{ x: 12, y: 0 }, { x: 13, y: 0 }] });
    expect(estado.lotes['0,0']).toBe(dois.lotes['0,0']);
    expect(estado.lotes['1,0']).not.toBe(dois.lotes['1,0']);
    expect(Object.keys(dois.lotes)).toEqual(['0,0', '1,0']);
  });
});
