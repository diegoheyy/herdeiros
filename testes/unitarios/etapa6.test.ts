import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FEITOS, casasDaFabrica, indiceNoLote, lotesDoJogador, type Acao, type Estado, type Evento, type MotivoDaRecusa } from '../../src/contratos';
import { RECEITAS } from '../../src/dados';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { precoComum } from '../../src/regras/mercado';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { comFabricas, riqueza } from '../../robo/fabricas';
import { congelar } from './apoio';

const antes = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true });
const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const bruto = JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')) as ProgressoBruto;
const salvo = congelar(desempacotar(bruto, FORMATO_ATUAL));
const em = salvo.relogio.ultimaHora - salvo.relogio.ajuste;
const fazenda = () => regras.aplicar(salvo, { tipo: 'passarTempo', em }).estado;

function passar(r: typeof regras, estado: Estado, segundos: number, passo: number): Estado {
  let e = estado;
  for (let s = passo; s <= segundos; s += passo) e = r.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 }).estado;
  return e;
}

/** Uma fazenda à mão, para mandar ação por ação. */
function mesa(inicio = fazenda()) {
  let estado = inicio;
  let hora = em;
  return {
    get estado() {
      return estado;
    },
    set estado(novo: Estado) {
      estado = novo;
    },
    depois: (s: number) => (hora += s * 1000),
    fazer(acao: object): readonly Evento[] {
      const r = regras.aplicar(congelar(estado), { em: hora, ...acao } as Acao);
      estado = r.estado;
      return r.eventos;
    },
  };
}
const recusa = (eventos: readonly Evento[]): MotivoDaRecusa | undefined => eventos.flatMap((e) => (e.tipo === 'recusou' ? [e.motivo] : []))[0];
const cantoLivre = (e: Estado, fabrica: 'moinho' | 'queijaria' | 'cozinha' | 'engenho', pula = 0) =>
  lotesDoJogador(e).filter((l) => l.x || l.y).flatMap((l) => [0, 3, 6, 9].flatMap((y) => [0, 3, 6, 9].map((x) => ({ x: l.x * 12 + x, y: l.y * 12 + y })))).filter((c) => regras.podeFabrica(e, fabrica, c))[pula]!;
/** O paiol só com isto e ninguém trabalhando: a conta fica exata. */
const soCom = (e: Estado, paiol: Record<string, number>): Estado => ({ ...e, moedas: 500_000, viagem: null, negocio: { ...e.negocio!, paiol }, gente: { ajudantes: [], alojamento: 0 }, bichos: { ...e.bichos!, reserva: { vaca: null, porco: null }, pronto: { leite: 0, trufa: 0, mel: 0 } } });

