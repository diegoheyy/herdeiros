import { describe, expect, it } from 'vitest';
import { tempoDeJogo, type Acao, type Estado } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true });
const COMECO = 1_800_000_000_000;
const HORA = 3_600_000;
const faz = (estado: Estado, ...acoes: Acao[]): Estado => acoes.reduce((e, a) => regras.aplicar(e, a).estado, estado);

/** Uma alface plantada há um segundo. */
function plantada(): Estado {
  const alvos = [{ x: 0, y: 0 }];
  return faz(
    { ...regras.estadoInicial(7, COMECO), moedas: 100 },
    { tipo: 'limpar', em: COMECO, alvos },
    { tipo: 'preparar', em: COMECO, alvos },
    { tipo: 'plantar', em: COMECO, alvos, cultura: 'alface' },
    { tipo: 'passarTempo', em: COMECO + 1000 },
  );
}

const planta = (e: Estado) => e.lotes['0,0']!.quadrados[0]!.planta!;
const falta = (e: Estado, em: number) => regras.prontaEm(planta(e)) - tempoDeJogo(e.relogio, em);

describe('pausa', () => {
  it('o relógio para: nada cresce, e o que se tenta não passa', () => {
    const e = faz(plantada(), { tipo: 'pausar', em: COMECO + 1000 });
    const antes = falta(e, COMECO + 1000);
    expect(falta(e, COMECO + 30 * 24 * HORA)).toBe(antes);
    const r = regras.aplicar(e, { tipo: 'colher', em: COMECO + HORA, alvos: [{ x: 0, y: 0 }] });
    expect(r.estado).toBe(e);
    expect(r.eventos).toEqual([{ tipo: 'recusou', acao: 'colher', motivo: 'pausado' }]);
    expect(regras.aplicar(e, { tipo: 'passarTempo', em: COMECO + HORA }).estado).toBe(e);
  });

  it('ao continuar, o tempo parado não conta, com o relógio do aparelho para a frente ou para trás', () => {
    for (const depois of [COMECO + 40 * HORA, COMECO - 40 * HORA]) {
      const parado = faz(plantada(), { tipo: 'pausar', em: COMECO + 1000 });
      const e = faz(parado, { tipo: 'continuar', em: depois });
      expect(falta(e, depois)).toBe(falta(parado, COMECO + 1000));
      expect(falta(e, depois + 2000)).toBe(falta(parado, COMECO + 1000) - 2000);
    }
  });

  it('continua em pausa depois de salvo e reaberto', () => {
    const e = faz(plantada(), { tipo: 'pausar', em: COMECO + 1000 });
    const reaberto = desempacotar(JSON.parse(JSON.stringify(empacotar(e, COMECO + 1000, FORMATO_ATUAL))), FORMATO_ATUAL);
    expect(reaberto.relogio).toEqual(e.relogio);
    expect(falta(reaberto, COMECO + 90 * HORA)).toBe(falta(e, COMECO + 1000));
  });
});
