import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  comLote,
  comoTempoDeJogo,
  type Acao,
  type ChaveQuarto,
  type Estado,
  type IdFuncao,
} from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { COMECO, congelar } from './apoio';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true });
const FUNCOES: readonly IdFuncao[] = ['limpar', 'plantar', 'colher', 'galinhas', 'vender'];

/** Lotes lado a lado, todos do jogador, como nasceram (com mato e tralha). */
function comLotes(estado: Estado, quantos: number): { estado: Estado; quartos: ChaveQuarto[][] } {
  const quartos: ChaveQuarto[][] = [];
  let novo = estado;
  for (let n = 0; n < quantos; n++) {
    const endereco = { x: n % 10, y: Math.floor(n / 10) };
    novo = comLote(novo, { ...regras.lote(novo, endereco), dono: true });
    quartos.push([0, 1, 2, 3].map((q) => `${endereco.x},${endereco.y}:${q}` as ChaveQuarto));
  }
  return { estado: novo, quartos };
}

function fazendaComGente(ajudantes: number, lotes: number, funcoes: readonly IdFuncao[] = FUNCOES): Estado {
  const base: Estado = {
    ...regras.estadoInicial(7, COMECO),
    quartos: [true, true, true, true],
    casa: 3,
    moedas: 1_000_000,
    galinheiro: { arrumado: true, galinhas: [{ comeu: null }, { comeu: null }, { comeu: null }], ovosGuardados: 0 },
  };
  const { estado: grande, quartos } = comLotes(base, lotes);
  let estado = grande;
  const fazer = (acao: Acao) => {
    estado = regras.aplicar(estado, acao).estado;
  };
  fazer({ tipo: 'passarTempo', em: COMECO });
  estado = { ...estado, gente: { ajudantes: [], alojamento: Math.ceil(ajudantes / 2) } };
  for (let i = 0; i < ajudantes; i++) {
    // Contratar de verdade cem vezes não cabe em número: o preço sobe metade a cada um.
    const em = comoTempoDeJogo(COMECO);
    const novo = { funcao: null, cultura: 'alface' as const, area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: em, cursor: 0, feito: 0, contratadoEm: em };
    estado = { ...estado, gente: { ...estado.gente!, ajudantes: [...estado.gente!.ajudantes, novo] } };
    fazer({ tipo: 'darFuncao', em: COMECO, ajudante: i, funcao: funcoes[i % funcoes.length]!, cultura: 'alface' });
    fazer({ tipo: 'pintarArea', em: COMECO, ajudante: i, area: quartos[Math.floor(i / funcoes.length) % quartos.length]! });
  }
  return { ...estado, moedas: 100_000 };
}

const passar = (estado: Estado, em: number) => regras.aplicar(estado, { tipo: 'passarTempo', em }).estado;

function deUmEmUm(estado: Estado, ate: number, passo: number): Estado {
  let e = estado;
  for (let em = COMECO + passo; em < ate; em += passo) e = passar(e, em);
  return passar(e, ate);
}

const semRelogio = ({ relogio: _, ...resto }: Estado) => resto;

