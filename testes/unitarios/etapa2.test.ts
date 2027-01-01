import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  comoTempoDeJogo,
  repetir,
  tempoDeJogo,
  type Acao,
  type Estado,
  type Evento,
  type Negocio,
} from '../../src/contratos';
import { XP_DOS_NIVEIS } from '../../src/dados';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';

const regras = criarRegras({ gerarLote, etapa2: true });
const antigas = criarRegras({ gerarLote });
const COMECO = Date.UTC(2026, 0, 1);

/** Casa com varanda, lote inteiro e os pedidos já abertos. */
function aberta(mudou: Partial<Estado> = {}): Estado {
  const inicio: Estado = { ...regras.estadoInicial(7, COMECO), casa: 3, quartos: [true, true, true, true], ...mudou };
  const aberto = regras.aplicar(inicio, { tipo: 'passarTempo', em: COMECO }).estado;
  // Os primeiros pedidos já chegados.
  const quadro = aberto.negocio!.quadro.map((v) => ({ ...v, chegaEm: tempoDeJogo(aberto.relogio, COMECO) }));
  return com(aberto, { quadro });
}
const com = (e: Estado, mudou: Partial<Negocio>): Estado => ({ ...e, negocio: { ...e.negocio!, ...mudou } });
const motivos = (eventos: readonly Evento[]) => eventos.flatMap((e) => (e.tipo === 'recusou' ? [e.motivo] : []));
const agora = (e: Estado, em = COMECO) => tempoDeJogo(e.relogio, em);
/** Cesto com tudo que o pedido da vaga pede. */
const paraEntregar = (e: Estado, vaga = 0): Estado => ({ ...e, cesto: { ...e.negocio!.quadro[vaga]!.pedido.itens } });

describe('Etapa 2 desligada', () => {
  it('não abre nada e recusa as ações novas', () => {
    const casa3: Estado = { ...antigas.estadoInicial(7, COMECO), casa: 3 };
    for (const acao of [
      { tipo: 'guardar' },
      { tipo: 'melhorarPaiol' },
      { tipo: 'entregarPedido', vaga: 0 },
      { tipo: 'trocarPedido', vaga: 0 },
      { tipo: 'comprarLicenca', cultura: 'tomate' },
    ] as const) {
      const r = antigas.aplicar(casa3, { ...acao, em: COMECO });
      expect(r.estado.negocio).toBeUndefined();
      expect(motivos(r.eventos)).toHaveLength(1);
    }
  });
});

