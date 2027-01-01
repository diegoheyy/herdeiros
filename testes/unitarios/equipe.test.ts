import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { comoTempoDeJogo, daEquipe, servicoDeAgora, type Acao, type Estado, type Evento, type Produtos } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { guardado, lugarPara, produzindo } from '../../src/regras/guardado';
import { cabeNoPaiol } from '../../src/regras/paiol';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { congelar } from './apoio';

/** A fazenda grande do Diego em 2026-12-30: 35 ajudantes, 12 áreas, 8 tratores (3 com motorista) e nenhum pedido saindo. */
const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const BRUTO = JSON.parse(readFileSync('testes/progressos/v11-exemplo.json', 'utf8')) as ProgressoBruto & { salvoEm: number };
const em = BRUTO.salvoEm;
const dele = congelar(desempacotar(BRUTO, FORMATO_ATUAL));
const agora = comoTempoDeJogo(dele.relogio.ultimaHora + dele.relogio.ajuste);
function faz(e: Estado, ...acoes: object[]): { e: Estado; eventos: readonly Evento[] } {
  let eventos: readonly Evento[] = [];
  for (const a of acoes) {
    const r = regras.aplicar(e, { em, ...a } as Acao);
    [e, eventos] = [r.estado, r.eventos];
  }
  return { e, eventos };
}
const passar = (e: Estado, segundos: number, passo: number): Estado => {
  for (let s = passo; s <= segundos; s += passo) e = regras.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 }).estado;
  return e;
};
const painel = (e: Estado, id: number) => regras.painelDoSetor(e, id, agora)!;
const postos = (e: Estado) => e.gente!.ajudantes.map((a) => `${a.funcao} ${a.setor} ${a.trator}`);
const motoristas = (e: Estado) => e.gente!.ajudantes.filter((a) => a.funcao === 'trator');

describe('trator', () => {
  it('cada motorista da versão 11 continua no trator que já era o dele', () => {
    expect(motoristas(dele).map((a) => [a.setor, a.trator])).toEqual([[8, 0], [5, 1], [3, 2]]);
  });

  it('com todos trabalhando, um toque põe alguém no trator e não mexe em mais ninguém', () => {
    expect(dele.gente!.ajudantes.some((a) => a.funcao === null)).toBe(false);
    const { e, eventos } = faz(dele, { tipo: 'ajudanteNoSetor', setor: 1, quem: 'trator', muda: 1 });
    expect(eventos.filter((x) => x.tipo === 'recusou')).toEqual([]);
    const mudaram = e.gente!.ajudantes.flatMap((a, i) => (a !== dele.gente!.ajudantes[i] ? [i] : []));
    expect(mudaram).toHaveLength(1);
    const antes = dele.gente!.ajudantes[mudaram[0]!]!;
    expect(daEquipe(antes)).toBe(true);
    // Veio de onde sobrava gente, e não de bicho, venda ou fábrica.
    expect(painel(dele, antes.setor!).equipe.tem).toBeGreaterThan(painel(dele, antes.setor!).equipe.precisa);
    expect(e.gente!.ajudantes[mudaram[0]!]).toMatchObject({ funcao: 'trator', setor: 1, trator: 3 });
    // Os outros tratores seguem com quem estavam.
    for (const m of motoristas(dele)) expect(motoristas(e)).toContainEqual(m);
  });

  it('dá para dizer qual trator e quem dirige, e quem desce volta para a equipe da área', () => {
    const { e } = faz(dele, { tipo: 'ajudanteNoSetor', setor: 4, quem: 'trator', muda: 1, ajudante: 24, trator: 6 });
    expect(e.gente!.ajudantes[24]).toMatchObject({ funcao: 'trator', setor: 4, trator: 6 });
    const desceu = faz(e, { tipo: 'ajudanteNoSetor', setor: 4, quem: 'trator', muda: -1 }).e.gente!.ajudantes[24]!;
    expect(daEquipe(desceu)).toBe(true);
    expect(desceu.setor).toBe(4);
    expect(desceu.trator).toBeUndefined();
  });

  it('não sai dois no mesmo trator, nem trator para área sem rua', () => {
    expect(faz(dele, { tipo: 'ajudanteNoSetor', setor: 4, quem: 'trator', muda: 1, trator: 0 }).eventos).toContainEqual({ tipo: 'recusou', acao: 'ajudanteNoSetor', motivo: 'semTratorLivre' });
    const semRua = { ...dele, campo: { ...dele.campo!, estradas: [] } };
    expect(faz(semRua, { tipo: 'ajudanteNoSetor', setor: 4, quem: 'trator', muda: 1 }).eventos).toContainEqual({ tipo: 'recusou', acao: 'ajudanteNoSetor', motivo: 'semEstrada' });
  });

  it('quem vai cuidar dos bichos larga a área e o trator', () => {
    const { e } = faz(dele, { tipo: 'darFuncao', ajudante: 2, funcao: 'galinhas' });
    expect(e.gente!.ajudantes[2]!.setor).toBeUndefined();
    expect(e.gente!.ajudantes[2]!.trator).toBeUndefined();
  });
});

