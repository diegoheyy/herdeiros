import { describe, expect, it } from 'vitest';
import type { Setor } from '../../src/contratos';
import { readFileSync } from 'node:fs';
import { dePe, ocupadosDoQuintal } from '../../src/mundo/arrumacao';
import { VAGA } from '../../src/mundo/viagem';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar } from '../../src/salvar/formato';
import { FAIXA_DA_ESTRADA, bate, caixaDe, faixas, moverFrota, rotaAte, tratorNaVaga, vagaDoTrator, vagas, type Caixa, type DaFrota } from '../../src/mundo/tratores';

// O lote (1, 0) fica abaixo da estrada da caminhonete; a rua desce por x = 18.
const setor: Setor = { id: 1, tipo: 'horta', nome: '', cor: 0, quartos: ['1,1:0'], cultura: 'alface' };
const rua = Array.from({ length: 15 }, (_, i) => `18,${i - 1}`);

/** Como na fazenda do Diego: ruas de um quadrado, a oeste e ao sul, com um trecho de dois. */
const linha = (x0: number, y0: number, x1: number, y1: number): string[] => {
  const t: string[] = [];
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) t.push(`${x},${y}`);
  return t;
};
const ruas = [...new Set([...linha(18, -1, 18, 20), ...linha(19, -1, 19, 8), ...linha(-18, 8, 30, 8), ...linha(-18, -1, -18, 20), ...linha(-18, 20, 30, 20), ...linha(-6, 8, -6, 13)])];
const areas: Setor[] = [
  { ...setor, id: 1, quartos: ['1,1:0', '1,1:1'] },
  { ...setor, id: 2, quartos: ['-2,0:0', '-2,0:1', '-2,0:2'] },
  { ...setor, id: 3, quartos: ['-1,1:0', '-1,1:1'] },
];

/** A frota de `n` tratores, repartidos pelas áreas como o campo faz. */
function frota(n: number, qual: (i: number) => Setor = (i) => areas[i % areas.length]!) {
  const tratores = Array.from({ length: n }, (_, i) => tratorNaVaga(i));
  return (temServico: (i: number) => boolean): DaFrota[] =>
    tratores.map((t, i) => {
      const meu = qual(i);
      const colegas = tratores.map((_, j) => j).filter((j) => qual(j).id === meu.id);
      return { t, vaga: vagaDoTrator(i), nivel: 2, temServico: temServico(i), setor: meu, faixa: faixas(meu, colegas.indexOf(i), colegas.length) };
    });
}

/** Anda `segundos`, conferindo a cada passo que nenhum par se sobrepõe e que ninguém salta. */
function correr(f: ReturnType<typeof frota>, segundos: number, temServico: (i: number) => boolean, chegou?: Set<number>): void {
  for (let s = 0; s < segundos; s += 0.05) {
    const antes = f(temServico).map((m) => m.t.lugar);
    moverFrota(f(temServico), 0.05, { estradas: ruas, paradas: [], passando: [] });
    const todos = f(temServico);
    todos.forEach(({ t }, i) => {
      expect(Math.hypot(t.lugar.x - antes[i]!.x, t.lugar.y - antes[i]!.y)).toBeLessThan(0.3);
      if (t.onde === 'servico') chegou?.add(i);
      for (let j = i + 1; j < todos.length; j++) {
        const o = todos[j]!.t;
        if (bate(caixaDe(t.lugar, t.anda), caixaDe(o.lugar, o.anda))) throw new Error(`${i} (${t.onde} ${JSON.stringify(t.lugar)}) em cima de ${j} (${o.onde} ${JSON.stringify(o.lugar)}) aos ${s.toFixed(2)} s`);
      }
    });
  }
}