describe('pedidos', () => {
  it('abrem na casa com varanda, três, e sempre iguais para a mesma fazenda', () => {
    expect(regras.aplicar(regras.estadoInicial(7, COMECO), { tipo: 'passarTempo', em: COMECO }).estado.negocio).toBeUndefined();
    const e = aberta();
    expect(e.negocio!.quadro).toHaveLength(3);
    expect(aberta().negocio).toEqual(e.negocio);
    for (const { pedido } of e.negocio!.quadro) {
      expect(Object.keys(pedido.itens).length).toBeGreaterThanOrEqual(1);
      for (const produto of Object.keys(pedido.itens)) expect(['alface', 'cenoura', 'milho']).toContain(produto);
    }
  });

  it('ganham o quarto no quadro com o sobrado, e a fazenda com casa além do casarão abre de novo', () => {
    const r = regras.aplicar({ ...aberta(), moedas: 1_000_000 }, { tipo: 'melhorarCasa', em: COMECO });
    expect(r.estado.casa).toBe(4);
    expect(r.estado.negocio!.quadro).toHaveLength(4);
    const longe: Estado = { ...r.estado, casa: 12 };
    expect(desempacotar(JSON.parse(JSON.stringify(empacotar(longe, COMECO, FORMATO_ATUAL))), FORMATO_ATUAL).casa).toBe(12);
  });

  it('saem na caminhonete, pagam na volta e não pagam duas vezes', () => {
    const e = paraEntregar(aberta());
    const { pedido } = e.negocio!.quadro[0]!;
    const saiu = regras.aplicar(e, { tipo: 'entregarPedido', vaga: 0, em: COMECO });
    expect(saiu.estado.moedas).toBe(e.moedas);
    expect(saiu.estado.cesto).toEqual({});
    expect(saiu.estado.viagem).toMatchObject({ moedas: pedido.moedas, pedido: true });
    const volta = regras.viagemVoltaEm(saiu.estado)!;
    const chegou = regras.aplicar(saiu.estado, { tipo: 'passarTempo', em: volta });
    expect(chegou.estado.moedas).toBe(e.moedas + pedido.moedas);
    expect(chegou.estado.negocio!.experiencia).toBe(pedido.experiencia);
    expect(chegou.eventos.map((ev) => ev.tipo)).toContain('pedidoPago');
    expect(regras.aplicar(chegou.estado, { tipo: 'passarTempo', em: volta + 1 }).estado.moedas).toBe(chegou.estado.moedas);
  });

  it('o novo chega depois, e trocar demora 2 minutos', () => {
    const trocado = regras.aplicar(aberta(), { tipo: 'trocarPedido', vaga: 1, em: COMECO }).estado;
    expect(regras.pedidos(trocado, agora(trocado, COMECO + 119_000))[1]!.jaChegou).toBe(false);
    expect(regras.pedidos(trocado, agora(trocado, COMECO + 120_000))[1]!.jaChegou).toBe(true);
    const cedo = regras.aplicar(trocado, { tipo: 'trocarPedido', vaga: 1, em: COMECO + 1000 });
    expect(motivos(cedo.eventos)).toEqual(['pedidoIndisponivel']);
  });

  it('sem produto, não entrega nada', () => {
    const e = aberta();
    const r = regras.aplicar(e, { tipo: 'entregarPedido', vaga: 0, em: COMECO });
    expect(motivos(r.eventos)).toEqual(['faltaProduto']);
    expect(r.estado.viagem).toBeNull();
  });
});

describe('paiol', () => {
  it('guarda o que cabe e deixa o resto no cesto', () => {
    const e = { ...aberta(), cesto: { alface: 50, milho: 30 } };
    const r = regras.aplicar(e, { tipo: 'guardar', em: COMECO }).estado;
    expect(r.negocio!.paiol).toEqual({ alface: 50, milho: 10 });
    expect(r.cesto).toEqual({ milho: 20 });
    expect(regras.situacaoDoPaiol(r)).toMatchObject({ usado: 60, cabe: 60, quaseCheio: true });
    expect(motivos(regras.aplicar(r, { tipo: 'guardar', em: COMECO }).eventos)).toEqual(['paiolCheio']);
  });

  it('a venda leva só o cesto; o paiol fica', () => {
    const e = com({ ...aberta(), cesto: { alface: 5 } }, { paiol: { alface: 7 } });
    const r = regras.aplicar(e, { tipo: 'vender', em: COMECO }).estado;
    expect(r.viagem!.itens).toEqual({ alface: 5 });
    expect(r.cesto).toEqual({});
    expect(r.negocio!.paiol).toEqual({ alface: 7 });
    expect(motivos(regras.aplicar(e, { tipo: 'vender', itens: { alface: 8 }, em: COMECO }).eventos)).toEqual(['faltaProduto']);
    const vazio = com({ ...aberta(), cesto: {} }, { paiol: { alface: 7 } });
    expect(motivos(regras.aplicar(vazio, { tipo: 'vender', em: COMECO }).eventos)).toEqual(['cestoVazio']);
  });

  it('pegar traz de volta até onde couber no cesto', () => {
    const cabem = regras.tamanhoDoCesto(aberta());
    const e = com({ ...aberta(), cesto: { milho: cabem - 3 } }, { paiol: { alface: 7 } });
    const r = regras.aplicar(e, { tipo: 'pegar', produto: 'alface', em: COMECO }).estado;
    expect(r.cesto).toEqual({ milho: cabem - 3, alface: 3 });
    expect(r.negocio!.paiol).toEqual({ alface: 4 });
    expect(motivos(regras.aplicar(r, { tipo: 'pegar', produto: 'alface', em: COMECO }).eventos)).toEqual(['cestoCheio']);
    expect(motivos(regras.aplicar(r, { tipo: 'pegar', produto: 'tomate', em: COMECO }).eventos)).toEqual(['faltaProduto']);
  });

  it('o pedido gasta primeiro o paiol', () => {
    const base = paraEntregar(com(aberta(), { licencas: ['tomate'] }));
    const pedido = base.negocio!.quadro[0]!.pedido.itens;
    const e = com({ ...base, cesto: { ...pedido } }, { paiol: { ...pedido } });
    const r = regras.aplicar(e, { tipo: 'entregarPedido', vaga: 0, em: COMECO }).estado;
    expect(r.cesto).toEqual(pedido);
    expect(r.negocio!.paiol).toEqual({});
  });
});