describe('equipe da área', () => {
  it('diz quantas pessoas cada área pede: café e trigo quase nada, alface e tomate muito', () => {
    const precisa = (id: number) => painel(dele, id).equipe.precisa;
    expect([precisa(10), precisa(11), precisa(12)]).toEqual([1, 1, 1]);
    expect(precisa(1)).toBeGreaterThanOrEqual(5);
    expect(precisa(4)).toBeGreaterThanOrEqual(4);
    expect(painel(dele, 10).equipe.tem).toBe(3);
    // O trator nível 14 dá conta da batata sozinho.
    expect(precisa(8)).toBe(0);
    expect(painel(dele, 8).equipe.tratores[0]!.vale).toBeGreaterThan(8);
  });

  it('repartir cobre todas as áreas, usa os tratores parados e não tira ninguém dos bichos, vendas e fábricas', () => {
    const { e } = faz(dele, { tipo: 'repartirPessoas' });
    for (const s of e.campo!.setores) expect(painel(e, s.id).equipe.tem + painel(e, s.id).equipe.tratores.length, `área ${s.id}`).toBeGreaterThan(0);
    expect(motoristas(e).length).toBeGreaterThan(3);
    expect(new Set(motoristas(e).map((a) => a.trator)).size).toBe(motoristas(e).length);
    dele.gente!.ajudantes.forEach((a, i) => {
      if (!daEquipe(a) && a.funcao !== 'trator') expect(postos(e)[i]).toBe(postos(dele)[i]);
    });
    // De novo, ninguém mais se mexe.
    expect(postos(faz(e, { tipo: 'repartirPessoas' }).e)).toEqual(postos(e));
  });

  it('só os parados: os outros ficam onde estão', () => {
    const solto = faz(dele, { tipo: 'ajudanteNoSetor', setor: 10, quem: 'equipe', muda: -1 }).e;
    const { e } = faz(solto, { tipo: 'repartirPessoas', soParados: true });
    expect(postos(e).filter((p, i) => p !== postos(solto)[i])).toHaveLength(1);
    expect(e.gente!.ajudantes.some((a) => a.funcao === null)).toBe(false);
  });

  it('uma pessoa só planta e colhe a área, e não vai para as outras', () => {
    const so = (setor: number): Estado => ({ ...dele, gente: { ...dele.gente!, ajudantes: dele.gente!.ajudantes.map((a, i) => (i === 24 ? { ...a, setor, tarefa: null, area: dele.campo!.setores.find((s) => s.id === setor)!.quartos, cultura: dele.campo!.setores.find((s) => s.id === setor)!.cultura } : a.funcao === 'vender' ? a : { ...a, funcao: null, tarefa: null })) } });
    const fim = passar(so(4), 1800, 60);
    const produziu = (p: 'tomate') => (fim.totais!.produzido[p] ?? 0) - (dele.totais!.produzido[p] ?? 0);
    expect(produziu('tomate')).toBeGreaterThan(100); // plantou e colheu
    const doCafe = passar(so(11), 1800, 60);
    for (const p of ['alface', 'batata', 'cenoura', 'milho', 'feijao', 'abobora', 'cana'] as const) expect(doCafe.totais!.produzido[p] ?? 0, p).toBe(dele.totais!.produzido[p] ?? 0);
  });

  it('com o paiol cheio cada um espera na sua área, e a que não tem ninguém fica como está', () => {
    // A fazenda do Diego em 2027-01-01: Alface e Cenoura com uma pessoa cada, e o Milho sem ninguém.
    const bruto = JSON.parse(readFileSync('testes/progressos/v12-areas.json', 'utf8')) as ProgressoBruto & { salvoEm: number };
    const salvo = desempacotar(bruto, FORMATO_ATUAL);
    let em = salvo.relogio.ultimaHora + 1000;
    let e = regras.aplicar(salvo, { tipo: 'continuar', em } as Acao).estado;
    const plantado = (x: Estado) => x.lotes['0,0']!.quadrados.filter((q) => q.planta?.cultura === 'milho').length;
    const milho = plantado(e);
    let esperou = false;
    for (let s = 0; s < 1200; s += 5) {
      em += 5000;
      e = regras.aplicar(e, { tipo: 'passarTempo', em } as Acao).estado;
      for (const a of e.gente!.ajudantes.filter(daEquipe)) {
        if (a.tarefa) expect(a.area).toContain(a.tarefa.onde);
        else esperou = true;
      }
    }
    expect(esperou).toBe(true);
    expect(plantado(e)).toBe(milho);
  });

  it('o desenho sabe se ela está colhendo ou plantando, e no pomar ninguém planta', () => {
    const e = passar(dele, 600, 60);
    const servicos = new Set(e.gente!.ajudantes.filter((a) => daEquipe(a) && a.tarefa).map((a) => servicoDeAgora(a, e)));
    expect([...servicos].every((s) => s === 'colher' || s === 'plantar' || s === 'limpar')).toBe(true);
    const pomar = dele.campo!.setores.find((s) => s.tipo === 'pomar')!;
    const plantas = (x: Estado) => pomar.quartos.reduce((n, q) => n + (x.lotes[q.split(':')[0] as '0,0']?.quadrados.filter((c) => c.planta).length ?? 0), 0);
    expect(plantas(passar(faz(dele, { tipo: 'repartirPessoas' }).e, 900, 30))).toBeLessThanOrEqual(plantas(dele));
  });

  it('apagada a área, a equipe se divide: ainda há quem plante e quem colha', () => {
    const todosColhem: Estado = { ...dele, gente: { ...dele.gente!, ajudantes: dele.gente!.ajudantes.map((a) => (daEquipe(a) ? { ...a, funcao: 'colher' as const } : a)) } };
    const { e } = faz(todosColhem, { tipo: 'apagarSetores', setores: [3] });
    const era = dele.gente!.ajudantes.flatMap((a, i) => (a.setor === 3 && daEquipe(a) ? [i] : []));
    expect(new Set(era.map((i) => e.gente!.ajudantes[i]!.funcao))).toEqual(new Set(['plantar', 'colher']));
  });

  it('de dez em dez segundos ou de uma vez, dá a mesma fazenda', () => {
    const { e } = faz(dele, { tipo: 'repartirPessoas' });
    const [aos, deVez] = [passar(e, 1200, 10), passar(e, 1200, 1200)];
    expect(deVez.gente).toEqual(aos.gente);
    expect(deVez.negocio!.paiol).toEqual(aos.negocio!.paiol);
    expect(deVez.moedas).toBe(aos.moedas);
    expect(deVez.lotes).toEqual(aos.lotes);
  }, 20_000);
});

