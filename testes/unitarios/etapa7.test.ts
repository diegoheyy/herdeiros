import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  comoTempoDeJogo,
  criarJogo,
  indiceNoLote,
  lotesDoJogador,
  quadradoDoQuarto,
  type Acao,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type IdCultura,
  type IdObra,
  type MotivoDaRecusa,
  type Quadrado,
} from '../../src/contratos';
import { ENERGIA_DA_FORNADA, LOTES_PARA_A_AGUA, SOLO } from '../../src/dados';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { quartoDe } from '../../src/regras/campo';
import { servicoDaArea } from '../../src/regras/equipe';
import { acertar, anotarColheita, sobraDoSolo, type SoloVivo } from '../../src/regras/natureza';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { comNatureza } from '../../robo/natureza';
import { congelar } from './apoio';

const BASE = { gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true };
const antes = criarRegras(BASE);
const regras = criarRegras({ ...BASE, etapa7: true });
const ler = (versao: number) => JSON.parse(readFileSync(`testes/progressos/v${versao}-exemplo.json`, 'utf8')) as ProgressoBruto;
const salvo = congelar(desempacotar(ler(11), FORMATO_ATUAL));
const em = salvo.relogio.ultimaHora - salvo.relogio.ajuste;
const chegou = antes.aplicar(salvo, { tipo: 'passarTempo', em }).estado;

function passar(r: typeof regras, estado: Estado, de: number, ate: number, passo: number): Estado {
  let e = estado;
  for (let s = de + passo; s < ate; s += passo) e = r.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 }).estado;
  return r.aplicar(e, { tipo: 'passarTempo', em: em + ate * 1000 }).estado;
}

/** Sem ninguém trabalhando e com muita moeda: a conta de cada ação fica exata. */
const parada: Estado = {
  ...chegou,
  moedas: 50_000_000,
  viagem: null,
  gente: { ajudantes: [], alojamento: 0 },
  bichos: { ...chegou.bichos!, reserva: { vaca: null, porco: null }, pronto: { leite: 0, trufa: 0, mel: 0 } },
  industria: { ...chegou.industria!, fabricas: [] },
};

