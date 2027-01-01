import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { criarJogo, type Mudanca } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { congelar } from './apoio';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true, etapa7: true });
const guardado = desempacotar(JSON.parse(readFileSync('testes/progressos/v12-exemplo.json', 'utf8')) as ProgressoBruto, FORMATO_ATUAL);
/** Com as metas já na parede: elas nascem na primeira fatia, e aí o tamanho delas depende de quando. */
const salvo = congelar(regras.aplicar(guardado, { tipo: 'passarTempo', em: guardado.relogio.ultimaHora }).estado);
const HORA = 3_600_000;
const SEGUNDOS = 30_000;

describe('a volta em fatias', () => {
  it.each([2, 40])('%i horas fora: a mesma fazenda de uma vez, e um aviso só', async (horas) => {
    const em = salvo.relogio.ultimaHora + horas * HORA;
    const inteira = regras.aplicar(salvo, { tipo: 'passarTempo', em });
    const jogo = criarJogo(regras, salvo);
    const avisos: Mudanca[] = [];
    jogo.aoMudar((m) => avisos.push(m));
    const partes: number[] = [];
    await jogo.passarAosPoucos(em, async (p) => void partes.push(p));
    expect(jogo.estado).toEqual(inteira.estado);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]!.antes).toBe(salvo);
    expect(partes.length).toBeGreaterThan(5);
    expect(partes).toEqual([...partes].sort((a, b) => a - b));
    // O que importa contar chega igual: nível, moeda, fama.
    const conta = (eventos: Mudanca['eventos'], tipo: string) => eventos.filter((e) => e.tipo === tipo).length;
    for (const tipo of ['caminhoneteVoltou', 'subiuDeNivel', 'pedidoPago']) expect(conta(avisos[0]!.eventos, tipo)).toBe(conta(inteira.eventos, tipo));
  }, SEGUNDOS);

  it('pouco tempo fora ou em pausa não se divide; ação no meio espera a conta acabar', async () => {
    expect(regras.emFatias(salvo, salvo.relogio.ultimaHora + 60_000)).toBeNull();
    const em = salvo.relogio.ultimaHora + HORA;
    expect(regras.emFatias({ ...salvo, relogio: { ...salvo.relogio, pausadoEm: 0 as never } }, em)).toBeNull();
    const jogo = criarJogo(regras, salvo);
    const voltando = jogo.passarAosPoucos(em, async () => {});
    jogo.executar({ tipo: 'pausar', em });
    expect(jogo.estado.relogio.pausadoEm).toBeDefined();
    const pausado = jogo.estado;
    await voltando;
    expect(jogo.estado).toBe(pausado);
  }, SEGUNDOS);
});
