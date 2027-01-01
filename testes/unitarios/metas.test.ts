import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { METAS_POR_VEZ, PRODUTOS, lotesDoJogador, type Acao, type Estado, type Evento, type Meta } from '../../src/contratos';
import { LOTES_PARA_AS_METAS, MINUTOS_DA_MEDIDA, PREMIO_DA_META } from '../../src/dados';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { congelar } from './apoio';

const BASE = { gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true };
const regras = criarRegras({ ...BASE, etapa7: true });
const salvo = congelar(desempacotar(JSON.parse(readFileSync('testes/progressos/v12-exemplo.json', 'utf8')) as ProgressoBruto, FORMATO_ATUAL));
const em = salvo.relogio.ultimaHora;
const aplicar = (e: Estado, acao: object, quando = em): { estado: Estado; eventos: readonly Evento[] } => regras.aplicar(e, { em: quando, ...acao } as Acao);
const inicio = congelar(aplicar(salvo, { tipo: 'passarTempo' }).estado);
const motivo = (eventos: readonly Evento[]) => eventos.flatMap((e) => (e.tipo === 'recusou' ? [e.motivo] : []))[0];
/** A fazenda com a meta deste lugar trocada por uma que já se pode cumprir à mão. */
const com = (meta: Partial<Meta>, lugar = 0, e = inicio): Estado => ({ ...e, metas: { ...e.metas!, ativas: e.metas!.ativas.with(lugar, { ...e.metas!.ativas[lugar]!, ...meta }) } });
const comTotal = (e: Estado, recebido: number): Estado => ({ ...e, totais: { ...e.totais!, recebido: e.totais!.recebido + recebido } });

describe('metas da fazenda', () => {
  it('três de uma vez, sempre as mesmas, só com a etapa ligada e a fazenda no tamanho', () => {
    const { metas, feitas } = regras.metas(inicio)!;
    expect(metas).toHaveLength(METAS_POR_VEZ);
    expect(feitas).toBe(0);
    expect(new Set(metas.map((m) => `${m.meta.tipo}${m.meta.produto}`)).size).toBe(METAS_POR_VEZ);
    for (const { meta, pronta } of metas) {
      expect(pronta).toBe(false);
      expect(Number.isInteger(meta.alvo) && meta.alvo >= 1 && Number.isInteger(meta.moedas) && meta.moedas >= 1).toBe(true);
      if (meta.produto) expect(PRODUTOS).toContain(meta.produto);
    }
    expect(aplicar(salvo, { tipo: 'passarTempo' }).estado.metas).toEqual(inicio.metas);
    expect(criarRegras(BASE).aplicar(salvo, { tipo: 'passarTempo', em } as Acao).estado.metas).toBeUndefined();
    const poucos = lotesDoJogador(salvo).slice(0, LOTES_PARA_AS_METAS - 1).map((l) => `${l.x},${l.y}`);
    const pequena = { ...salvo, lotes: Object.fromEntries(Object.entries(salvo.lotes).map(([k, l]) => [k, poucos.includes(k) ? l : { ...l, dono: false }])) };
    expect(regras.metas(aplicar(pequena, { tipo: 'passarTempo' }).estado)).toBeNull();
  });

  it('cumprida avisa uma vez, paga ao tocar, conta a bandeirinha e põe outra no lugar', () => {
    const e = com({ tipo: 'lotes', alvo: 1, base: lotesDoJogador(inicio).length, moedas: 500 });
    delete (e.metas!.ativas[0] as { produto?: unknown }).produto;
    const { numero } = e.metas!.ativas[0]!;
    expect(motivo(aplicar(e, { tipo: 'receberMeta', numero }).eventos)).toBe('metaNaoCumprida');
    const lote = Array.from({ length: 400 }, (_, i) => ({ x: (i % 20) - 10, y: Math.floor(i / 20) - 10 })).find((l) => regras.precoDoLote(e, l) !== null)!;
    const comprou = aplicar({ ...e, moedas: 50_000_000 }, { tipo: 'comprarLote', lote });
    expect(comprou.eventos.filter((x) => x.tipo === 'metaPronta')).toEqual([{ tipo: 'metaPronta', numero }]);
    expect(aplicar(comprou.estado, { tipo: 'passarTempo' }).eventos.some((x) => x.tipo === 'metaPronta' && x.numero === numero)).toBe(false);
    expect(motivo(aplicar(comprou.estado, { tipo: 'trocarMeta', numero }).eventos)).toBe('metaPronta');
    const recebeu = aplicar(comprou.estado, { tipo: 'receberMeta', numero });
    expect(recebeu.estado.moedas).toBe(comprou.estado.moedas + 500);
    expect(recebeu.estado.metas!.feitas).toBe(1);
    expect(recebeu.estado.metas!.ativas[0]!.numero).toBe(METAS_POR_VEZ);
    expect(motivo(aplicar(recebeu.estado, { tipo: 'receberMeta', numero }).eventos)).toBe('semMeta');
  });

  it('trocar dá outra do mesmo tamanho, sem prêmio', () => {
    const antes = inicio.metas!.ativas[2]!;
    const { estado } = aplicar(inicio, { tipo: 'trocarMeta', numero: antes.numero });
    expect(estado.metas!.ativas[2]!.tipo).not.toBe(antes.tipo);
    expect(estado.metas!.feitas).toBe(0);
    expect(estado.moedas).toBe(inicio.moedas);
  });

  it('a meta nova segue o ritmo da fazenda, e uma noite parada não a derruba de vez', () => {
    const depois = em + MINUTOS_DA_MEDIDA * 60_000;
    const { numero } = inicio.metas!.ativas[1]!;
    const { ritmo } = inicio.metas!;
    const parada = aplicar({ ...inicio, gente: { ...inicio.gente!, ajudantes: [] } }, { tipo: 'trocarMeta', numero }, depois).estado.metas!;
    expect(parada.ritmo).toBeGreaterThanOrEqual(Math.floor(ritmo / 2));
    const rica = aplicar(comTotal(inicio, ritmo * 10 * MINUTOS_DA_MEDIDA), { tipo: 'trocarMeta', numero }, depois).estado.metas!;
    expect(rica.ritmo).toBeGreaterThanOrEqual(ritmo * 10);
    expect(rica.ativas[1]!.moedas).toBeGreaterThan(inicio.metas!.ativas[1]!.moedas * 5);
  });

  it('o prêmio é pequeno perto do que a fazenda rende', () => {
    const { ritmo, ativas } = inicio.metas!;
    expect(ativas[0]!.moedas).toBeLessThanOrEqual(ritmo * PREMIO_DA_META.curta * 1.1);
    expect(ativas[2]!.moedas).toBeLessThanOrEqual(ritmo * PREMIO_DA_META.longa * 1.1);
  });

  it('salva e abre igual; meta estragada não passa', () => {
    const bruto = JSON.parse(JSON.stringify(empacotar(inicio, em, FORMATO_ATUAL))) as ProgressoBruto & { cabecalho: { metas: { ativas: unknown[] } } };
    expect(desempacotar(bruto, FORMATO_ATUAL).metas).toEqual(inicio.metas);
    bruto.cabecalho.metas.ativas.pop();
    expect(() => desempacotar(bruto, FORMATO_ATUAL)).toThrow();
  });
});
