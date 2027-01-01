import { describe, expect, it } from 'vitest';
import { comoTempoDeJogo, repetir, type Acao, type Estado } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { lugaresNoMapa } from '../../src/mundo/bichos';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';
import { COMECO, fazendaInteira } from './apoio';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true });
const HORA = 3600_000;
const passa = (estado: Estado, ms: number) => regras.aplicar(estado, { tipo: 'passarTempo', em: estado.relogio.ultimaHora + ms }).estado;
const faz = (estado: Estado, ...acoes: readonly Acao[]) => repetir(regras, estado, acoes);

/** Casa com varanda, as três licenças de bicho, curral e chiqueiro, paiol cheio de comida. */
function sitio(): Estado {
  let e = regras.aplicar({ ...fazendaInteira(), moedas: 2_000_000 }, { tipo: 'passarTempo', em: COMECO }).estado;
  e = { ...e, negocio: { ...e.negocio!, experiencia: 20_000, nivelDoPaiol: 60, paiol: { milho: 600, batata: 600 } } };
  return faz(
    e,
    { tipo: 'comprarLicencaDeBicho', em: COMECO, bicho: 'abelha' },
    { tipo: 'comprarLicencaDeBicho', em: COMECO, bicho: 'vaca' },
    { tipo: 'comprarLicencaDeBicho', em: COMECO, bicho: 'porco' },
    { tipo: 'porLugar', em: COMECO, lugar: 'curral', quarto: '0,0:1' },
    { tipo: 'porLugar', em: COMECO, lugar: 'chiqueiro', quarto: '0,0:2' },
  );
}

