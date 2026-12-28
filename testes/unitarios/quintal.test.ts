import { describe, expect, it } from 'vitest';
import type { Acao, Estado } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const em = 1_800_000_000_000;
const faz = (e: Estado, ...acoes: Acao[]): Estado => acoes.reduce((s, a) => regras.aplicar(s, a).estado, e);

const fazenda = (): Estado =>
  faz(
    { ...regras.estadoInicial(7, em), moedas: 1_000_000, casa: 3, quartos: [true, true, true, true] } as Estado,
    { tipo: 'passarTempo', em },
    { tipo: 'comprarLote', em, lote: { x: -1, y: 0 } },
    { tipo: 'comprarLote', em, lote: { x: -1, y: -1 } },
  );

describe('quintal', () => {
  it('só cresce encostado na casa, um pedaço puxa o outro, e o preço sobe sempre', () => {
    const e = fazenda();
    expect(regras.podeQuintal(e, '-1,-1:1')).toBe(true);
    expect(regras.podeQuintal(e, '-1,-1:0')).toBe(false);
    expect(regras.podeQuintal(e, '-1,-1:0', ['-1,-1:1'])).toBe(true);
    const d = faz(e, { tipo: 'aumentarQuintal', em, quartos: ['-1,-1:1', '-1,-1:0'] });
    expect(d.sede!.quintal).toEqual(['-1,-1:1', '-1,-1:0']);
    // A tralha que havia ali vira sucata, então não custa mais que o preço.
    expect(e.moedas - d.moedas).toBeLessThanOrEqual(regras.precoDoQuintal(e, 2));
    expect(regras.precoDoQuintal(d, 1)).toBeGreaterThan(regras.precoDoQuintal(e, 1));
  });

  it('planta sai com a semente de volta, não se planta mais ali, e desfazer a compra devolve metade e a terra', () => {
    const alvos = [{ x: 0, y: 0 }];
    const plantada = faz(fazenda(), { tipo: 'limpar', em, alvos }, { tipo: 'preparar', em, alvos }, { tipo: 'plantar', em, alvos, cultura: 'milho' }, { tipo: 'criarSetor', em, setor: 'horta', quartos: ['0,0:0', '0,0:1'] });
    expect(plantada.lotes['0,0']!.quadrados[0]!.planta).not.toBeNull();
    const d = faz(plantada, { tipo: 'aumentarQuintal', em, quartos: ['0,0:0'] });
    expect(d.lotes['0,0']!.quadrados[0]).toMatchObject({ chao: 'limpo', planta: null });
    expect(d.campo!.setores[0]!.quartos).toEqual(['0,0:1']);
    expect(faz(d, { tipo: 'preparar', em, alvos }).lotes['0,0']!.quadrados[0]!.chao).toBe('limpo');
    const volta = faz(d, { tipo: 'tirarQuintal', em, quartos: ['0,0:0'] });
    expect(volta.moedas - d.moedas).toBe(regras.precoDoQuintal(plantada, 1) / 2);
    expect(faz(volta, { tipo: 'preparar', em, alvos }).lotes['0,0']!.quadrados[0]!.chao).toBe('preparado');
  });

  it('o paiol muda de lugar de graça, guarda a vaga dele e volta; o que está dentro não muda', () => {
    const e = faz(fazenda(), { tipo: 'aumentarQuintal', em, quartos: ['-1,-1:1'] });
    const canto = { x: -5, y: -11 };
    const d = faz(e, { tipo: 'mudarPredio', em, predio: 'paiol', canto });
    expect(d.sede!.predios.paiol).toEqual(canto);
    expect(d.moedas).toBe(e.moedas);
    expect(d.negocio).toBe(e.negocio);
    // Nada se constrói por cima, e fora da terra dele não vai.
    expect(regras.podeArvore(d, canto)).toBe(false);
    expect(regras.podePredio(d, 'paiol', { x: 100, y: 100 })).toBe(false);
    expect(regras.podePredio(d, 'alojamento', { x: -11, y: -11 })).toBe(false); // ainda não há alojamento
    expect(faz(d, { tipo: 'mudarPredio', em, predio: 'paiol', canto: null }).sede!.predios).toEqual({});
  });

  it('salva e reabre igual, e vale com o tempo parado', () => {
    const d = faz(fazenda(), { tipo: 'pausar', em }, { tipo: 'aumentarQuintal', em, quartos: ['-1,-1:1'] }, { tipo: 'mudarPredio', em, predio: 'paiol', canto: { x: -5, y: -11 } });
    const reaberto = desempacotar(JSON.parse(JSON.stringify(empacotar(d, em, FORMATO_ATUAL))), FORMATO_ATUAL);
    expect(reaberto.sede).toEqual(d.sede);
    expect(reaberto.sede!.predios.paiol).toBeDefined();
  });
});