describe('o paiol guarda o que é dos pedidos', () => {
  const vaga = (numero: number, itens: Produtos, chegaEm = agora) => ({ numero, chegaEm: comoTempoDeJogo(chegaEm), pedido: { itens, moedas: 1000, experiencia: 10 } });
  const com = (quadro: ReturnType<typeof vaga>[], paiol: Produtos): Estado => ({ ...dele, negocio: { ...dele.negocio!, quadro, paiol } });

  it('na fazenda do Diego os pedidos voltam a sair, sem vender menos', () => {
    let e = dele;
    let pagos = 0;
    for (let s = 30; s <= 3600; s += 30) {
      const r = regras.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 });
      pagos += r.eventos.filter((x) => x.tipo === 'pedidoPago').length;
      e = r.estado;
    }
    expect(pagos).toBeGreaterThanOrEqual(4); // eram zero
    expect((e.moedas - dele.moedas) / 60).toBeGreaterThan(92_000); // eram 91.949 por minuto
  }, 20_000);

  it('atende primeiro o mais adiantado e deixa de lado o que ninguém produz', () => {
    const faz = produzindo(dele);
    const e = com([vaga(1, { trigo: 90 }), vaga(2, { cafe: 80, batata: 20 }), vaga(3, { milho: 50 }, comoTempoDeJogo(agora + 60_000))], { cafe: 60, batata: 20, trigo: 10 });
    expect(guardado(e.negocio!, undefined, faz, agora).vagas).toEqual([1, 0]);
    expect(guardado(e.negocio!, undefined, faz, agora).pedidos).toEqual({ cafe: 80, batata: 20, trigo: 90 });
    expect(guardado(e.negocio!, undefined, new Set(['cafe', 'batata'] as const), agora).vagas).toEqual([1]);
  });

  it('o ovo não toma o lugar do que falta', () => {
    const e = com([vaga(1, { trigo: 90 })], { ovo: 700 });
    const cabe = cabeNoPaiol(e.negocio!);
    const g = guardado(e.negocio!, undefined, produzindo(dele), agora);
    expect(lugarPara('ovo', e.negocio!.paiol, cabe, 700, g, false)).toBe(cabe - 700 - 90);
    expect(lugarPara('trigo', e.negocio!.paiol, cabe, 700, g, false)).toBe(cabe - 700);
  });

  it('nem quem vende, nem as vacas, nem a fábrica levam o que é do pedido', () => {
    const e = com([vaga(1, { trigo: 120, cafe: 700 })], { trigo: 110, batata: 800 });
    const fim = passar({ ...e, gente: { ...e.gente!, ajudantes: e.gente!.ajudantes.map((a) => (a.funcao === 'vender' || a.funcao === 'fabrica' ? a : { ...a, funcao: null, tarefa: null })) }, bichos: { ...e.bichos!, vacas: e.bichos!.vacas.map(() => ({ comeu: null })) } }, 600, 10);
    // Sem ninguém colhendo, o pedido de café não é possível, e o trigo fica livre.
    expect(fim.negocio!.paiol.trigo ?? 0).toBeLessThan(110);
    const comQuemColhe = passar({ ...e, bichos: { ...e.bichos!, vacas: e.bichos!.vacas.map(() => ({ comeu: null })) } }, 60, 10);
    expect(comQuemColhe.negocio!.paiol.trigo ?? 0).toBeGreaterThanOrEqual(110);
  });
});