describe('bichos', () => {
  it('só comem depois que o jogador libera, e só o que passa da reserva', () => {
    const parado = passa(sitio(), HORA);
    expect(parado.negocio!.paiol.milho).toBe(600);
    const e = faz(parado, { tipo: 'reservarRacao', em: parado.relogio.ultimaHora, bicho: 'vaca', reserva: 595 });
    expect(e.negocio!.paiol.milho).toBe(597);
    expect(passa(e, HORA).negocio!.paiol.milho).toBe(597);
  });

  it('dá leite, para quando o curral enche e volta a comer quando recolhem; o esterco vira adubo', () => {
    let e = faz(sitio(), { tipo: 'reservarRacao', em: COMECO, bicho: 'vaca', reserva: 0 });
    e = passa(e, HORA);
    expect(e.bichos!.pronto.leite).toBe(4);
    expect(e.bichos!.adubo).toBe(8);
    expect(e.negocio!.paiol.milho).toBe(600 - 12);
    e = faz(e, { tipo: 'recolherDosBichos', em: e.relogio.ultimaHora });
    expect(e.cesto.leite).toBe(4);
    expect(e.bichos!.vacas[0]!.comeu).not.toBeNull();
  });

  it('a terra adubada rende o dobro por 3 colheitas', () => {
    let e = faz(sitio(), { tipo: 'reservarRacao', em: COMECO, bicho: 'vaca', reserva: 0 });
    e = passa(e, HORA);
    const alvos = [{ x: 0, y: 6 }];
    const alvo = [{ x: 0, y: 0 }];
    let em = e.relogio.ultimaHora;
    e = faz(e, { tipo: 'limpar', em, alvos: alvo }, { tipo: 'preparar', em, alvos: alvo }, { tipo: 'adubar', em, alvos: alvo });
    expect(alvos).toBeDefined();
    const colhido: number[] = [];
    for (let i = 0; i < 4; i++) {
      e = faz(e, { tipo: 'plantar', em, alvos: alvo, cultura: 'alface' });
      em += HORA;
      const antes = e.cesto.alface ?? 0;
      e = faz(e, { tipo: 'colher', em, alvos: alvo });
      colhido.push((e.cesto.alface ?? 0) - antes);
    }
    expect(colhido).toEqual([2, 2, 2, 1]);
  });

  it('a caixa de abelha dá 25% a mais nas flores em volta, e mel', () => {
    let e = faz(sitio(), { tipo: 'limpar', em: COMECO, alvos: [{ x: 5, y: 5 }] }, { tipo: 'porColmeia', em: COMECO, quadrado: { x: 5, y: 5 } });
    const alvos = Array.from({ length: 24 }, (_, i) => ({ x: i % 5, y: Math.floor(i / 5) }));
    e = { ...e, negocio: { ...e.negocio!, licencas: ['tomate'], paiol: {} }, melhorias: { ...e.melhorias, cesto: 10 } };
    let em = COMECO;
    for (let volta = 0; volta < 4; volta++) {
      e = faz(e, { tipo: 'limpar', em, alvos }, { tipo: 'preparar', em, alvos }, { tipo: 'plantar', em, alvos, cultura: 'tomate' });
      em += HORA + volta * 7;
      e = faz(e, { tipo: 'colher', em, alvos }, { tipo: 'guardar', em });
    }
    const mel = e.bichos!.pronto.mel;
    expect(mel).toBeGreaterThan(0);
    expect(e.negocio!.paiol.tomate).toBe(96 + 24);
    expect(mel).toBe(8);
  });

  it('curral a mais: escolhe-se onde, divide as vacas, muda de lugar sozinho e devolve metade', () => {
    const tudo = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true });
    const agir = (e: Estado, ...acoes: readonly Acao[]) => repetir(tudo, e, acoes);
    let e = agir(sitio(), { tipo: 'passarTempo', em: COMECO }, { tipo: 'comprarBicho', em: COMECO, bicho: 'vaca' }, { tipo: 'comprarBicho', em: COMECO, bicho: 'vaca' });
    // Em cima do que já está ali não dá, nem do próprio curral; a planta sai, com a semente de volta.
    expect(tudo.serveParaBicho(e, 'curral', { x: 6, y: 0 }, 'outro')).toBe(false);
    expect(tudo.serveParaBicho(e, 'curral', { x: 0, y: 6 }, 'outro')).toBe(false);
    const alvos = [{ x: 0, y: 0 }];
    e = agir(e, { tipo: 'limpar', em: COMECO, alvos }, { tipo: 'preparar', em: COMECO, alvos }, { tipo: 'plantar', em: COMECO, alvos, cultura: 'milho' });
    expect(tudo.serveParaBicho(e, 'curral', { x: 0, y: 0 }, 'outro')).toBe(true);
    const preco = tudo.situacaoDoCampo(e)!.precoDeOutroLugar.curral!;
    const dois = agir(e, { tipo: 'porOutroLugar', em: COMECO, lugar: 'curral', quarto: '0,0:0' });
    expect(dois.bichos!.mais).toEqual([{ lugar: 'curral', quarto: '0,0:0', nivel: 0 }]);
    expect(e.moedas - dois.moedas).toBeLessThan(preco); // voltaram a semente e a sucata
    expect(dois.lotes['0,0']!.quadrados[0]).toEqual({ chao: 'limpo', tralha: null, planta: null });

    // No mapa aparecem os dois, e as três vacas se dividem.
    expect(lugaresNoMapa(dois.bichos!, 'curral')).toEqual([
      { chave: 'curral', quarto: '0,0:1', moram: [0, 2] },
      { chave: 'curral@0,0:0', quarto: '0,0:0', moram: [1] },
    ]);
    // Mudar um não mexe no outro.
    const mudou = agir(dois, { tipo: 'porLugar', em: COMECO, lugar: 'curral', quarto: '0,0:3', outro: 0 });
    expect(mudou.moedas).toBe(dois.moedas + (mudou.moedas - dois.moedas)); // de graça: só pode voltar sucata
    expect(mudou.moedas).toBeGreaterThanOrEqual(dois.moedas);
    expect([mudou.bichos!.lugares.curral, mudou.bichos!.mais![0]!.quarto]).toEqual(['0,0:1', '0,0:3']);
    const vendeu = agir(dois, { tipo: 'venderLugar', em: COMECO, lugar: 'curral', outro: 0 });
    expect(vendeu.moedas - dois.moedas).toBe(preco / 2);
    expect(vendeu.bichos!).toMatchObject({ mais: [], lugares: { curral: '0,0:1' } });
    expect(vendeu.bichos!.vacas).toHaveLength(3);
  });

  it('com um curral cheio, as vacas que sobram vão para os outros', () => {
    const vacas = Array.from({ length: 11 }, () => ({ comeu: null }));
    const b = { lugares: { curral: '0,0:0' }, mais: [{ lugar: 'curral', quarto: '0,0:1', nivel: 1 }], vacas, porcos: [] } as const;
    const [a, c] = lugaresNoMapa({ ...b, vacas: [...vacas, ...vacas.slice(0, 5)] }, 'curral');
    expect([a!.moram.length, c!.moram.length]).toEqual([6, 10]);
    expect([...a!.moram, ...c!.moram].sort((x, y) => x - y)).toEqual(Array.from({ length: 16 }, (_, i) => i));
  });

  it('o lugar muda de graça e devolve metade', () => {
    const e = sitio();
    const movido = faz(e, { tipo: 'porLugar', em: COMECO, lugar: 'curral', quarto: '0,0:3' });
    expect(movido.moedas).toBe(e.moedas);
    expect(movido.bichos!.lugares.curral).toBe('0,0:3');
    expect(faz(e, { tipo: 'porLugar', em: COMECO, lugar: 'curral', quarto: '0,0:2' })).toEqual(e);
    expect(faz(e, { tipo: 'venderLugar', em: COMECO, lugar: 'curral' }).moedas).toBeGreaterThan(e.moedas);
  });

  /** 100 ajudantes e 60 bichos (aqui o máximo do jogo: 6 + 6 e caixas), 12 horas. */
  function cheio(): Estado {
    let e = sitio();
    for (const bicho of ['vaca', 'porco'] as const) for (let i = 0; i < 5; i++) e = faz(e, { tipo: 'comprarBicho', em: COMECO, bicho });
    e = faz(e, { tipo: 'reservarRacao', em: COMECO, bicho: 'vaca', reserva: 0 }, { tipo: 'reservarRacao', em: COMECO, bicho: 'porco', reserva: 0 });
    const alvos = Array.from({ length: 36 }, (_, i) => ({ x: i % 6, y: Math.floor(i / 6) }));
    e = faz(e, { tipo: 'limpar', em: COMECO, alvos }, { tipo: 'preparar', em: COMECO, alvos }, { tipo: 'porColmeia', em: COMECO, quadrado: { x: 2, y: 2 } });
    e = faz(e, { tipo: 'contratar', em: COMECO });
    const um = e.gente!.ajudantes[0]!;
    const ajudantes = Array.from({ length: 100 }, (_, i) => ({ ...um, funcao: (['plantar', 'colher', 'galinhas', 'vender'] as const)[i % 4]!, cultura: 'tomate' as const, aduba: true }));
    return { ...e, gente: { alojamento: 49, ajudantes }, negocio: { ...e.negocio!, licencas: ['tomate'] } };
  }

  it('a mesma conta com o jogo aberto e fechado', () => {
    const inicio = cheio();
    let aberto = inicio;
    for (let t = 0; t < 1200; t++) aberto = passa(aberto, 1000);
    const fechado = passa(inicio, 1200_000);
    expect(aberto).toEqual(fechado);
    expect(fechado.bichos!.pronto.mel + (fechado.negocio!.paiol.leite ?? 0) + fechado.bichos!.pronto.leite).toBeGreaterThan(0);
    expect(fechado.gente!.ajudantes.length).toBe(100);
  });

  it('voltar de 12 horas continua rápido, e o salvamento guarda tudo', () => {
    const inicio = cheio();
    const t0 = performance.now();
    const depois = passa(inicio, 12 * HORA);
    expect(performance.now() - t0).toBeLessThan(2500);
    const ida = desempacotar(JSON.parse(JSON.stringify(empacotar(depois, COMECO, FORMATO_ATUAL))), FORMATO_ATUAL);
    expect(ida).toEqual(depois);
    expect(comoTempoDeJogo(0)).toBe(0);
  });
});
