import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LADO_DO_LOTE, QUINTAL_PADRAO, noQuintalDaCasa, quadradoDoQuarto, type Acao, type ChaveQuarto, type Estado } from '../../src/contratos';
import { DADOS_DAS_CULTURAS, SUCATA } from '../../src/dados';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar, type ProgressoBruto } from '../../src/salvar/formato';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const em = 1_800_000_000_000;
const faz = (e: Estado, ...acoes: Acao[]): Estado => acoes.reduce((s, a) => regras.aplicar(s, a).estado, e);
const recusas = (e: Estado, acao: Acao) => regras.aplicar(e, acao).eventos.flatMap((x) => (x.tipo === 'recusou' ? [x.motivo] : []));

const inteira = (): Estado => faz({ ...regras.estadoInicial(7, em), moedas: 1_000_000, casa: 3, quartos: [true, true, true, true] } as Estado, { tipo: 'passarTempo', em });
const fazenda = (): Estado => faz(inteira(), { tipo: 'comprarLote', em, lote: { x: -1, y: 0 } }, { tipo: 'comprarLote', em, lote: { x: -1, y: -1 } });

describe('quintal de toda fazenda', () => {
  it('tem 18 x 18: o lote da casa e os cinco quartos', () => {
    const casas = QUINTAL_PADRAO.flatMap((q) => Array.from({ length: 36 }, (_, i) => quadradoDoQuarto(q, i)));
    expect(casas.every(noQuintalDaCasa)).toBe(true);
    expect(casas.length + LADO_DO_LOTE ** 2).toBe(18 * 18);
    for (const fora of [{ x: -1, y: -5 }, { x: 18, y: -5 }, { x: 3, y: 0 }, { x: 3, y: -19 }]) expect(noQuintalDaCasa(fora)).toBe(false);
  });

  it('nasce limpo, mesmo em lote que ninguém comprou, e ali não se trabalha nem se reclama', () => {
    const novo = regras.estadoInicial(7, em);
    expect(novo.sede).toEqual({ quintal: [], predios: {} });
    for (const q of QUINTAL_PADRAO) {
      const [lote, quarto] = q.split(':') as [string, string];
      const [x, y] = lote.split(',').map(Number) as [number, number];
      const { quadrados } = regras.lote(novo, { x, y });
      for (let i = 0; i < 144; i++) if ((i % 12 < 6 ? 0 : 1) + (i < 72 ? 0 : 2) === Number(quarto)) expect(quadrados[i]).toEqual({ chao: 'limpo', tralha: null, planta: null });
      expect(quadrados.some((c) => c.chao === 'mato')).toBe(true); // o resto continua abandonado
    }
    expect(recusas(novo, { tipo: 'limpar', em, alvos: [{ x: 14, y: -10 }] })).toEqual([]);
  });

  it('quem compra um dos três lotes paga só o resto, e recebe só o resto', () => {
    const e = inteira();
    const cheio = regras.precoDoLote(e, { x: 1, y: 0 })!;
    expect(regras.precoDoLote(e, { x: 1, y: -1 })).toBeNull(); // só encosta na casa, como antes
    const perto = faz(e, { tipo: 'comprarLote', em, lote: { x: 1, y: 0 } });
    const outro = regras.precoDoLote(perto, { x: 2, y: 0 })!;
    expect(outro).toBeGreaterThan(cheio);
    expect(regras.precoDoLote(perto, { x: 1, y: -1 })! / outro).toBeCloseTo(0.5, 2);
    const dele = faz(perto, { tipo: 'comprarLote', em, lote: { x: 1, y: -1 } });
    expect(regras.precoDoLote(dele, { x: 1, y: -2 })! / regras.precoDoLote(dele, { x: 2, y: 0 })!).toBeCloseTo(0.75, 2);
    expect(regras.eDoJogador(dele, { x: 14, y: -10 })).toBe(false);
    expect(regras.eDoJogador(dele, { x: 20, y: -10 })).toBe(true);
    // No quintal não se constrói nem se põe área.
    expect(regras.podeArvore(dele, { x: 13, y: -10 })).toBe(false);
    expect(regras.podePredio(dele, 'paiol', { x: 13, y: -10 })).toBe(false);
    expect(regras.podePredio(dele, 'paiol', { x: 19, y: -11 })).toBe(true);
    expect(faz(dele, { tipo: 'criarSetor', em, setor: 'horta', quartos: ['1,-1:0', '1,-1:1'] }).campo!.setores[0]!.quartos).toEqual(['1,-1:1']);
  });

  it('rua que encosta no quintal chegou em casa', () => {
    const lotes = [[1, 0], [1, -1], [2, 0], [2, -1], [1, 1], [0, 1]].map(([x, y]): Acao => ({ tipo: 'comprarLote', em, lote: { x: x!, y: y! } }));
    const e = faz(fazenda(), ...lotes, { tipo: 'abrirEstrada', em, alvos: [{ x: 18, y: -10 }, { x: 19, y: -10 }] });
    expect(e.campo!.estradas).toHaveLength(2);
    expect(regras.ruasSoltas(e)).toEqual([]);
  });

  it('a compra de pedaço acabou', () => {
    const e = fazenda();
    expect(regras.podeQuintal(e, '-1,-1:1')).toBe(false);
    for (const tipo of ['aumentarQuintal', 'tirarQuintal'] as const) {
      expect(recusas(e, { tipo, em, quartos: ['-1,-1:1'] })).toHaveLength(1);
      expect(faz(e, { tipo, em, quartos: ['-1,-1:1'] }).moedas).toBe(e.moedas);
    }
  });

  it('o paiol muda de lugar de graça, guarda a vaga dele e volta; o que está dentro não muda', () => {
    const e = fazenda();
    const canto = { x: -5, y: -11 };
    const d = faz(e, { tipo: 'mudarPredio', em, predio: 'paiol', canto });
    expect(d.sede!.predios.paiol).toEqual(canto);
    expect(d.negocio).toBe(e.negocio);
    // Nada se constrói por cima, e fora da terra dele não vai.
    expect(regras.podeArvore(d, canto)).toBe(false);
    expect(regras.podePredio(d, 'paiol', { x: 100, y: 100 })).toBe(false);
    expect(regras.podePredio(d, 'alojamento', { x: -11, y: -11 })).toBe(false); // ainda não há alojamento
    expect(faz(d, { tipo: 'mudarPredio', em, predio: 'paiol', canto: null }).sede!.predios).toEqual({});
  });

  it('salva e reabre igual, e vale com o tempo parado', () => {
    const d = faz(fazenda(), { tipo: 'pausar', em }, { tipo: 'mudarPredio', em, predio: 'paiol', canto: { x: -5, y: -11 } });
    const reaberto = desempacotar(JSON.parse(JSON.stringify(empacotar(d, em, FORMATO_ATUAL))), FORMATO_ATUAL);
    expect(reaberto.sede).toEqual(d.sede);
    expect(reaberto.sede!.predios.paiol).toBeDefined();
  });
});