function mesa(inicio: Estado = parada) {
  let estado = inicio;
  let hora = em;
  return {
    get estado() {
      return estado;
    },
    set estado(novo: Estado) {
      estado = novo;
    },
    get hora() {
      return hora;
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
const quadrado = (e: Estado, q: EnderecoQuadrado): Quadrado => e.lotes[`${Math.floor(q.x / 12)},${Math.floor(q.y / 12)}`]!.quadrados[indiceNoLote(q)]!;
const terra = (e: Estado) => lotesDoJogador(e).filter((l) => l.x || l.y).flatMap((l) => Array.from({ length: 144 }, (_, i) => ({ x: l.x * 12 + (i % 12), y: l.y * 12 + Math.floor(i / 12) })));
const livre = (e: Estado, obra: IdObra, serve: (c: EnderecoQuadrado) => boolean = () => true) => terra(e).find((c) => regras.previaDaObra(e, obra, c).pode && serve(c))!;

/** Põe a obra num lugar livre e devolve o id. */
function por(m: ReturnType<typeof mesa>, obra: IdObra, canto = livre(m.estado, obra)): number {
  expect(recusa(m.fazer({ tipo: 'porObra', obra, canto }))).toBeUndefined();
  return m.estado.natureza!.obras.at(-1)!.id;
}

/** A energia só aparece para quem já tem fábrica e poço. */
function comEnergia(m: ReturnType<typeof mesa>): void {
  const canto = terra(m.estado).find((c) => regras.podeFabrica(m.estado, 'moinho', c))!;
  expect(recusa(m.fazer({ tipo: 'porFabrica', fabrica: 'moinho', canto }))).toBeUndefined();
  por(m, 'poco');
}

/** Um quadrado vazio e preparado no alcance de um irrigador em `centro`. */
function canteiro(m: ReturnType<typeof mesa>, q: EnderecoQuadrado, planta: Quadrado['planta'] = null): void {
  const chave = `${Math.floor(q.x / 12)},${Math.floor(q.y / 12)}` as const;
  const lote = m.estado.lotes[chave]!;
  m.estado = { ...m.estado, lotes: { ...m.estado.lotes, [chave]: { ...lote, quadrados: lote.quadrados.with(indiceNoLote(q), { chao: 'preparado', tralha: null, planta }) } } };
}

describe('etapa desligada', () => {
  it('as ações recusam, as consultas não dizem nada e nada muda na economia', () => {
    const r = antes.aplicar(parada, { tipo: 'porObra', em, obra: 'poco', canto: livre(parada, 'poco') });
    expect(recusa(r.eventos)).toBe('licencaNaoOferecida');
    expect(antes.situacaoDaNatureza(parada, em as never)).toBeNull();
    expect(antes.previaDaObra(parada, 'poco', { x: 0, y: 0 }).pode).toBe(false);
    expect(antes.mapaColorido(parada, 'agua')).toEqual({ manchas: [], pior: null });
    expect(antes.irrigado(parada, { x: 0, y: 0 })).toBe(false);
    expect(passar(antes, salvo, 0, 3600, 120).natureza).toBeUndefined();
  }, 60_000);

  it('quem não usa nada novo tem as mesmas moedas, paiol e experiência depois de 2 horas', () => {
    const [a, b] = [passar(antes, chegou, 0, 7200, 60), passar(regras, chegou, 0, 7200, 60)];
    expect(b.moedas).toBe(a.moedas);
    expect(b.negocio).toEqual(a.negocio);
    expect(b.lotes).toEqual(a.lotes);
    const { natureza: _, metas: __, ...resto } = b;
    expect(resto).toEqual(a);
  }, 60_000);
});

describe('obras', () => {
  it('paga, tira a planta com a semente de volta, ocupa o chão, muda de graça, sobe de nível e vende por metade', () => {
    const m = mesa();
    const canto = livre(m.estado, 'poco');
    canteiro(m, canto, { cultura: 'milho', plantadaEm: comoTempoDeJogo(0), regadaEm: null });
    const oferta = regras.situacaoDaNatureza(m.estado, em as never)!.ofertas.find((o) => o.tipo === 'poco')!;
    const moedas = m.estado.moedas;
    const [ev] = m.fazer({ tipo: 'porObra', obra: 'poco', canto });
    expect(ev).toMatchObject({ tipo: 'posObra', custo: oferta.preco, mudou: false });
    expect(m.estado.moedas).toBeGreaterThan(moedas - oferta.preco);
    expect(quadrado(m.estado, canto).planta).toBeNull();
    const id = m.estado.natureza!.obras[0]!.id;

    expect(regras.previaDaObra(m.estado, 'irrigador', { x: canto.x + 1, y: canto.y + 1 }).pode).toBe(false);
    expect(regras.podeFabrica(m.estado, 'moinho', canto)).toBe(false);
    expect(regras.podeArvore(m.estado, canto)).toBe(false);
    expect(recusa(m.fazer({ tipo: 'porObra', obra: 'irrigador', canto }))).toBe('lugarOcupado');
    // A próxima igual custa mais.
    expect(regras.situacaoDaNatureza(m.estado, em as never)!.ofertas.find((o) => o.tipo === 'poco')!.preco).toBeGreaterThan(oferta.preco);

    const outro = livre(m.estado, 'poco');
    const comDinheiro = m.estado.moedas;
    expect(m.fazer({ tipo: 'porObra', obra: 'poco', canto: outro, qual: id })[0]).toMatchObject({ mudou: true, custo: 0 });
    expect(m.estado.moedas).toBeGreaterThanOrEqual(comDinheiro);
    const s = regras.situacaoDaNatureza(m.estado, em as never)!.obras[0]!;
    expect(s.fazDepois).toBeGreaterThan(s.faz);
    m.fazer({ tipo: 'melhorarObra', obra: id });
    expect(m.estado.natureza!.obras[0]!.nivel).toBe(1);
    const rico = m.estado.moedas;
    m.fazer({ tipo: 'venderObra', obra: id });
    expect(m.estado.moedas).toBe(rico + Math.floor(oferta.preco / 2));
    expect(m.estado.natureza!.obras).toEqual([]);
    expect(recusa(m.fazer({ tipo: 'venderObra', obra: id }))).toBe('semObra');
    m.estado = { ...m.estado, moedas: 0 };
    expect(recusa(m.fazer({ tipo: 'porObra', obra: 'poco', canto }))).toBe('faltaDinheiro');
  });

  it('placa colada e cata-vento perto de outro aproveitam menos, e a prévia diz antes', () => {
    const m = mesa();
    // Um canto com folga em volta.
    comEnergia(m);
    const limpo = (c: EnderecoQuadrado) => regras.previaDaObra(m.estado, 'placa', c).aproveita === 1 && regras.previaDaObra(m.estado, 'catavento', c).aproveita === 1 && regras.previaDaObra(m.estado, 'catavento', { x: c.x + 3, y: c.y }).pode;
    const canto = livre(m.estado, 'catavento', limpo);
    por(m, 'catavento', canto);
    expect(regras.previaDaObra(m.estado, 'placa', { x: canto.x + 2, y: canto.y }).aproveita).toBeLessThan(1);
    expect(regras.previaDaObra(m.estado, 'catavento', { x: canto.x + 3, y: canto.y }).aproveita).toBeLessThan(1);
    // Ele não atrapalha a si mesmo quando muda de lugar.
    expect(regras.previaDaObra(m.estado, 'catavento', canto, m.estado.natureza!.obras.at(-1)!.id).aproveita).toBe(1);
  });
});

describe('água', () => {
  it('a conta do estoque dá o mesmo de uma vez ou aos pouquinhos, e cheia não junta tempo', () => {
    const vazio = { quanto: 0, em: comoTempoDeJogo(1000) };
    let aos = vazio;
    for (let t = 1000; t < 90_000; t += 137) aos = acertar(aos, 7, 20, t);
    expect(acertar(aos, 7, 20, 90_000)).toEqual(acertar(vazio, 7, 20, 90_000));
    let cheio = vazio;
    for (let t = 1000; t < 900_000; t += 137) cheio = acertar(cheio, 30, 20, t);
    expect(acertar(cheio, 30, 20, 900_000)).toEqual({ quanto: 20, em: 900_000 });
  });

  it('plantar no alcance gasta 1 e a planta nasce irrigada, mais depressa que a regada', () => {
    const m = mesa();
    por(m, 'poco');
    const centro = livre(m.estado, 'irrigador', (c) => regras.previaDaObra(m.estado, 'irrigador', c).alcanca.length === 25);
    por(m, 'irrigador', centro);
    const alvo = regras.previaDaObra(m.estado, 'irrigador', centro).alcanca.find((q) => (q.x !== centro.x || q.y !== centro.y) && regras.previaDaObra(m.estado, 'irrigador', q).pode)!;
    expect(regras.irrigado(m.estado, alvo)).toBe(true);
    expect(regras.irrigado(m.estado, { x: centro.x + 3, y: centro.y })).toBe(false);

    canteiro(m, alvo);
    m.fazer({ tipo: 'plantar', cultura: 'milho', alvos: [alvo] });
    expect(quadrado(m.estado, alvo).planta).toMatchObject({ regadaEm: null }); // sem água ainda
    canteiro(m, alvo);
    m.depois(600);
    const tinha = regras.situacaoDaNatureza(m.estado, regras.aplicar(m.estado, { tipo: 'passarTempo', em: m.hora }).estado.relogio.ultimaHora as never)!.agua.tem;
    m.fazer({ tipo: 'plantar', cultura: 'milho', alvos: [alvo] });
    const planta = quadrado(m.estado, alvo).planta!;
    expect(planta).toMatchObject({ irrigada: true, regadaEm: planta.plantadaEm });
    expect(m.estado.natureza!.agua.quanto).toBeLessThan(Math.max(tinha, 2));
    const semRegar = regras.prontaEm({ cultura: 'milho', plantadaEm: planta.plantadaEm, regadaEm: null });
    const regada = regras.prontaEm({ cultura: 'milho', plantadaEm: planta.plantadaEm, regadaEm: planta.plantadaEm });
    expect(regras.prontaEm(planta)).toBeLessThan(regada);
    expect(regada).toBeLessThan(semRegar);
  });
});

describe('pouca água', () => {
  it('abaixo de metade, só nasce irrigada a planta que demora; da metade para cima, todas', () => {
    const m = mesa();
    por(m, 'poco');
    const centro = livre(m.estado, 'irrigador', (c) => regras.previaDaObra(m.estado, 'irrigador', c).alcanca.length === 25);
    por(m, 'irrigador', centro);
    const alvo = regras.previaDaObra(m.estado, 'irrigador', centro).alcanca.find((q) => (q.x !== centro.x || q.y !== centro.y) && regras.previaDaObra(m.estado, 'irrigador', q).pode)!;
    const cabe = regras.situacaoDaNatureza(m.estado, em as never)!.agua.cabe;
    const plantar = (quanto: number, cultura: IdCultura) => {
      canteiro(m, alvo);
      m.estado = { ...m.estado, natureza: { ...m.estado.natureza!, agua: { quanto, em: comoTempoDeJogo(regras.aplicar(m.estado, { tipo: 'passarTempo', em: m.hora }).estado.relogio.ultimaHora + m.estado.relogio.ajuste) } } };
      m.fazer({ tipo: 'plantar', cultura, alvos: [alvo] });
      return !!quadrado(m.estado, alvo).planta!.irrigada;
    };
    expect(plantar(cabe / 2 - 1, 'alface')).toBe(false);
    expect(m.estado.natureza!.agua.quanto).toBe(cabe / 2 - 1);
    expect(plantar(cabe / 2 - 1, 'cenoura')).toBe(false);
    expect(plantar(cabe / 2 - 1, 'batata')).toBe(true); // 120 s
    expect(plantar(cabe / 2, 'alface')).toBe(true);
  });
});

describe('poços perto um do outro', () => {
  it('dividem a água, a prévia avisa, e o mapa manda mudar', () => {
    const m = mesa();
    const canto = livre(m.estado, 'poco', (c) => regras.previaDaObra(m.estado, 'poco', { x: c.x + 3, y: c.y }).pode);
    por(m, 'poco', canto);
    const sozinho = regras.situacaoDaNatureza(m.estado, em as never)!.agua.porMinuto;
    const perto = { x: canto.x + 3, y: canto.y };
    const previa = regras.previaDaObra(m.estado, 'poco', perto);
    expect(previa.aproveita).toBe(0.75);
    expect(previa.faz).toBeLessThan(sozinho);
    const id = por(m, 'poco', perto);
    const s = regras.situacaoDaNatureza(m.estado, em as never)!;
    expect(s.obras.map((o) => o.aproveita)).toEqual([0.75, 0.75]);
    expect(s.agua.porMinuto).toBe(sozinho * 1.5);
    expect(regras.mapaColorido(m.estado, 'agua').pior!.conselho).toMatchObject({ tipo: 'mudarObra' });
    const longe = livre(m.estado, 'poco', (c) => regras.previaDaObra(m.estado, 'poco', c, id).aproveita === 1);
    m.fazer({ tipo: 'porObra', obra: 'poco', canto: longe, qual: id });
    expect(regras.situacaoDaNatureza(m.estado, em as never)!.agua.porMinuto).toBe(sozinho * 2);
  });
});

describe('uma novidade por vez', () => {
  const ofertas = (e: Estado) => regras.situacaoDaNatureza(e, em as never)!.ofertas.map((o) => o.tipo);
  const comLotes = (n: number): Estado => {
    const meus = lotesDoJogador(parada);
    const lotes = { ...parada.lotes };
    for (const l of meus.slice(n)) lotes[`${l.x},${l.y}`] = { ...lotes[`${l.x},${l.y}`]!, dono: false };
    return { ...parada, lotes };
  };

  it('água com os primeiros lotes; energia com fábrica e poço; quem já tem continua mandando', () => {
    expect(ofertas(comLotes(LOTES_PARA_A_AGUA - 1))).toEqual([]);
    expect(ofertas(comLotes(LOTES_PARA_A_AGUA))).toEqual(['poco', 'caixa', 'irrigador']);
    const pouca = mesa(comLotes(LOTES_PARA_A_AGUA - 1));
    expect(recusa(pouca.fazer({ tipo: 'porObra', obra: 'poco', canto: livre(parada, 'poco') }))).toBe('licencaNaoOferecida');
    expect(regras.mapaColorido(pouca.estado, 'agua').pior).toBeNull();
    expect(regras.situacaoDaNatureza(pouca.estado, em as never)!.mapas).not.toContain('agua');

    const m = mesa();
    const id = por(m, 'poco');
    expect(ofertas(m.estado)).toEqual(['poco', 'caixa', 'irrigador']);
    expect(recusa(m.fazer({ tipo: 'porObra', obra: 'placa', canto: livre(m.estado, 'placa') }))).toBe('licencaNaoOferecida');
    const canto = terra(m.estado).find((c) => regras.podeFabrica(m.estado, 'moinho', c))!;
    m.fazer({ tipo: 'porFabrica', fabrica: 'moinho', canto });
    expect(ofertas(m.estado)).toHaveLength(6);
    expect(regras.situacaoDaNatureza(m.estado, em as never)!.mapas).toEqual(expect.arrayContaining(['agua', 'energia']));
    const placa = por(m, 'placa');
    m.fazer({ tipo: 'venderFabrica', fabrica: 'moinho' });
    expect(recusa(m.fazer({ tipo: 'melhorarObra', obra: placa }))).toBeUndefined();
    expect(recusa(m.fazer({ tipo: 'porObra', obra: 'placa', canto: livre(m.estado, 'placa'), qual: placa }))).toBeUndefined();
    expect(recusa(m.fazer({ tipo: 'venderObra', obra: placa }))).toBeUndefined();
    expect(recusa(m.fazer({ tipo: 'melhorarObra', obra: id }))).toBeUndefined();
  });

  it('rotação pede duas hortas e três culturas; desligar vale sempre', () => {
    const hortas = parada.campo!.setores.filter((s) => s.tipo === 'horta');
    const uma = { ...parada, campo: { ...parada.campo!, setores: [{ ...hortas[0]!, rotacao: ['milho', 'feijao'] as const }] } };
    const m = mesa(uma);
    expect(recusa(m.fazer({ tipo: 'mudarRotacao', setor: hortas[0]!.id, culturas: ['trigo', 'feijao'] }))).toBe('licencaNaoOferecida');
    expect(regras.mapaColorido(m.estado, 'solo').pior).toBeNull();
    m.fazer({ tipo: 'mudarRotacao', setor: hortas[0]!.id, culturas: [] });
    expect(m.estado.campo!.setores[0]!.rotacao).toBeUndefined();
    const semLicenca = mesa({ ...parada, casa: 1, negocio: { ...parada.negocio!, licencas: [] } });
    expect(recusa(semLicenca.fazer({ tipo: 'mudarRotacao', setor: hortas[0]!.id, culturas: ['alface', 'milho'] }))).toBe('licencaNaoOferecida');
  });
});

describe('energia', () => {
  function comMoinho(energia: number) {
    const m = mesa();
    comEnergia(m);
    por(m, 'bateria');
    m.estado = { ...m.estado, natureza: { ...m.estado.natureza!, energia: { quanto: energia, em: comoTempoDeJogo(0) } }, negocio: { ...m.estado.negocio!, paiol: { milho: 12 } } };
    m.fazer({ tipo: 'reservarFabrica', fabrica: 'moinho', reserva: 0 });
    m.fazer({ tipo: 'fazerNaFabrica', receita: 'fuba', vezes: 4 });
    return m;
  }

  it('fornada com energia gasta e rende 25% a mais; sem energia, é a de hoje', () => {
    const com = comMoinho(ENERGIA_DA_FORNADA + 3);
    expect(com.estado.industria!.fabricas[0]!.fornada).toMatchObject({ vezes: 4, energia: true });
    expect(com.estado.natureza!.energia.quanto).toBe(3);
    com.depois(60);
    com.fazer({ tipo: 'passarTempo' });
    expect(com.estado.negocio!.paiol.fuba).toBe(5);

    const sem = comMoinho(ENERGIA_DA_FORNADA - 1);
    expect(sem.estado.industria!.fabricas[0]!.fornada!.energia).toBeUndefined();
    sem.depois(60);
    sem.fazer({ tipo: 'passarTempo' });
    expect(sem.estado.negocio!.paiol.fuba).toBe(4);
  });

  it('o paiol que recebe só uma parte não conta a sobra duas vezes, e vender no meio devolve o que entrou', () => {
    const m = comMoinho(ENERGIA_DA_FORNADA);
    const cabe = regras.situacaoDoPaiol(m.estado)!.cabe;
    m.estado = { ...m.estado, negocio: { ...m.estado.negocio!, paiol: { alface: cabe - 2 } }, cesto: {} };
    m.depois(60);
    m.fazer({ tipo: 'passarTempo' });
    expect(m.estado.negocio!.paiol.fuba).toBe(2);
    m.fazer({ tipo: 'pegar', produto: 'alface' });
    expect(m.estado.negocio!.paiol.fuba).toBe(5);

    const meio = comMoinho(ENERGIA_DA_FORNADA);
    meio.fazer({ tipo: 'venderFabrica', fabrica: 'moinho' });
    expect(meio.estado.negocio!.paiol.milho).toBe(12);
  });
});

describe('o painel da área conta a água e a rotação', () => {
  const painel = (e: Estado, id: number) => regras.painelDoSetor(e, id, em as never)!;
  const lenta = parada.campo!.setores.find((s) => s.tipo === 'horta' && s.cultura === 'cafe')!;

  it('com irrigação a área rende mais e pede mais gente', () => {
    const m = mesa();
    const antes = painel(m.estado, lenta.id);
    por(m, 'poco', livre(m.estado, 'poco', (c) => !lenta.quartos.includes(quartoDe(c))));
    expect(painel(m.estado, lenta.id).porMinuto).toBe(antes.porMinuto);
    for (const q of lenta.quartos.slice(0, 2)) por(m, 'irrigador', livre(m.estado, 'irrigador', (c) => quartoDe(c) === q));
    expect(servicoDaArea(m.estado, lenta)).toBeGreaterThan(servicoDaArea(parada, lenta));
    // Com a água no fim, menos gente basta do que com ela cheia.
    const cheia = { ...m.estado, natureza: { ...m.estado.natureza!, agua: { ...m.estado.natureza!.agua, quanto: 100 } } };
    expect(servicoDaArea(cheia, lenta)).toBeGreaterThanOrEqual(servicoDaArea(m.estado, lenta));
  });

  it('escolher uma cultura desliga a rotação; mudar o nome, não', () => {
    const m = mesa();
    m.fazer({ tipo: 'mudarRotacao', setor: lenta.id, culturas: ['cafe', 'feijao'] });
    const dela = () => m.estado.campo!.setores.find((s) => s.id === lenta.id)!;
    expect(servicoDaArea(m.estado, dela())).toBeGreaterThan(servicoDaArea(parada, lenta));
    m.fazer({ tipo: 'mudarSetor', setor: lenta.id, nome: 'Café bom' });
    expect(dela().rotacao).toEqual(['cafe', 'feijao']);
    m.fazer({ tipo: 'mudarSetor', setor: lenta.id, cultura: 'cafe' });
    expect(dela().rotacao).toBeUndefined();
  });
});
describe('solo e rotação', () => {
  const colher = (s: SoloVivo, cultura: IdCultura, n: number) => {
    for (let i = 0; i < n; i++) anotarColheita(s, cultura);
    return s;
  };
  const novo = (): SoloVivo => ({ forca: 0, ultima: 'milho', vezes: 0 });

  it('trocar sobe (feijão o dobro) até o teto, repetir desce até 0 e misturar não rende', () => {
    const s = colher(novo(), 'milho', SOLO.troca);
    expect(colher(s, 'cenoura', 1).forca).toBe(SOLO.ganho);
    colher(s, 'cenoura', SOLO.troca - 1);
    expect(colher(s, 'feijao', 1).forca).toBe(3 * SOLO.ganho);
    for (let i = 0; i < 20; i++) colher(colher(s, 'milho', SOLO.troca), 'feijao', SOLO.troca);
    expect(s.forca).toBe(SOLO.teto);
    colher(s, s.ultima, SOLO.cansa * 30);
    expect(s.forca).toBe(0);
    const misto = novo();
    for (let i = 0; i < 500; i++) colher(colher(misto, 'milho', 1), 'cenoura', 1);
    expect(misto.forca).toBe(0);
  });

  it('a força só soma: a unidade a mais sai em cerca de `forca`% das colheitas', () => {
    let mais = 0;
    for (let i = 0; i < 1000; i++) if (sobraDoSolo(30, i * 977, i % 12, i % 7)) mais++;
    expect(mais).toBeGreaterThan(220);
    expect(mais).toBeLessThan(380);
    expect(sobraDoSolo(0, 5, 1, 1)).toBe(false);
  });

  it('liga e desliga a rotação, e quem trabalha na horta planta a seguinte', () => {
    const m = mesa();
    const setor = m.estado.campo!.setores.find((s) => s.tipo === 'horta')!;
    expect(recusa(m.fazer({ tipo: 'mudarRotacao', setor: 999, culturas: ['milho', 'feijao'] }))).toBe('semArea');
    const igual = m.estado;
    m.fazer({ tipo: 'mudarRotacao', setor: setor.id, culturas: ['milho'] });
    m.fazer({ tipo: 'mudarRotacao', setor: setor.id, culturas: ['milho', 'milho'] });
    expect(m.estado.campo).toBe(igual.campo);
    m.fazer({ tipo: 'mudarRotacao', setor: setor.id, culturas: ['milho', 'feijao'] });
    expect(m.estado.campo!.setores.find((s) => s.id === setor.id)!.rotacao).toEqual(['milho', 'feijao']);
    m.fazer({ tipo: 'mudarRotacao', setor: setor.id, culturas: [] });
    expect(m.estado.campo!.setores.find((s) => s.id === setor.id)!.rotacao).toBeUndefined();

    // Um plantador só, com o quarto inteiro preparado, e a última colheita de milho.
    const quarto: ChaveQuarto = setor.quartos[0]!;
    m.fazer({ tipo: 'mudarRotacao', setor: setor.id, culturas: ['milho', 'feijao'] });
    for (let i = 0; i < 36; i++) canteiro(m, quadradoDoQuarto(quarto, i));
    const planta: Estado['gente'] = { alojamento: 0, ajudantes: [{ funcao: 'plantar', cultura: 'alface', area: [quarto], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: comoTempoDeJogo(0), cursor: 0, feito: 0, contratadoEm: comoTempoDeJogo(0) }] };
    m.estado = { ...m.estado, gente: planta, natureza: { obras: [], agua: { quanto: 0, em: comoTempoDeJogo(0) }, energia: { quanto: 0, em: comoTempoDeJogo(0) }, solo: { [quarto]: { forca: 0, ultima: 'milho', vezes: 20 } } } };
    m.depois(600);
    m.fazer({ tipo: 'passarTempo' });
    const plantadas = Array.from({ length: 36 }, (_, i) => quadrado(m.estado, quadradoDoQuarto(quarto, i)).planta?.cultura).filter(Boolean);
    expect(plantadas.length).toBeGreaterThan(10);
    expect(new Set(plantadas)).toEqual(new Set(['feijao']));
  }, 60_000);

  it('colher de mão conta para o solo, e árvore não', () => {
    const m = mesa();
    const alvo = terra(m.estado).find((c) => regras.previaDaObra(m.estado, 'irrigador', c).pode)!;
    canteiro(m, alvo, { cultura: 'milho', plantadaEm: comoTempoDeJogo(0), regadaEm: null });
    m.estado = { ...m.estado, cesto: {} };
    m.fazer({ tipo: 'colher', alvos: [alvo] });
    expect(Object.values(m.estado.natureza!.solo)).toEqual([{ forca: 0, ultima: 'milho', vezes: 1 }]);
    expect(m.estado.natureza!.obras).toEqual([]);
  });
});

describe('tudo junto', () => {
  const pronta = congelar(comNatureza(salvo, em));

  it('com o jogo fechado dá o mesmo que com ele aberto', () => {
    expect(pronta.natureza!.obras.length).toBeGreaterThan(20);
    const aoVivo = passar(regras, pronta, 0, 2 * 3600, 7);
    const deUmaVez = passar(regras, pronta, 0, 2 * 3600, 2 * 3600);
    expect(Object.keys(aoVivo.natureza!.solo).length).toBeGreaterThan(10);
    expect(Object.values(aoVivo.natureza!.solo).some((s) => s!.forca > 0)).toBe(true);
    expect(deUmaVez.natureza).toEqual(aoVivo.natureza);
    expect(deUmaVez.negocio!.paiol).toEqual(aoVivo.negocio!.paiol);
    expect(deUmaVez.industria).toEqual(aoVivo.industria);
    expect(deUmaVez.lotes).toEqual(aoVivo.lotes);
    expect(deUmaVez.moedas).toBe(aoVivo.moedas);
  }, 60_000);

  it('salva e abre igual, na versão 13, e recusa o que não faz sentido', () => {
    const e = passar(regras, pronta, 0, 600, 20);
    const pacote = JSON.parse(JSON.stringify(empacotar(e, 1, FORMATO_ATUAL))) as ProgressoBruto;
    expect(pacote.versao).toBe(13);
    expect(desempacotar(pacote, FORMATO_ATUAL)).toEqual(e);
    const cabecalho = pacote.cabecalho as { natureza: { obras: object[]; agua: object; solo: object }; campo: { setores: object[] } };
    const { natureza, campo } = cabecalho;
    for (const ruim of [
      { natureza: { ...natureza, obras: [natureza.obras[0], natureza.obras[0]] } },
      { natureza: { ...natureza, agua: { quanto: -1, em: 0 } } },
      { natureza: { ...natureza, solo: { '0,0:0': { forca: 99, ultima: 'milho', vezes: 1 } } } },
      { campo: { ...campo, setores: [{ ...campo.setores[0], rotacao: ['milho'] }] } },
    ]) {
      expect(() => desempacotar({ ...pacote, cabecalho: { ...cabecalho, ...ruim } }, FORMATO_ATUAL)).toThrow();
    }
  }, 60_000);

  it('a versão 12 abre na 13 sem nada novo', () => {
    const doze = ler(12);
    expect(doze.versao).toBe(12);
    const aberto = desempacotar(doze, FORMATO_ATUAL);
    expect(aberto).toEqual(salvo);
    expect(aberto.natureza).toBeUndefined();
  });

  it('o mapa devolve o mesmo objeto enquanto nada muda, e o pior ponto diz o que fazer', () => {
    const m = mesa();
    const agua = regras.mapaColorido(m.estado, 'agua');
    expect(agua.manchas.length).toBeGreaterThan(20);
    expect(agua.pior!.conselho).toMatchObject({ tipo: 'porObra', obra: 'poco' });
    expect(regras.mapaColorido(m.estado, 'agua')).toBe(agua);
    m.depois(30);
    m.fazer({ tipo: 'passarTempo' });
    expect(regras.mapaColorido(m.estado, 'agua')).toBe(agua);
    por(m, 'poco');
    expect(regras.mapaColorido(m.estado, 'agua').pior!.conselho).toMatchObject({ tipo: 'porObra', obra: 'irrigador' });
    expect(regras.mapaColorido(m.estado, 'solo').pior!.conselho).toMatchObject({ tipo: 'ligarRotacao' });
    comEnergia(m);
    const placa = por(m, 'placa', livre(m.estado, 'placa', (c) => regras.previaDaObra(m.estado, 'placa', c).aproveita < 1));
    expect(regras.mapaColorido(m.estado, 'energia').pior!.conselho).toEqual({ tipo: 'mudarObra', obra: placa });
  });

  it('desfazer volta a obra e a rotação, e em pausa dá para organizar', () => {
    const jogo = criarJogo(regras, parada);
    const setor = parada.campo!.setores.find((s) => s.tipo === 'horta')!;
    for (const acao of [
      { tipo: 'porObra', obra: 'poco', canto: livre(parada, 'poco') },
      { tipo: 'mudarRotacao', setor: setor.id, culturas: ['milho', 'feijao'] },
    ] as const) {
      const foi = jogo.estado;
      jogo.comecarGesto();
      jogo.executar({ em, ...acao } as Acao);
      expect(jogo.estado).not.toBe(foi);
      expect(jogo.desfazer(em)).toBe(true);
      expect(jogo.estado.natureza).toEqual(foi.natureza);
      expect(jogo.estado.campo).toEqual(foi.campo);
    }
    const parado = regras.aplicar(parada, { tipo: 'pausar', em }).estado;
    const r = regras.aplicar(parado, { tipo: 'porObra', em: em + 1000, obra: 'poco', canto: livre(parado, 'poco') });
    expect(recusa(r.eventos)).toBeUndefined();
    expect(r.estado.natureza!.obras).toHaveLength(1);
  });
});