describe('trator na rua', () => {
  it('o caminho só usa estrada, e sem rua que chegue não há caminho', () => {
    const rota = rotaAte(rua, setor)!;
    expect(rota.length).toBeGreaterThan(10);
    for (const p of rota) expect(p.y < 0 || Math.floor(p.x) === 18).toBe(true);
    for (let i = 1; i < rota.length; i++) expect(Math.abs(rota[i]!.x - rota[i - 1]!.x) + Math.abs(rota[i]!.y - rota[i - 1]!.y)).toBe(1);
    expect(rotaAte(rua.slice(4), setor)).toBeNull();
  });

  it('vai da vaga até a área, trabalha, e volta quando acaba', () => {
    const f = frota(1);
    const sim = () => true;
    correr(f, 20, sim);
    expect(f(sim)[0]!.t.onde).toBe('servico');
    correr(f, 3, () => false);
    expect(f(sim)[0]!.t.onde).toBe('servico'); // intervalo entre tarefas não manda para casa
    correr(f, 30, () => false);
    expect(f(sim)[0]!.t).toMatchObject({ onde: 'vaga', lugar: vagaDoTrator(0) });
  });

  it('na mesma área, cada um tem o seu pedaço', () => {
    const [a, b] = [faixas(areas[0]!, 0, 2), faixas(areas[0]!, 1, 2)];
    expect(a.length).toBeGreaterThan(0);
    for (const p of a) for (const q of b) expect(Math.abs(p.x - q.x) >= 2.6 || Math.abs(p.y - q.y) >= 1.36).toBe(true);
  });

  it('as vagas não se sobrepõem e a faixa passa livre por baixo delas', () => {
    // Com o pátio livre, e com ele tomado pelo que uma fazenda antiga tinha ali.
    for (const tomado of [false, true]) {
      const lugares = vagas(8, (c) => tomado && c.x < 18);
      expect(lugares.some((p) => p.x < 18)).toBe(!tomado);
      const v = lugares.map((p) => caixaDe(p, { x: 1, y: 0 }));
      v.forEach((c, i) => {
        expect(c.y + c.my).toBeLessThan(FAIXA_DA_ESTRADA - 0.68);
        for (const d of v.slice(i + 1)) expect(bate(c, d)).toBe(false);
      });
    }
  });

  it('rua que chega pelo lado do quintal também leva à área, dando a volta nas construções', () => {
    const area: Pick<Setor, 'quartos'> = { quartos: ['2,-1:0'] };
    const rota = rotaAte(Array.from({ length: 6 }, (_, k) => `${18 + k},-7`), area)!;
    expect(rota).not.toBeNull();
    const doQuintal = rota.map((p) => `${Math.floor(p.x)},${Math.floor(p.y) + 12}`);
    expect(doQuintal.filter((q) => dePe().has(q))).toEqual([]);
  });

  for (const n of [2, 3, 8]) {
    it(`${n} tratores: ninguém em cima de ninguém, todos chegam e todos voltam`, () => {
      const f = frota(n);
      const chegou = new Set<number>();
      correr(f, 150, () => true, chegou);
      expect(chegou.size).toBe(n);
      // Uns param e outros seguem, várias vezes: é quando se cruzam.
      for (let volta = 0; volta < 6; volta++) correr(f, 25, (i) => (i + volta) % 2 === 0);
      correr(f, 200, () => false);
      expect(f(() => false).map((m) => [m.t.onde, m.t.lugar])).toEqual(Array.from({ length: n }, (_, i) => ['vaga', vagaDoTrator(i)]));
    }, 60_000);
  }

  it('oito na mesma área também se resolvem', () => {
    const f = frota(8, () => areas[0]!);
    const chegou = new Set<number>();
    correr(f, 200, () => true, chegou);
    expect(chegou.size).toBe(4); // a área tem 4 fileiras: os outros esperam na vaga
    correr(f, 250, () => false);
    expect(f(() => false).every((m) => m.t.onde === 'vaga')).toBe(true);
  }, 60_000);

  it('na fazenda do Diego, com o quintal novo, os três se resolvem sem encostar em nada', () => {
    const fazenda = desempacotar(JSON.parse(readFileSync('testes/progressos/v10-exemplo.json', 'utf8')), FORMATO_ATUAL);
    const { estradas, setores } = fazenda.campo!;
    const doQuintal = ocupadosDoQuintal(fazenda);
    const quadrados = (c: Caixa): string[] => {
      const lista: string[] = [];
      for (let x = Math.floor(c.x - c.mx); x < c.x + c.mx; x++) for (let y = Math.floor(c.y - c.my); y < c.y + c.my; y++) lista.push(`${x},${y}`);
      return lista;
    };
    const lugares = vagas(3, (c) => (c.x < 18 ? quadrados(c).some((q) => doQuintal.has(`${q.split(',')[0]},${Number(q.split(',')[1]) + 12}`)) : quadrados(c).some((q) => estradas.includes(q as never))));
    expect(lugares.filter((p) => p.x < 18)).toHaveLength(2); // o pátio está livre
    // A caminhonete parada na frente da casa.
    const paradas = [caixaDe({ x: VAGA.x, y: VAGA.y - 12 }, { x: 1, y: 0 }, 1.9, 0.7)];
    const quais = [10, 5, 3].map((id) => setores.find((s) => s.id === id)!);
    for (const s of quais) {
      const rota = rotaAte(estradas, s)!;
      expect(rota, `área ${s.id}`).not.toBeNull();
      expect(rota.map((p) => `${Math.floor(p.x)},${Math.floor(p.y) + 12}`).filter((q) => dePe().has(q))).toEqual([]);
    }
    const tratores = quais.map((_, n) => tratorNaVaga(n, lugares[n]));
    const chegou = new Set<number>();
    const passo = (tem: (n: number) => boolean) => {
      const f = tratores.map((t, n): DaFrota => ({ t, vaga: lugares[n]!, nivel: 4, temServico: tem(n), setor: quais[n]!, faixa: faixas(quais[n]!) }));
      moverFrota(f, 0.05, { estradas, paradas, passando: [] });
      const caixas = [...tratores.map((t) => caixaDe(t.lugar, t.anda)), ...paradas];
      caixas.forEach((a, i) => caixas.slice(i + 1).forEach((b, j) => { if (bate(a, b)) throw new Error(`${i} em cima de ${i + 1 + j}: ${JSON.stringify([a, b])}`); }));
      tratores.forEach((t, n) => t.onde === 'servico' && chegou.add(n));
    };
    for (let s = 0; s < 120; s += 0.05) passo(() => true);
    expect(chegou.size).toBe(3);
    // Uns param e outros seguem, e no fim todos voltam para o seu lugar.
    for (let volta = 0; volta < 6; volta++) for (let s = 0; s < 40; s += 0.05) passo((n) => (n + volta) % 3 !== 0);
    for (let s = 0; s < 200; s += 0.05) passo(() => false);
    expect(tratores.map((t) => [t.onde, t.lugar])).toEqual(lugares.map((l) => ['vaga', l]));
  }, 60_000);
});