describe('preço que varia', () => {
  it('cai até 70% com muita venda e volta com o tempo', () => {
    const e = { ...aberta(), cesto: { milho: 2000 } };
    const vendido = regras.aplicar(e, { tipo: 'vender', em: COMECO }).estado;
    const base = regras.precoDeHoje(e, 'milho', agora(e));
    const depois = regras.precoDeHoje(vendido, 'milho', agora(vendido));
    expect(depois.parte / base.parte).toBeCloseTo(0.7, 5);
    expect(regras.precoDeHoje(vendido, 'milho', comoTempoDeJogo(agora(vendido) + 10 * 60_000)).parte).toBeCloseTo(base.parte, 5);
  });

  it('um produto por dia tem procura a 130%', () => {
    const e = aberta();
    const hoje = (['alface', 'cenoura', 'milho'] as const).map((p) => regras.precoDeHoje(e, p, agora(e)));
    expect(hoje.filter((p) => p.procura)).toHaveLength(1);
    expect(hoje.find((p) => p.procura)!.parte).toBeCloseTo(1.3, 5);
  });
});

describe('níveis e licenças', () => {
  it('cada nível oferece duas, e a que sobra volta no seguinte', () => {
    let e: Estado = { ...com(aberta(), { experiencia: XP_DOS_NIVEIS[0]! }), moedas: 10_000 };
    expect(regras.ofertaDeLicenca(e)!.culturas).toEqual(['tomate', 'batata']);
    e = regras.aplicar(e, { tipo: 'comprarLicenca', cultura: 'batata', em: COMECO }).estado;
    expect(e.negocio!.licencas).toEqual(['batata']);
    expect(regras.ofertaDeLicenca(e)!.culturas).toEqual([]);
    e = com(e, { experiencia: XP_DOS_NIVEIS[1]! });
    expect(regras.ofertaDeLicenca(e)!.culturas).toEqual(['tomate', 'feijao']);
    expect(regras.culturasLiberadas(e)).toEqual(['alface', 'cenoura', 'milho', 'batata']);
  });

  it('colher dá experiência e planta nova se planta', () => {
    const alvos = Array.from({ length: 10 }, (_, x) => ({ x, y: 1 }));
    const acoes: Acao[] = [
      { tipo: 'limpar', alvos, em: COMECO },
      { tipo: 'preparar', alvos, em: COMECO },
      { tipo: 'plantar', cultura: 'tomate', alvos, em: COMECO },
      { tipo: 'colher', alvos, em: COMECO + 60_000 },
    ];
    const fim = repetir(regras, { ...com(aberta(), { licencas: ['tomate'] }), moedas: 500 }, acoes);
    expect(fim.cesto).toEqual({ tomate: 10 });
    expect(fim.negocio!.experiencia).toBe(1);
  });
});