describe('da versão 10 para a 11', () => {
  const seed = (): ProgressoBruto & { cabecalho: Record<string, never> } => JSON.parse(readFileSync('testes/progressos/v10-exemplo.json', 'utf8'));
  /** O estado de hoje escrito como a versão 10 o guardava. */
  const naV10 = (e: Estado, quintal?: readonly ChaveQuarto[]): ProgressoBruto => {
    const p = JSON.parse(JSON.stringify(empacotar(e, em, FORMATO_ATUAL))) as ProgressoBruto & { cabecalho: Record<string, unknown> };
    const { sede, ...resto } = p.cabecalho;
    return { ...p, versao: 10, cabecalho: quintal ? { ...resto, sede: { ...(sede as object), quintal } } : resto };
  };

  it('a fazenda do Diego recebe de volta as 42.300 moedas, e o resto fica igual', () => {
    const bruto = seed();
    const e = desempacotar(bruto, FORMATO_ATUAL);
    expect(e.moedas).toBe(105_000 + 42_300);
    expect(e.sede).toEqual({ quintal: [], predios: {} });
    const { moedas: _, sede: __, ...antes } = bruto.cabecalho;
    expect(FORMATO_ATUAL.guardarCabecalho(e)).toMatchObject(antes);
    expect(Object.keys(e.lotes).sort()).toEqual(Object.keys(bruto.lotes).sort());
    const plantas = (x: Estado) => Object.values(x.lotes).flatMap((l) => l.quadrados).filter((q) => q.planta).length;
    const noArquivo = Object.values(bruto.lotes as Record<string, { tipos: { planta?: object }[]; mapa: number[] }>).flatMap((l) => l.mapa.map((i) => l.tipos[i]!)).filter((q) => q.planta).length;
    expect(plantas(e)).toBe(noArquivo);
  });

  it('fazenda sem quintal ganha o dela, sem mexer nas moedas', () => {
    const e = fazenda();
    const d = desempacotar(naV10(e), FORMATO_ATUAL);
    expect(d.moedas).toBe(e.moedas);
    expect(d.sede).toEqual({ quintal: [], predios: {} });
  });

  it('pedaço comprado fora do padrão continua sendo quintal, e o dinheiro dele também volta', () => {
    const e = fazenda();
    const d = desempacotar(naV10(e, ['-1,-1:1', '1,-1:0']), FORMATO_ATUAL);
    expect(d.sede!.quintal).toEqual(['-1,-1:1']);
    expect(d.moedas - e.moedas).toBe(1500 + 4240);
    expect(faz(d, { tipo: 'limpar', em, alvos: [{ x: -3, y: -10 }] }, { tipo: 'preparar', em, alvos: [{ x: -3, y: -10 }] }).lotes['-1,-1']!.quadrados[2 * 12 + 9]!.chao).not.toBe('preparado');
  });

  it('curral, fábrica, árvore, caixa e paiol em cima do quintal ficam e funcionam; a planta é paga; as áreas perdem os quartos', () => {
    const base = faz(inteira(), { tipo: 'comprarLote', em, lote: { x: 1, y: 0 } }, { tipo: 'comprarLote', em, lote: { x: 1, y: -1 } }, { tipo: 'comprarLote', em, lote: { x: 1, y: -2 } }, { tipo: 'comprarLote', em, lote: { x: 0, y: -2 } });
    const t = (n: number) => (em + n) as never;
    const um = { cultura: 'alface', nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: t(0), cursor: 0, feito: 0, contratadoEm: t(-1e6) } as const;
    const quadrados = [...base.lotes['1,-1']!.quadrados];
    quadrados[2 * 12 + 2] = { chao: 'preparado', tralha: null, planta: { cultura: 'milho', plantadaEm: t(-1e7), regadaEm: null } };
    quadrados[3 * 12 + 2] = { chao: 'mato', tralha: { tipo: 'pneu' }, planta: null };
    quadrados[2 * 12 + 9] = { chao: 'preparado', tralha: null, planta: { cultura: 'milho', plantadaEm: t(-1e7), regadaEm: null } };
    const velho = {
      ...base,
      lotes: { ...base.lotes, '1,-1': { ...base.lotes['1,-1']!, quadrados } },
      bichos: { licencas: ['vaca', 'abelha'], lugares: { curral: '0,-2:2' }, vacas: [{ comeu: null }], porcos: [], colmeias: [{ x: 7, y: -14 }], pronto: { leite: 0, trufa: 0, mel: 0 }, reserva: { vaca: null, porco: null }, adubo: 0, esterco: 0, curtindoDesde: t(0) },
      campo: {
        ...base.campo!,
        arvores: [{ tipo: 'laranja', x: 13, y: -15, plantadaEm: t(-1e9), prontaEm: t(-1) }],
        setores: [
          { id: 1, tipo: 'horta', nome: '', cor: 0, quartos: ['1,-1:0', '1,-1:1'], cultura: 'milho' },
          { id: 2, tipo: 'horta', nome: '', cor: 1, quartos: ['1,-1:2'], cultura: 'milho' },
        ],
      },
      gente: { alojamento: 1, ajudantes: [{ ...um, funcao: 'colher', setor: 1, area: ['1,-1:0', '1,-1:1'], tarefa: { onde: '1,-1:0', casas: [1] } }, { ...um, funcao: 'plantar', setor: 2, area: ['1,-1:2'] }, { ...um, funcao: 'vender', area: [] }] },
      industria: { fabricas: [{ tipo: 'moinho', x: 7, y: -17, nivel: 0, fila: [], fornada: null, reserva: 0 }], marca: null, fama: 0 },
      sede: { quintal: [], predios: { paiol: { x: 14, y: -8 } } },
    } as unknown as Estado;
    const bruto = naV10(velho, []);
    const d = desempacotar(bruto, FORMATO_ATUAL);
    const { bichos, industria } = bruto.cabecalho as Record<string, unknown>;
    expect(FORMATO_ATUAL.guardarCabecalho(d)).toMatchObject({ bichos, industria });
    expect(d.campo!.arvores).toEqual(velho.campo!.arvores);
    expect(d.sede!.predios.paiol).toEqual({ x: 14, y: -8 });

    // Os lotes nascem com o quintal limpo: só a planta e o pneu postos aqui são pagos.
    expect(d.moedas - velho.moedas).toBe(DADOS_DAS_CULTURAS.milho.venda + SUCATA.pneu);
    expect(d.lotes['1,-1']!.quadrados[2 * 12 + 2]).toEqual({ chao: 'limpo', tralha: null, planta: null });
    expect(d.lotes['1,-1']!.quadrados[2 * 12 + 9]!.planta).not.toBeNull();

    expect(d.campo!.setores.map((s) => s.quartos)).toEqual([['1,-1:1']]);
    expect(d.gente!.ajudantes.map((a) => [a.funcao, a.area, a.tarefa])).toEqual([['colher', ['1,-1:1'], null], [null, [], null], ['vender', [], null]]);

    // A fruta se colhe, e uma hora passa sem quebrar nada.
    const colheu = faz(d, { tipo: 'colher', em, alvos: [{ x: 13, y: -15 }] });
    expect(colheu.cesto['laranja']).toBeGreaterThan(0);
    const depois = faz(d, { tipo: 'passarTempo', em: em + 3_600_000 });
    expect(depois.bichos!.lugares).toEqual({ curral: '0,-2:2' });
    expect(depois.industria!.fabricas).toHaveLength(1);
  });
});