describe('fábricas', () => {
  it('quem não tem fábrica continua igual ao que era', () => {
    const [a, b] = [passar(antes, salvo, 1800, 10), passar(regras, salvo, 1800, 10)];
    expect(b).toEqual(a);
  });

  it('põe, muda de lugar, melhora e vende; a planta sai e a semente volta', () => {
    const m = mesa();
    const canto = cantoLivre(m.estado, 'moinho');
    const moedas = m.estado.moedas;
    const semente = casasDaFabrica(canto).reduce((s, q) => {
      const p = m.estado.lotes[`${Math.floor(q.x / 12)},${Math.floor(q.y / 12)}`]!.quadrados[indiceNoLote(q)]!.planta;
      return s + (p ? regras.precoDaSemente(p.cultura) : 0);
    }, 0);
    const preco = regras.situacaoDaIndustria(m.estado)!.ofertas.find((o) => o.tipo === 'moinho')!.preco;
    expect(m.fazer({ tipo: 'porFabrica', fabrica: 'moinho', canto })).toContainEqual({ tipo: 'posFabrica', fabrica: 'moinho', onde: canto, custo: preco, mudou: false });
    expect(m.estado.moedas).toBe(moedas - preco + semente);
    expect(regras.podeFabrica(m.estado, 'queijaria', { x: canto.x + 1, y: canto.y })).toBe(false);
    expect(regras.podeFabrica(m.estado, 'moinho', { x: canto.x, y: canto.y })).toBe(true);
    m.fazer({ tipo: 'plantar', cultura: 'alface', alvos: casasDaFabrica(canto) });
    expect(m.estado.lotes[`${Math.floor(canto.x / 12)},${Math.floor(canto.y / 12)}`]!.quadrados[indiceNoLote(canto)]!.planta).toBeNull();

    const outro = cantoLivre(m.estado, 'moinho', 5);
    const [x] = m.fazer({ tipo: 'porFabrica', fabrica: 'moinho', canto: outro }).filter((e) => e.tipo === 'posFabrica');
    expect(x).toMatchObject({ custo: 0, mudou: true });
    expect(m.estado.industria!.fabricas).toHaveLength(1);
    m.fazer({ tipo: 'melhorarFabrica', fabrica: 'moinho' });
    expect(regras.situacaoDaIndustria(m.estado)!.fabricas[0]).toMatchObject({ motivo: 'escolher', porVez: 6, porVezDepois: 8 });
    const rico = m.estado.moedas;
    m.fazer({ tipo: 'venderFabrica', fabrica: 'moinho' });
    expect(m.estado.moedas).toBe(rico + preco / 2);
    expect(m.estado.industria!.fabricas).toEqual([]);
  });

  it('só usa o que passa da reserva, e nada antes de o jogador deixar', () => {
    const m = mesa();
    m.fazer({ tipo: 'porFabrica', fabrica: 'moinho', canto: cantoLivre(m.estado, 'moinho') });
    m.estado = soCom(m.estado, { milho: 30 });
    m.fazer({ tipo: 'fazerNaFabrica', receita: 'fuba', vezes: 10 });
    expect(m.estado.negocio!.paiol).toEqual({ milho: 30 });
    m.fazer({ tipo: 'reservarFabrica', fabrica: 'moinho', reserva: 20 });
    expect(m.estado.negocio!.paiol).toEqual({ milho: 21 }); // 3 vezes, 3 milhos cada
    m.depois(39);
    m.fazer({ tipo: 'passarTempo' });
    expect(m.estado.negocio!.paiol.fuba).toBeUndefined();
    m.depois(1);
    expect(m.fazer({ tipo: 'passarTempo' })).toContainEqual({ tipo: 'fabricou', fabrica: 'moinho', receita: 'fuba', quantidade: 3 });
    expect(m.estado.negocio!.paiol).toEqual({ milho: 21, fuba: 3 });
    expect(regras.situacaoDaIndustria(m.estado)!.fabricas[0]).toMatchObject({ motivo: 'falta', falta: 'milho' });
    expect(m.estado.industria!.fabricas[0]!.fila).toEqual([{ receita: 'fuba', vezes: 7 }]);
  });

  it('paiol cheio segura a fornada, que entra quando abre lugar', () => {
    const m = mesa();
    m.fazer({ tipo: 'porFabrica', fabrica: 'moinho', canto: cantoLivre(m.estado, 'moinho') });
    m.estado = soCom(m.estado, { milho: 12 });
    m.fazer({ tipo: 'reservarFabrica', fabrica: 'moinho', reserva: 0 });
    m.fazer({ tipo: 'fazerNaFabrica', receita: 'fuba', vezes: 4 });
    const cabe = regras.situacaoDoPaiol(m.estado)!.cabe;
    m.estado = { ...m.estado, negocio: { ...m.estado.negocio!, paiol: { alface: cabe - 1 } } };
    m.depois(50);
    m.fazer({ tipo: 'passarTempo' });
    expect(m.estado.negocio!.paiol).toEqual({ alface: cabe - 1, fuba: 1 });
    expect(regras.situacaoDaIndustria(m.estado)!.fabricas[0]!.motivo).toBe('paiolCheio');
    m.estado = { ...m.estado, cesto: {} };
    m.fazer({ tipo: 'pegar', produto: 'alface' });
    expect(m.estado.negocio!.paiol.fuba).toBe(4);
  });

  it('com o jogo fechado dá o mesmo que com ele aberto', () => {
    const pronta = comFabricas(salvo, em, 2);
    expect(pronta.industria!.fabricas.length).toBeGreaterThan(4);
    const aoVivo = passar(regras, pronta, 3 * 3600, 7);
    const deUmaVez = passar(regras, pronta, 3 * 3600 - ((3 * 3600) % 7), 3 * 3600 - ((3 * 3600) % 7));
    expect(deUmaVez.industria).toEqual(aoVivo.industria);
    expect(deUmaVez.negocio!.paiol).toEqual(aoVivo.negocio!.paiol);
    expect(deUmaVez.moedas).toBe(aoVivo.moedas);
    for (const n of Object.values(aoVivo.negocio!.paiol)) expect(n).toBeGreaterThan(0);
  });

  it('com o ajudante nas fábricas, a fazenda de verdade rende mais', () => {
    const base = fazenda();
    const pronta = comFabricas(salvo, em, 0);
    const ganho = (e: Estado) => riqueza(passar(regras, e, 3600, 20)) - riqueza(e);
    expect(ganho(pronta)).toBeGreaterThan(ganho(base) * 1.05);
  });

  it('cada receita vale mais que os ingredientes crus, contando desde a terra', () => {
    const cru = (p: Parameters<typeof precoComum>[0]): number => {
      const r = (RECEITAS as Partial<Record<string, (typeof RECEITAS)['pao']>>)[p];
      return r ? r.usa.reduce((s, op) => s + Math.min(...op.map(([x, n]) => cru(x) * n)), 0) : precoComum(p);
    };
    for (const f of FEITOS) {
      const vezes = RECEITAS[f].venda / cru(f);
      expect(vezes, f).toBeGreaterThan(1.2);
      expect(vezes, f).toBeLessThan(2);
    }
  });
});