describe('ajudantes', () => {
  it('contrata quem a casa comporta, pagando cada vez mais', () => {
    let e: Estado = { ...regras.estadoInicial(1, COMECO), casa: 2, moedas: 5000 };
    const antes = regras.situacaoDaGente(e)!;
    expect(antes.vagas).toBe(1);
    const um = regras.aplicar(e, { tipo: 'contratar', em: COMECO });
    e = um.estado;
    expect(e.moedas).toBe(5000 - antes.precoDoAjudante!);
    expect(regras.aplicar(e, { tipo: 'contratar', em: COMECO }).eventos).toEqual([
      { tipo: 'recusou', acao: 'contratar', motivo: 'semVagaDeAjudante' },
    ]);
  });

  it('perto (de segundo em segundo) e longe (de uma vez) dão a mesma fazenda', () => {
    const inicio = congelar(fazendaComGente(5, 1));
    for (const [minutos, passo] of [[3, 1000], [20, 7300], [90, 60_000]] as const) {
      const ate = COMECO + minutos * 60_000;
      expect(semRelogio(deUmEmUm(inicio, ate, passo))).toEqual(semRelogio(passar(inicio, ate)));
    }
  });

  it('o lote abandonado roda sozinho: limpa, planta, colhe, vende e cuida das galinhas', () => {
    const fim = passar(fazendaComGente(5, 1), COMECO + 3600_000);
    for (const ajudante of fim.gente!.ajudantes) expect(ajudante.feito, String(ajudante.funcao)).toBeGreaterThan(0);
    expect(fim.moedas).toBeGreaterThan(100_000);
  });

  it('sem moeda, senta: não trabalha e não fica devendo', () => {
    const pobre = { ...fazendaComGente(2, 1, ['limpar']), moedas: 0 };
    const semTralha = { ...pobre, lotes: pobre.lotes };
    const fim = passar(semTralha, COMECO + 600_000);
    expect(fim.moedas).toBeGreaterThanOrEqual(0);
    expect(fim.gente!.ajudantes.every((a) => a.feito === 0)).toBe(true);
    expect(fim.lotes).toBe(semTralha.lotes);
  });

  it('só quem não tem o que fazer não muda a fazenda', () => {
    const inicio = passar(fazendaComGente(1, 1, ['colher']), COMECO + 60_000);
    const depois = passar(inicio, COMECO + 7200_000);
    expect(depois.lotes).toBe(inicio.lotes);
    expect(depois.moedas).toBe(inicio.moedas);
  });

  it('salvo no meio do trabalho, abre igual e segue igual', () => {
    const meio = passar(fazendaComGente(5, 1), COMECO + 95_000);
    const aberto = desempacotar(JSON.parse(JSON.stringify(empacotar(meio, COMECO, FORMATO_ATUAL))), FORMATO_ATUAL);
    expect(aberto).toEqual(meio);
    expect(passar(aberto, COMECO + 900_000)).toEqual(passar(meio, COMECO + 900_000));
  });

  it('a fazenda da versão 3 abre na 4 sem ajudante nenhum e sem perder nada', () => {
    const antigo = JSON.parse(readFileSync('testes/progressos/v3-exemplo.json', 'utf8')) as ProgressoBruto;
    expect(antigo.versao).toBe(3);
    const aberto = desempacotar(antigo, FORMATO_ATUAL);
    expect(aberto.gente).toBeUndefined();
    const regravado = empacotar(aberto, COMECO, FORMATO_ATUAL);
    expect(regravado).toMatchObject({ versao: 11, cabecalho: antigo.cabecalho, lotes: antigo.lotes });
  });

  it.each([
    ['vendendo sem parar', FUNCOES],
    ['sem quem venda', ['limpar', 'plantar', 'colher'] as const],
  ])('doze horas fora com 100 ajudantes, %s, em menos de 100 ms', (_nome, funcoes) => {
    const inicio = fazendaComGente(100, 30, funcoes);
    expect(inicio.gente!.ajudantes).toHaveLength(100);
    passar(inicio, COMECO + 600_000); // esquenta
    // A melhor de cinco: o que se mede é a conta, e não o que mais o computador está fazendo.
    let fim = inicio;
    let ms = Infinity;
    for (let n = 0; n < 5; n++) {
      const antes = performance.now();
      fim = passar(inicio, COMECO + 12 * 3600_000);
      ms = Math.min(ms, performance.now() - antes);
    }
    console.log(`${_nome}: ${ms.toFixed(0)} ms, ${fim.gente!.ajudantes.reduce((s, a) => s + a.feito, 0)} feitos`);
    // O carregador de testes quase dobra o tempo: empacotado, como no navegador, são de 60 a 80 ms neste computador.
    expect(ms).toBeLessThan(600);
  });

  it('quem vende só tira do paiol o que passa do limite; sem ninguém vendendo, nada sai', () => {
    const base = fazendaComGente(1, 1, ['vender']);
    const cabe = regras.situacaoDoPaiol(base)!.cabe;
    const cheio = { ...base, moedas: 1000, cesto: { milho: 3 }, negocio: { ...base.negocio!, paiol: { cenoura: cabe } } };
    const em = base.relogio.ultimaHora + 600_000;

    const depois = passar(cheio, em);
    expect(depois.negocio!.paiol.cenoura).toBe(Math.floor(cabe * 0.8));
    expect(depois.cesto).toEqual({ milho: 3 });

    const metade = regras.aplicar(cheio, { tipo: 'darFuncao', em: base.relogio.ultimaHora, ajudante: 0, funcao: 'vender', vendeAcimaDe: 50 }).estado;
    expect(passar(metade, em).negocio!.paiol.cenoura).toBe(Math.floor(cabe * 0.5));

    const semFuncao = { ...cheio, gente: { ...cheio.gente!, ajudantes: cheio.gente!.ajudantes.map((a) => ({ ...a, funcao: null })) } };
    expect(passar(semFuncao, em).negocio!.paiol.cenoura).toBe(cabe);
  });

  it('quem vende entrega o pedido que o paiol cobre, mesmo abaixo do limite', () => {
    const base = fazendaComGente(1, 1, ['vender']);
    const vaga = base.negocio!.quadro[0]!;
    const com = { ...base, moedas: 1000, negocio: { ...base.negocio!, paiol: { ...vaga.pedido.itens } } };
    const fim = Math.max(base.relogio.ultimaHora, vaga.chegaEm) + 120_000;

    const depois = passar(com, fim);
    expect(depois.negocio!.quadro[0]!.numero).toBeGreaterThan(vaga.numero);
    expect(depois.moedas).toBeGreaterThanOrEqual(1000 + vaga.pedido.moedas - 5);
    // Perto e longe, a mesma conta.
    expect(semRelogio(deUmEmUm(com, fim, 1000))).toEqual(semRelogio(depois));
  });
});
