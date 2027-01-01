import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Acao, ChaveQuarto, Estado, Setor } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar } from '../../src/salvar/formato';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const BRUTO = JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')) as { salvoEm: number };
const em = BRUTO.salvoEm;
const faz = (e: Estado, ...acoes: Acao[]): Estado => acoes.reduce((s, a) => regras.aplicar(s, a).estado, e);

/** A fazenda do Diego como ficou: uma área para cada pedaço que alguém cuidava. */
function baguncada(): Estado {
  const e = faz(desempacotar(BRUTO as never, FORMATO_ATUAL), { tipo: 'pausar', em });
  const setores: Setor[] = [];
  const ajudantes = e.gente!.ajudantes.map((a) => {
    if (a.funcao !== 'plantar' && a.funcao !== 'colher') return a;
    const chave = [...a.area].sort().join();
    let s = setores.find((v) => [...v.quartos].sort().join() === chave);
    if (!s) setores.push((s = { id: setores.length + 1, tipo: 'horta', nome: '', cor: 0, quartos: a.area, cultura: a.cultura }));
    return { ...a, setor: s.id };
  });
  return { ...e, campo: { ...e.campo!, setores }, gente: { ...e.gente!, ajudantes } };
}
const chao = (e: Estado) => new Set(e.campo!.setores.flatMap((s) => s.quartos));
const funcoes = (e: Estado) => e.gente!.ajudantes.map((a) => a.funcao);
const repetidos = (e: Estado) => e.campo!.setores.flatMap((s) => s.quartos).length - chao(e).size;

describe('reorganizar', () => {
  it('arrumar tira as repetidas, cobre o mesmo chão, e toda área fica com alguém', () => {
    const antes = baguncada();
    expect(antes.campo!.setores.length).toBeGreaterThan(12);
    expect(repetidos(antes)).toBeGreaterThan(20);
    const d = faz(antes, { tipo: 'arrumarSetores', em });
    expect(repetidos(d)).toBe(0);
    expect(chao(d)).toEqual(chao(antes));
    expect(d.campo!.setores.length).toBeLessThan(antes.campo!.setores.length);
    // Quem estava parado também ganha serviço; os outros seguem com o seu.
    funcoes(antes).forEach((f, i) => (f === null ? expect(funcoes(d)[i]).not.toBeNull() : expect(funcoes(d)[i]).toBe(f)));
    for (const s of d.campo!.setores) expect(d.gente!.ajudantes.some((a) => a.setor === s.id)).toBe(true);
    for (const a of d.gente!.ajudantes) if (a.setor !== undefined) expect(a.area).toEqual(d.campo!.setores.find((s) => s.id === a.setor)!.quartos);
    expect(d.lotes).toBe(antes.lotes);
  });

  it('apagar todas não para ninguém: cada um segue no mesmo chão', () => {
    const antes = baguncada();
    const d = faz(antes, { tipo: 'apagarSetores', em });
    expect(d.campo!.setores).toEqual([]);
    d.gente!.ajudantes.forEach((a, i) => {
      const { setor: _, ...igual } = antes.gente!.ajudantes[i]!;
      expect(a).toEqual(igual);
    });
  });

  it('parar todos solta quem é da terra, e repartir devolve o serviço nas áreas novas', () => {
    const antes = baguncada();
    const nova: ChaveQuarto[] = ['0,0:0', '0,0:1', '0,0:2', '0,0:3'];
    const parado = faz(antes, { tipo: 'apagarSetores', em }, { tipo: 'pararTodos', em });
    expect(funcoes(parado).filter((f) => f !== null)).toEqual(['galinhas', 'vender']);
    const d = faz(parado, { tipo: 'criarSetor', em, setor: 'horta', quartos: nova, cultura: 'milho' }, { tipo: 'criarSetor', em, setor: 'horta', quartos: ['1,0:0'], cultura: 'alface' }, { tipo: 'repartirPessoas', em });
    expect(funcoes(d)).not.toContain(null);
    // Fica com mais gente a que dá mais serviço: a alface, menor, se colhe muito mais vezes que o milho.
    const n = (id: number) => d.gente!.ajudantes.filter((a) => a.setor === id).length;
    expect(n(1)).toBeGreaterThan(0);
    expect(n(2)).toBeGreaterThan(n(1) / 4);
  });

  it('limpar a terra tira só as plantas dali e devolve a semente', () => {
    const antes = baguncada();
    const quartos: ChaveQuarto[] = ['0,0:0'];
    const previa = regras.previaDaLimpeza(antes, quartos);
    expect(previa.plantas).toBeGreaterThan(0);
    const d = faz(antes, { tipo: 'arrancarPlantas', em, quartos });
    expect(d.moedas - antes.moedas).toBe(previa.moedas);
    expect(regras.previaDaLimpeza(d, quartos).plantas).toBe(0);
    expect(d.lotes['1,0']).toBe(antes.lotes['1,0']);
    expect(d.lotes['0,0']!.quadrados.filter((q) => q.chao === 'preparado').length).toBe(antes.lotes['0,0']!.quadrados.filter((q) => q.chao === 'preparado').length);
  });

  it('juntar leva chão e pessoas, e mandar uma pessoa mantém o serviço dela', () => {
    const antes = baguncada();
    const [a, b] = antes.campo!.setores as [Setor, Setor];
    const d = faz(antes, { tipo: 'juntarSetores', em, setor: a.id, com: b.id });
    expect(d.campo!.setores.some((s) => s.id === b.id)).toBe(false);
    const junto = d.campo!.setores.find((s) => s.id === a.id)!;
    expect(new Set(junto.quartos)).toEqual(new Set([...a.quartos, ...b.quartos]));
    antes.gente!.ajudantes.forEach((x, i) => {
      if (x.setor === b.id) expect(d.gente!.ajudantes[i]!.setor).toBe(a.id);
    });
    const quem = d.gente!.ajudantes.findIndex((x) => x.setor === a.id);
    const outro = d.campo!.setores.at(-1)!;
    const m = faz(d, { tipo: 'mandarParaSetor', em, ajudante: quem, setor: outro.id });
    expect(m.gente!.ajudantes[quem]).toMatchObject({ setor: outro.id, funcao: d.gente!.ajudantes[quem]!.funcao, area: outro.quartos });
  });
});