describe('cadeias', () => {
  it('mostram onde travou: sem fábrica, sem fila e falta do passo de antes', () => {
    const m = mesa();
    const da = (nome: string) => regras.cadeias(m.estado).find((c) => c.passos.at(-1)!.produto === nome)!;
    expect(da('geleia').trava).toBe(1);
    for (const fabrica of ['engenho', 'cozinha'] as const) {
      expect(recusa(m.fazer({ tipo: 'porFabrica', fabrica, canto: cantoLivre(m.estado, fabrica) }))).toBeUndefined();
      m.fazer({ tipo: 'reservarFabrica', fabrica, reserva: 0 });
    }
    m.estado = soCom(m.estado, { morango: 10, cana: 10 });
    expect(da('geleia').passos.map((p) => p.motivo)).toEqual(['andando', 'semFila', 'falta']);
    expect(da('geleia').trava).toBe(1);
    m.fazer({ tipo: 'fazerNaFabrica', receita: 'acucar', vezes: 1 });
    expect(da('geleia').passos[1]!.motivo).toBe('pouco'); // trabalha, mas a cozinha ainda espera
    m.estado = soCom(m.estado, { morango: 10 });
    m.depois(60);
    m.fazer({ tipo: 'passarTempo' });
    expect(da('geleia').passos[2]!.motivo).toBe('semFila');
  });

  it('a cozinha espera o açúcar: sem engenho, diz o que falta', () => {
    const { ofertas } = regras.situacaoDaIndustria(fazenda())!;
    expect(ofertas.find((o) => o.tipo === 'cozinha')!.falta).toBe('acucar');
    expect(recusa(mesa().fazer({ tipo: 'porFabrica', fabrica: 'cozinha', canto: cantoLivre(fazenda(), 'cozinha') }))).toBe('licencaNaoOferecida');
  });
});

describe('marca', () => {
  function comMoinho() {
    const m = mesa();
    m.fazer({ tipo: 'porFabrica', fabrica: 'moinho', canto: cantoLivre(m.estado, 'moinho') });
    return m;
  }

  it('limpa o nome, e a venda do que é feito dá fama, que só sobe', () => {
    const m = comMoinho();
    expect(recusa(m.fazer({ tipo: 'porMarca', nome: ' \n ', cor: 0, desenho: 'sol' }))).toBe('semNome');
    m.fazer({ tipo: 'porMarca', nome: '  Sítio\u0000  do   Diego de Verdade ', cor: 3, desenho: 'sol' });
    expect(m.estado.industria!.marca).toEqual({ nome: 'Sítio do Diego d', cor: 3, desenho: 'sol' });
    m.estado = { ...soCom(m.estado, {}), cesto: { fuba: 40, alface: 5 } };
    const comum = regras.precoDeHoje(m.estado, 'fuba', em as never).preco;
    m.fazer({ tipo: 'vender' });
    m.depois(600);
    expect(m.fazer({ tipo: 'passarTempo' })).toContainEqual({ tipo: 'ganhouFama', quanto: Math.round((40 * RECEITAS.fuba.venda) / 100) });
    m.estado = { ...m.estado, industria: { ...m.estado.industria!, fama: 3500 } };
    expect(regras.situacaoDaIndustria(m.estado)!.bonus).toBe(12);
    expect(regras.precoDeHoje({ ...m.estado, negocio: { ...m.estado.negocio!, vendas: {} } }, 'fuba', em as never).preco).toBeGreaterThan(comum * 1.1);
    m.fazer({ tipo: 'porMarca', nome: 'Outra', cor: 1, desenho: 'flor' });
    expect(m.estado.industria!.fama).toBe(3500);
  });

  it('vai e volta no salvamento, e o que não faz sentido é recusado', () => {
    const m = comMoinho();
    m.fazer({ tipo: 'porMarca', nome: '<b>Zé</b>', cor: 7, desenho: 'vaca' });
    const pronta = comFabricas(m.estado, em, 1);
    const pacote = JSON.parse(JSON.stringify(empacotar(pronta, 1, FORMATO_ATUAL))) as ProgressoBruto;
    expect(pacote.versao).toBe(13);
    expect(desempacotar(pacote, FORMATO_ATUAL)).toEqual(pronta);
    const cabecalho = pacote.cabecalho as { industria: { fabricas: object[]; fama: number } };
    for (const ruim of [{ fama: -1 }, { marca: { nome: '', cor: 0, desenho: 'sol' } }, { fabricas: [cabecalho.industria.fabricas[0], cabecalho.industria.fabricas[0]] }]) {
      expect(() => desempacotar({ ...pacote, cabecalho: { ...cabecalho, industria: { ...cabecalho.industria, ...ruim } } }, FORMATO_ATUAL)).toThrow();
    }
  });
});