describe('quem já jogava', () => {
  it.each(globSync('testes/progressos/*.json'))('%s: ganha paiol, quadro e nível sem perder nada', (arquivo) => {
    const antes = desempacotar(JSON.parse(readFileSync(arquivo, 'utf8')), FORMATO_ATUAL);
    const em = antes.relogio.ultimaHora;
    const { estado } = regras.aplicar(antes, { tipo: 'passarTempo', em });
    expect(estado.lotes).toBe(antes.lotes);
    expect(estado.melhorias).toEqual(antes.melhorias);
    if (antes.casa < 3) return expect(estado.negocio).toBeUndefined();
    expect(estado.negocio!.quadro).toHaveLength(antes.negocio?.quadro.length ?? 3);
    const lotes = Object.values(antes.lotes).filter((l) => l.dono).length;
    if (lotes > 5) expect(regras.situacaoDoNivel(estado)!.nivel).toBeGreaterThan(1);
  });

  it('o paiol não tem nível máximo, e do 60 em diante o pedido para de crescer', () => {
    const pedidoNoNivel = (nivelDoPaiol: number) => {
      const e = com(aberta({ moedas: 10_000_000 }), { nivelDoPaiol });
      expect(regras.aplicar(e, { tipo: 'melhorarPaiol', em: COMECO }).estado.negocio!.nivelDoPaiol).toBe(nivelDoPaiol + 1);
      return regras.aplicar(e, { tipo: 'trocarPedido', vaga: 0, em: COMECO }).estado;
    };
    const noSessenta = pedidoNoNivel(60);
    const noDuzentos = pedidoNoNivel(200);
    expect(regras.situacaoDoPaiol(noDuzentos)!.cabe).toBeGreaterThan(regras.situacaoDoPaiol(noSessenta)!.cabe);
    const depois = (e: Estado) => regras.aplicar(e, { tipo: 'passarTempo', em: COMECO + 600_000 }).estado.negocio!.quadro[0]!.pedido;
    expect(depois(noDuzentos)).toEqual(depois(noSessenta));
  });

  it('quem está no máximo tem o que comprar além de terra', () => {
    const antes = desempacotar(JSON.parse(readFileSync('testes/progressos/etapa-1.json', 'utf8')), FORMATO_ATUAL);
    const em = antes.relogio.ultimaHora;
    let estado = regras.aplicar(antes, { tipo: 'arrumarGalinheiro', em }).estado;
    expect(regras.situacaoDoPaiol(estado)!.precoDaMelhoria).not.toBeNull();
    expect(regras.ofertaDeLicenca(estado)!.culturas.length).toBeGreaterThan(0);
    // As vagas além das 8 da casa vêm com os pedidos, cada uma mais cara.
    let preco = 0;
    estado = { ...estado, moedas: 1_000_000 };
    for (let i = 0; i < 20; i++) {
      const agora = regras.precoDaGalinha(estado)!;
      expect(agora).toBeGreaterThan(preco);
      preco = agora;
      estado = regras.aplicar(estado, { tipo: 'comprarGalinha', em }).estado;
    }
    expect(estado.galinheiro.galinhas).toHaveLength(21);
  });

  it('o que é novo vai e volta pelo salvamento', () => {
    let e = paraEntregar(com(aberta(), { licencas: ['tomate'], paiol: { tomate: 3 } }));
    e = regras.aplicar(e, { tipo: 'entregarPedido', vaga: 0, em: COMECO }).estado;
    e = { ...e, cesto: { ...e.cesto, tomate: 1 } };
    e = regras.aplicar(e, { tipo: 'vender', itens: { tomate: 1 }, em: COMECO + 60_000 }).estado;
    expect(e.viagem).not.toBeNull();
    const texto = JSON.stringify(empacotar(e, COMECO, FORMATO_ATUAL));
    expect(desempacotar(JSON.parse(texto), FORMATO_ATUAL)).toEqual(e);
  });
});
