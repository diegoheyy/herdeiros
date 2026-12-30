import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ErroDeProgresso } from '../../src/contratos';
import { FORMATO_ATUAL } from '../../src/salvar';
import { deCodigo, paraCodigo } from '../../src/salvar/codigo';
import { desempacotar, empacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { COMECO, fazendaJogada } from './apoio';
import { FORMATO_V13_DE_MENTIRA } from './versao-de-mentira';

const ler = (arquivo: string) => JSON.parse(readFileSync(arquivo, 'utf8')) as ProgressoBruto;
const V1 = 'testes/progressos/v1-exemplo.json';

function motivo(fazer: () => unknown): string {
  try {
    fazer();
  } catch (erro) {
    return (erro as ErroDeProgresso).motivo;
  }
  return 'abriu';
}

describe('progresso salvo', () => {
  it.each(globSync('testes/progressos/*.json'))('%s abre na versão de hoje', (arquivo) => {
    const estado = desempacotar(ler(arquivo), FORMATO_ATUAL);
    expect(Object.values(estado.lotes).some((lote) => lote.dono)).toBe(true);
  });

  it('volta igual, passando por texto', () => {
    const estado = fazendaJogada();
    const texto = JSON.stringify(empacotar(estado, COMECO, FORMATO_ATUAL));
    expect(desempacotar(JSON.parse(texto), FORMATO_ATUAL)).toEqual(estado);
  });

  it('fazenda da versão 1 vira 3 sem perder nada: lote inteiro, casa maior e galinheiro por arrumar', () => {
    const antigo = ler(V1);
    expect(antigo.versao).toBe(1);
    const { quartos, casa, galinheiro, viagem, sede, totais, ...resto } = desempacotar(antigo, FORMATO_ATUAL);
    expect({ quartos, casa, galinheiro, viagem, sede, totais }).toEqual({
      totais: { desde: resto.relogio.ultimaHora, produzido: {}, vendido: {}, recebido: 0 },
      quartos: [true, true, true, true],
      casa: 3,
      galinheiro: { arrumado: false, galinhas: [], ovosGuardados: 0 },
      viagem: null,
      sede: { quintal: [], predios: {} },
    });
    const { lotes, ...cabecalho } = resto;
    expect(cabecalho).toEqual(antigo.cabecalho);
    // Regravado, cada lote sai igualzinho ao que estava no aparelho.
    const regravado = empacotar({ ...resto, quartos, casa, galinheiro, viagem }, COMECO, FORMATO_ATUAL);
    expect(regravado.versao).toBe(12);
    expect(regravado.lotes).toEqual(antigo.lotes);
    expect(Object.keys(lotes)).toEqual(Object.keys(antigo.lotes));
  });

  it('progresso da versão 1 abre numa versão 13 de mentira', () => {
    const antigo = ler(V1);
    const naHoje = desempacotar(antigo, FORMATO_ATUAL);
    const naV8 = desempacotar(antigo, FORMATO_V13_DE_MENTIRA);
    expect(naV8).toEqual(naHoje);
    const regravado = empacotar(naV8, COMECO, FORMATO_V13_DE_MENTIRA);
    expect(regravado).toMatchObject({ versao: 13, cabecalho: { cofre: { moedas: naHoje.moedas } } });
    expect(desempacotar(regravado, FORMATO_V13_DE_MENTIRA)).toEqual(naHoje);
  });

  it('confere quartos, casa, galinheiro e viagem da versão 2', () => {
    const bom = empacotar(fazendaJogada(), COMECO, FORMATO_ATUAL);
    const cabecalho = bom.cabecalho as Record<string, unknown>;
    const galinheiro = { arrumado: true, galinhas: [{}, { comeu: { racao: 'milho', quando: COMECO } }], ovosGuardados: 2 };
    const com = (mudou: Record<string, unknown>) => () => desempacotar({ ...bom, cabecalho: { ...cabecalho, ...mudou } }, FORMATO_ATUAL);
    const viagem = { saiuEm: COMECO, itens: { ovo: 2 }, moedas: 100 };
    expect(motivo(com({ galinheiro, viagem, cesto: { ovo: 3 } }))).toBe('abriu');
    for (const ruim of [
      { quartos: [true, true, true] },
      { quartos: [1, 0, 0, 0] },
      { casa: 0 },
      { casa: 0 }, { casa: 3.5 },
      { casa: undefined },
      { sementes: { ovo: 1 } },
      { galinheiro: undefined },
      { viagem: undefined },
      { viagem: { ...viagem, moedas: -1 } },
      { viagem: { ...viagem, itens: { abacaxi: 1 } } },
      { viagem: { ...viagem, saiuEm: null } },
      { galinheiro: { ...galinheiro, ovosGuardados: -1 } },
      { galinheiro: { ...galinheiro, galinhas: [{ comeu: { racao: 'cenoura', quando: 1 } }] } },
      { galinheiro: { ...galinheiro, galinhas: [{ comeu: { racao: 'milho' } }] } },
    ]) {
      expect(motivo(com(ruim)), JSON.stringify(ruim)).toBe('ilegivel');
    }
  });

  it('recusa versão mais nova e dados com defeito', () => {
    const bom = ler(V1);
    const cabecalho = bom.cabecalho as Record<string, unknown>;
    expect(motivo(() => desempacotar({ ...bom, versao: 99 }, FORMATO_ATUAL))).toBe('versaoMaisNova');
    for (const ruim of [
      null,
      'texto',
      {},
      { ...bom, formato: 'outro' },
      { ...bom, versao: 0 },
      { ...bom, cabecalho: null },
      { ...bom, cabecalho: { ...cabecalho, moedas: -1 } },
      { ...bom, cabecalho: { ...cabecalho, moedas: 1.5 } },
      { ...bom, cabecalho: { ...cabecalho, cesto: { abacaxi: 1 } } },
      { ...bom, lotes: { 'a,b': bom.lotes['0,0'] } },
      { ...bom, lotes: { '0,0': { dono: true, tipos: [{ chao: 'mato' }], mapa: [0] } } },
      { ...bom, lotes: { '0,0': { dono: true, tipos: [{ chao: 'lava' }], mapa: Array(144).fill(0) } } },
    ]) {
      expect(motivo(() => desempacotar(ruim, FORMATO_ATUAL)), JSON.stringify(ruim)?.slice(0, 80)).toBe('ilegivel');
    }
  });
});

describe('código de texto', () => {
  it('vai e volta, mesmo quebrado em linhas', async () => {
    const dados = empacotar(fazendaJogada(), COMECO, FORMATO_ATUAL);
    const codigo = await paraCodigo(dados);
    expect(codigo).toMatch(/^HERDEIROS1\.[A-Za-z0-9_-]+$/);
    expect(codigo.length).toBeLessThan(JSON.stringify(dados).length / 2);
    expect(await deCodigo(`  ${codigo.replace(/(.{60})/g, '$1\r\n')}\n`)).toEqual(dados);
  });

  it('recusa código cortado, alterado ou de outra coisa', async () => {
    const codigo = await paraCodigo(empacotar(fazendaJogada(), COMECO, FORMATO_ATUAL));
    const meio = Math.floor(codigo.length / 2);
    const trocado = codigo.slice(0, meio) + (codigo[meio] === 'A' ? 'B' : 'A') + codigo.slice(meio + 1);
    for (const ruim of ['', 'oi', codigo.slice(0, -10), codigo.slice(0, meio), trocado]) {
      await expect(deCodigo(ruim)).rejects.toMatchObject({ motivo: 'codigoInvalido' });
    }
  });
});
