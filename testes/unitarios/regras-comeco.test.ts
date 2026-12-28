import { describe, expect, it } from 'vitest';
import {
  QUARTOS,
  cantoDoQuarto,
  comLote,
  comoTempoDeJogo,
  quartoDoQuadrado,
  repetir,
  sortear,
  tempoDeJogo,
  vizinhosDoQuarto,
  type Acao,
  type Estado,
  type Evento,
  type Galinha,
  type IdQuarto,
  type Quadrado,
} from '../../src/contratos';
import { CESTO_DO_CAMINHAO, SEGUNDOS_DO_CAMINHAO, bonusDaCasa, casaLibera, HORAS_ACEITAS_FORA, NIVEIS_DA_MAO, PRECO_DA_CASA, PRECO_DOS_QUARTOS, RENDE_RACAO, SEGUNDOS_DA_VIAGEM, VENDA_DO_OVO, VIZINHA_DA } from '../../src/dados';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';
import { COMECO, congelar } from './apoio';

const regras = criarRegras({ gerarLote });
const inicio = regras.estadoInicial(1, COMECO);
const HORA = 3_600_000;
const TERRA: Quadrado = { chao: 'preparado', tralha: null, planta: null };
const FOME: Galinha = { comeu: null };

const fazer = (estado: Estado, acao: Acao) => regras.aplicar(estado, acao);
const em = COMECO;
const agora = (estado: Estado) => tempoDeJogo(estado.relogio, estado.relogio.ultimaHora);
const passar = (estado: Estado, hora: number) => fazer(estado, { tipo: 'passarTempo', em: hora }).estado;
const recusas = (eventos: readonly Evento[]) => eventos.flatMap((e) => (e.tipo === 'recusou' ? [e.motivo] : []));
const motivo = (estado: Estado, acao: Acao) => {
  const r = fazer(estado, acao);
  expect({ ...r.estado, relogio: null }).toEqual({ ...estado, relogio: null });
  return recusas(r.eventos);
};
const VIAGEM = SEGUNDOS_DA_VIAGEM * 1000;
const espera = (racao: 'alface' | 'milho') => RENDE_RACAO[racao].segundos * 1000;

/** Fazenda com galinhas famintas e comida no cesto. */
const criacao = (galinhas: number, mudar: Partial<Estado> = {}): Estado => ({
  ...inicio,
  casa: 3,
  cesto: { alface: 10, milho: 5 },
  galinheiro: { arrumado: true, galinhas: Array.from({ length: galinhas }, () => FOME), ovosGuardados: 0 },
  ...mudar,
});

describe('quartos', () => {
  const comprar = (estado: Estado, quarto: IdQuarto) => fazer(estado, { tipo: 'comprarQuarto', em, quarto });

  it('os endereços batem: cada quarto tem 36 quadrados e começa no seu canto', () => {
    const conta = [0, 0, 0, 0];
    for (let y = -1; y <= 12; y++) {
      for (let x = -1; x <= 12; x++) {
        const quarto = quartoDoQuadrado({ x, y });
        if (x < 0 || y < 0 || x > 11 || y > 11) expect(quarto).toBeNull();
        else conta[quarto!]!++;
      }
    }
    expect(conta).toEqual([36, 36, 36, 36]);
    for (const q of QUARTOS) expect(quartoDoQuadrado(cantoDoQuarto(q))).toBe(q);
    for (const q of QUARTOS) for (const v of vizinhosDoQuarto(q)) expect(vizinhosDoQuarto(v)).toContain(q);
  });

  it('só se trabalha no que é seu, e o resto do lote avisa com motivo próprio', () => {
    expect(regras.eDoJogador(inicio, { x: 5, y: 5 })).toBe(true);
    expect(regras.eDoJogador(inicio, { x: 6, y: 5 })).toBe(false);
    expect(regras.eDoJogador(inicio, { x: 12, y: 0 })).toBe(false);
    const limpar = (alvos: { x: number; y: number }[]) => fazer(inicio, { tipo: 'limpar', em, alvos }).eventos;
    expect(limpar([{ x: 5, y: 0 }, { x: 6, y: 0 }]).map((e) => e.tipo)).toEqual(['limpou']);
    expect(recusas(limpar([{ x: 6, y: 0 }]))).toEqual(['quartoDeOutro']);
    expect(recusas(limpar([{ x: 12, y: 0 }]))).toEqual(['loteDeOutro']);
    expect(limpar([{ x: 3, y: -3 }])).toEqual([]);
  });

  it('compra um de cada vez entre os que encostam, e o preço segue a ordem da compra', () => {
    expect(QUARTOS.map((q) => regras.precoDoQuarto(inicio, q))).toEqual([null, PRECO_DOS_QUARTOS[0], PRECO_DOS_QUARTOS[0], null]);
    const rico = { ...inicio, moedas: 10_000 };
    expect(motivo(rico, { tipo: 'comprarQuarto', em, quarto: 0 })).toEqual(['quartoJaComprado']);
    expect(motivo(rico, { tipo: 'comprarQuarto', em, quarto: 3 })).toEqual(['quartoNaoVizinho']);
    expect(motivo(inicio, { tipo: 'comprarQuarto', em, quarto: 1 })).toEqual(['faltaDinheiro']);
    for (const ordem of [[1, 2, 3], [2, 3, 1], [1, 3, 2]] as const) {
      let estado: Estado = rico;
      ordem.forEach((quarto, i) => {
        const r = comprar(estado, quarto);
        expect(r.eventos).toEqual([{ tipo: 'comprouQuarto', quarto, custo: PRECO_DOS_QUARTOS[i] }]);
        expect(r.estado.moedas).toBe(estado.moedas - PRECO_DOS_QUARTOS[i]!);
        // Os lotes vizinhos só abrem com o lote inteiro.
        const vizinho = regras.precoDoLote(r.estado, { x: 1, y: 0 });
        if (i < 2) {
          expect(vizinho).toBeNull();
          expect(motivo(r.estado, { tipo: 'comprarLote', em, lote: { x: 1, y: 0 } })).toEqual(['faltaQuarto']);
        } else expect(vizinho).toBeGreaterThan(0);
        estado = r.estado;
      });
      expect(regras.eDoJogador(estado, { x: 11, y: 11 })).toBe(true);
    }
  });
});

describe('casa', () => {
  const comTerra = (mudar: Partial<Estado>): Estado => {
    const lote = regras.lote(inicio, { x: 0, y: 0 });
    return comLote({ ...inicio, moedas: 5000, ...mudar }, { ...lote, quadrados: lote.quadrados.map(() => TERRA) });
  };

  it('cresce em dois passos, e cada tamanho libera o que promete', () => {
    let estado = comTerra({});
    for (const casa of [1, 2, 3] as const) {
      expect(estado.casa).toBe(casa);
      expect(regras.casaLibera(casa)).toEqual(casaLibera(casa));
      for (const cultura of ['alface', 'cenoura', 'milho'] as const) {
        const { eventos } = fazer(estado, { tipo: 'plantar', em, cultura, alvos: [{ x: 0, y: 0 }] });
        const pode = casaLibera(casa).culturas.includes(cultura);
        expect(eventos.map((e) => (e.tipo === 'recusou' ? e.motivo : e.tipo))).toEqual([pode ? 'plantou' : 'culturaNaoLiberada']);
      }
      if (casa === 3) break;
      const nivel = casa === 1 ? 2 : 3;
      expect(regras.proximaCasa(estado)).toEqual({ nivel, preco: PRECO_DA_CASA[nivel]! });
      expect(motivo({ ...estado, moedas: PRECO_DA_CASA[nivel]! - 1 }, { tipo: 'melhorarCasa', em })).toEqual(['faltaDinheiro']);
      const r = fazer(estado, { tipo: 'melhorarCasa', em });
      expect(r.eventos).toEqual([{ tipo: 'melhorouCasa', nivel, custo: PRECO_DA_CASA[nivel]! }]);
      expect(r.estado.moedas).toBe(estado.moedas - PRECO_DA_CASA[nivel]!);
      estado = r.estado;
    }
  });

  it('segue crescendo sem limite, cada vez mais cara, e a venda vale um pouco mais', () => {
    let estado = comTerra({ casa: 3, moedas: 1e12, cesto: { alface: 100 } });
    let [preco, ganho, valor] = [PRECO_DA_CASA[3]!, Infinity, regras.valorDoCesto(estado)];
    for (let nivel = 4; nivel <= 40; nivel++) {
      const proxima = regras.proximaCasa(estado)!;
      expect(proxima.nivel).toBe(nivel);
      expect(proxima.preco).toBeGreaterThan(preco);
      preco = proxima.preco;
      estado = fazer(estado, { tipo: 'melhorarCasa', em }).estado;
      const agora = regras.valorDoCesto(estado);
      if (nivel <= 5) expect(agora).toBe(valor);
      else {
        expect(agora).toBeGreaterThanOrEqual(valor);
        expect(bonusDaCasa(nivel) - bonusDaCasa(nivel - 1)).toBeLessThan(ganho);
        ganho = bonusDaCasa(nivel) - bonusDaCasa(nivel - 1);
      }
      valor = agora;
    }
    expect(bonusDaCasa(6)).toBeCloseTo(0.02, 5);
    expect(bonusDaCasa(1000)).toBeLessThan(0.5);
    expect(estado.casa).toBe(40);
  });

  it('o casarão traz o caminhão: cesto maior e viagem mais curta', () => {
    const antes = comTerra({ casa: 4, moedas: 1e9, cesto: { alface: 1 } });
    const depois = fazer(antes, { tipo: 'melhorarCasa', em }).estado;
    expect(regras.tamanhoDoCesto(depois)).toBe(regras.tamanhoDoCesto(antes) + CESTO_DO_CAMINHAO);
    const saiu = fazer(depois, { tipo: 'vender', em }).estado;
    expect(regras.viagemVoltaEm(saiu)! - saiu.viagem!.saiuEm).toBe(SEGUNDOS_DO_CAMINHAO * 1000);
  });
});

describe('galinhas', () => {
  const alimentar = (galinha: number, racao: 'alface' | 'milho' = 'alface', hora = em): Acao => ({ tipo: 'alimentar', em: hora, galinha, racao });
  const recolher = (hora: number): Acao => ({ tipo: 'recolherOvos', em: hora });
  const situacoes = (estado: Estado) => estado.galinheiro.galinhas.map((g) => regras.situacaoDaGalinha(g, agora(estado)));

  it('arrumar o galinheiro traz a primeira, de graça e uma vez só; as outras cabem conforme a casa', () => {
    const rico = { ...inicio, moedas: 100_000 };
    expect(regras.precoDaGalinha(rico)).toBeNull();
    expect(motivo(rico, { tipo: 'comprarGalinha', em })).toEqual(['galinheiroBaguncado']);
    expect(motivo(rico, alimentar(0))).toEqual(['galinheiroBaguncado']);
    const r = fazer(rico, { tipo: 'arrumarGalinheiro', em });
    expect(r.eventos).toEqual([{ tipo: 'arrumouGalinheiro' }]);
    expect(r.estado.galinheiro).toEqual({ arrumado: true, galinhas: [FOME], ovosGuardados: 0 });
    expect(r.estado.moedas).toBe(rico.moedas);
    expect(motivo(r.estado, { tipo: 'arrumarGalinheiro', em })).toEqual(['galinheiroJaArrumado']);

    for (const casa of [1, 2, 3] as const) {
      let estado: Estado = { ...r.estado, casa };
      let antes = 0;
      let preco: number | null;
      while ((preco = regras.precoDaGalinha(estado)) !== null) {
        expect(preco).toBeGreaterThan(antes);
        antes = preco;
        const nova = fazer(estado, { tipo: 'comprarGalinha', em });
        expect(nova.eventos).toEqual([{ tipo: 'comprouGalinha', galinha: estado.galinheiro.galinhas.length, custo: preco }]);
        expect(nova.estado.moedas).toBe(estado.moedas - preco);
        estado = nova.estado;
      }
      expect(estado.galinheiro.galinhas).toHaveLength(casaLibera(casa).galinhas);
      expect(motivo(estado, { tipo: 'comprarGalinha', em })).toEqual(['semVagaNaCasa']);
    }
    expect(motivo({ ...r.estado, casa: 2, moedas: 0, cesto: { alface: 1 } }, { tipo: 'comprarGalinha', em })).toEqual(['faltaDinheiro']);
  });

  it('come do cesto, choca, bota, e o ovo é vendido junto com a colheita', () => {
    const comeu = fazer(criacao(2), alimentar(1));
    expect(comeu.eventos).toEqual([{ tipo: 'alimentou', galinha: 1, racao: 'alface' }]);
    expect(comeu.estado.cesto.alface).toBe(9);
    expect(situacoes(comeu.estado)).toEqual(['comFome', 'chocando']);
    expect(regras.botaEm(comeu.estado.galinheiro.galinhas[0]!)).toBeNull();
    expect(regras.botaEm(comeu.estado.galinheiro.galinhas[1]!)).toBe(COMECO + espera('alface'));
    expect(motivo(comeu.estado, alimentar(1))).toEqual(['galinhaCheia']);
    expect(motivo(comeu.estado, recolher(COMECO + espera('alface') - 1))).toEqual(['semOvos']);

    const pronto = passar(comeu.estado, COMECO + espera('alface'));
    expect(situacoes(pronto)).toEqual(['comFome', 'comOvo']);
    expect(regras.ovosNoNinho(pronto, agora(pronto))).toBe(1);
    const r = fazer(pronto, recolher(COMECO + espera('alface')));
    expect(r.eventos).toEqual([{ tipo: 'recolheuOvos', quantidade: 1 }]);
    expect(r.estado.cesto).toEqual({ alface: 9, milho: 5, ovo: 1 });
    expect(situacoes(r.estado)).toEqual(['comFome', 'comFome']);

    const venda = fazer({ ...r.estado, cesto: { ovo: 2 } }, { tipo: 'vender', em: COMECO + HORA });
    expect(regras.valorDoCesto({ ...r.estado, cesto: { ovo: 2 } })).toBe(2 * VENDA_DO_OVO);
    expect(venda.eventos).toEqual([{ tipo: 'caminhoneteSaiu', itens: { ovo: 2 }, moedas: 2 * VENDA_DO_OVO }]);
  });

  it('sem comida no cesto recusa, e galinha que não existe é pulada em silêncio', () => {
    expect(motivo(criacao(1, { cesto: { cenoura: 3, milho: 0 } }), alimentar(0, 'milho'))).toEqual(['semComidaNoCesto']);
    expect(motivo(criacao(1), alimentar(7))).toEqual([]);
  });

  it('o milho rende mais que a alface por refeição, e as duas rendem mais que vender a comida', () => {
    const sobra = (racao: 'alface' | 'milho') => regras.rendeRacao(racao).ovos * regras.precoDeVenda('ovo') - regras.precoDeVenda(racao);
    expect(sobra('alface')).toBeGreaterThan(regras.precoDeVenda('alface'));
    expect(sobra('milho')).toBeGreaterThan(sobra('alface'));
  });

  it('comer de novo antes de recolherem não perde o ovo, e o que não cabe no cesto fica no ninho', () => {
    const [um, dois] = [COMECO + espera('milho'), COMECO + 2 * espera('milho')];
    const { ovos } = RENDE_RACAO.milho;
    let estado = repetir(regras, criacao(2), [alimentar(0, 'milho'), alimentar(1, 'milho'), alimentar(0, 'milho', um)]);
    expect(estado.galinheiro.ovosGuardados).toBe(ovos);
    expect(situacoes(estado)).toEqual(['chocando', 'comOvo']);
    expect(regras.ovosNoNinho(estado, agora(estado))).toBe(2 * ovos);

    estado = { ...passar(estado, dois), cesto: { alface: regras.tamanhoDoCesto(estado) - 2 } };
    expect(regras.ovosNoNinho(estado, agora(estado))).toBe(3 * ovos);
    const parte = fazer(estado, recolher(dois));
    expect(parte.eventos).toEqual([{ tipo: 'recolheuOvos', quantidade: 2 }]);
    expect(regras.ovosNoNinho(parte.estado, agora(parte.estado))).toBe(3 * ovos - 2);
    expect(motivo(parte.estado, recolher(dois))).toEqual(['cestoCheio']);
  });

  it('bota com o jogo fechado, igual em uma conta ou em mil, e nunca morre nem some', () => {
    const comeu = repetir(regras, criacao(3), [alimentar(0), alimentar(1, 'milho')]);
    const fim = COMECO + 3 * HORA;
    let aosPoucos = comeu;
    for (let i = 1; i <= 1000; i++) aosPoucos = passar(aosPoucos, COMECO + (i * 3 * HORA) / 1000);
    expect(aosPoucos).toEqual(passar(comeu, fim));
    expect(regras.ovosNoNinho(aosPoucos, agora(aosPoucos))).toBe(RENDE_RACAO.alface.ovos + RENDE_RACAO.milho.ovos);

    const umAnoDepois = passar(comeu, COMECO + 365 * 24 * HORA);
    expect(umAnoDepois.galinheiro).toEqual(comeu.galinheiro);
    expect(situacoes(umAnoDepois)).toEqual(['comOvo', 'comOvo', 'comFome']);
  });

  it('mexer no relógio não rende ovo de graça: cada refeição dá os seus, e só', () => {
    let estado = repetir(regras, criacao(1), [alimentar(0)]);
    for (let i = 0; i < 200; i++) estado = passar(estado, COMECO + Math.round((sortear(3, i) - 0.3) * 1000 * HORA));
    expect(regras.ovosNoNinho(estado, agora(estado))).toBe(RENDE_RACAO.alface.ovos);
    // Para trás: espera o que faltava, nem mais, nem menos.
    const voltou = passar(repetir(regras, criacao(1), [alimentar(0)]), COMECO - 48 * HORA);
    expect(situacoes(passar(voltou, COMECO - 48 * HORA + espera('alface') - 1))).toEqual(['chocando']);
    expect(situacoes(passar(voltou, COMECO - 48 * HORA + espera('alface')))).toEqual(['comOvo']);
    for (const { segundos } of Object.values(RENDE_RACAO)) expect(HORAS_ACEITAS_FORA * 3600).toBeGreaterThan(segundos * 10);
  });

  it('voltar ao estado de antes, com o relógio de agora, devolve tudo (é o que o desfazer faz)', () => {
    const antes = repetir(regras, criacao(2), [alimentar(0)]);
    const hora = COMECO + espera('alface') + 5000;
    const depois = repetir(regras, antes, [alimentar(1, 'milho', hora), alimentar(0, 'milho', hora), recolher(hora), { tipo: 'vender', em: hora }]);
    const desfeito: Estado = { ...antes, relogio: depois.relogio };
    expect(situacoes(desfeito)).toEqual(['comOvo', 'comFome']);
    expect(desfeito.cesto).toEqual(antes.cesto);
    expect(recusas(fazer(desfeito, recolher(hora)).eventos)).toEqual([]);
  });
});

describe('viagem da caminhonete', () => {
  const carregado: Estado = { ...inicio, moedas: 10, cesto: { alface: 3, ovo: 1 } };
  const vale = regras.valorDoCesto(carregado);
  const vender = (hora = em): Acao => ({ tipo: 'vender', em: hora });
  const saiu = fazer(carregado, vender()).estado;
  /** O que `jogo.desfazer` faz: a fazenda de antes, com o relógio de agora. */
  const desfazer = (volta: Estado, atual: Estado, hora: number) => passar({ ...volta, relogio: atual.relogio }, hora);

  it('leva o cesto, e a moeda só entra na volta', () => {
    expect(fazer(carregado, vender()).eventos).toEqual([{ tipo: 'caminhoneteSaiu', itens: carregado.cesto, moedas: vale }]);
    expect(saiu).toMatchObject({ moedas: 10, cesto: {}, viagem: { saiuEm: COMECO, itens: carregado.cesto, moedas: vale } });
    expect(regras.viagemVoltaEm(carregado)).toBeNull();
    expect(regras.viagemVoltaEm(saiu)).toBe(COMECO + VIAGEM);
    expect(passar(saiu, COMECO + VIAGEM - 1).moedas).toBe(10);
    const volta = fazer(saiu, { tipo: 'passarTempo', em: COMECO + VIAGEM });
    expect(volta.eventos).toEqual([{ tipo: 'caminhoneteVoltou', itens: carregado.cesto, moedas: vale }]);
    expect(volta.estado).toMatchObject({ moedas: 10 + vale, viagem: null });
  });

  it('enquanto está fora não vende de novo, mas o resto do jogo segue', () => {
    const colheu = { ...saiu, cesto: { alface: 1 } };
    expect(motivo(colheu, vender(COMECO + 1000))).toEqual(['caminhoneteFora']);
    expect(motivo(saiu, vender(COMECO + 1000))).toEqual(['caminhoneteFora']);
    expect(fazer(saiu, { tipo: 'limpar', em: COMECO + 1000, alvos: [{ x: 0, y: 0 }] }).eventos[0]!.tipo).toBe('limpou');
  });

  it('a moeda entra antes da ação que chega depois da hora: dá para gastar e vender na mesma', () => {
    const rico = { ...saiu, viagem: { ...saiu.viagem!, moedas: 500 }, cesto: { alface: 1 } };
    const hora = COMECO + VIAGEM;
    expect(fazer(rico, { tipo: 'comprarQuarto', em: hora, quarto: 1 }).eventos.map((e) => e.tipo)).toEqual(['caminhoneteVoltou', 'comprouQuarto']);
    expect(fazer(rico, vender(hora)).eventos.map((e) => e.tipo)).toEqual(['caminhoneteVoltou', 'caminhoneteSaiu']);
  });

  it('chega com o jogo fechado, depois de salvar e abrir, e paga uma vez só', () => {
    const aberto = desempacotar(JSON.parse(JSON.stringify(empacotar(saiu, COMECO, FORMATO_ATUAL))), FORMATO_ATUAL);
    expect(aberto).toEqual(saiu);
    let estado = aberto;
    let pagou = 0;
    for (let i = 0; i < 300; i++) {
      // Relógio do aparelho pulando para todo lado, para trás e para frente.
      const r = fazer(estado, { tipo: 'passarTempo', em: COMECO + Math.round((sortear(9, i) - 0.4) * 1000 * HORA) });
      pagou += r.eventos.filter((e) => e.tipo === 'caminhoneteVoltou').length;
      estado = r.estado;
    }
    expect(pagou).toBe(1);
    expect(estado.moedas).toBe(10 + vale);
  });

  it('atrasar o relógio no meio não prende a caminhonete', () => {
    const atrasado = passar(passar(saiu, COMECO + 3000), COMECO - 24 * HORA);
    expect(passar(atrasado, COMECO - 24 * HORA + VIAGEM - 3001).viagem).not.toBeNull();
    expect(passar(atrasado, COMECO - 24 * HORA + VIAGEM - 3000).moedas).toBe(10 + vale);
  });

  it('desfazer a venda, no meio da viagem ou depois da volta, devolve a carga e não deixa moeda', () => {
    for (const depois of [3000, VIAGEM, VIAGEM + 60_000]) {
      const hora = COMECO + depois;
      const desfeito = desfazer(carregado, passar(saiu, hora), hora);
      expect(desfeito).toMatchObject({ moedas: 10, cesto: carregado.cesto, viagem: null });
      expect(passar(desfeito, hora + HORA).moedas).toBe(10);
      expect(fazer(desfeito, vender(hora)).eventos.map((e) => e.tipo)).toEqual(['caminhoneteSaiu']);
    }
  });

  it('desfazer outro gesto feito durante a viagem não perde nem duplica a moeda', () => {
    const gesto: Acao = { tipo: 'limpar', em: COMECO + 2000, alvos: [{ x: 0, y: 0 }] };
    const limpou = fazer(saiu, gesto).estado;
    // Desfeito ainda com ela na estrada, na hora da volta, e bem depois.
    for (const depois of [3000, VIAGEM, VIAGEM + 60_000]) {
      const hora = COMECO + depois;
      const desfeito = desfazer(saiu, passar(limpou, hora), hora);
      expect(desfeito.lotes).toEqual(saiu.lotes);
      expect(desfeito.viagem === null).toBe(depois >= VIAGEM);
      expect(passar(desfeito, hora + HORA).moedas).toBe(10 + vale);
    }
  });
});

describe('foice e níveis da mão', () => {
  it('corta 2 x 2 desde o começo, e todo nível até o último ainda aumenta alguma coisa', () => {
    const ferramentas = ['foice', 'enxada', 'semente', 'cesto'] as const;
    const lados = (mao: number) => ferramentas.map((f) => regras.alcance({ ...inicio, melhorias: { ...inicio.melhorias, mao } }, f));
    expect(lados(0)).toEqual([2, 1, 1, 1]);
    for (let nivel = 1; nivel <= NIVEIS_DA_MAO.length; nivel++) {
      const [antes, depois] = [lados(nivel - 1), lados(nivel)];
      for (const [i, lado] of depois.entries()) expect(lado - antes[i]!).toBeOneOf([0, 1]);
      expect(depois).not.toEqual(antes);
    }
    expect(lados(NIVEIS_DA_MAO.length)).toEqual([5, 5, 5, 5]);
    const noMaximo = { ...inicio, melhorias: { ...inicio.melhorias, mao: NIVEIS_DA_MAO.length } };
    expect(regras.precoDaMelhoria(noMaximo, 'mao')).toBeNull();
  });
});

describe('vizinha', () => {
  const pobre = (galinheiro: Partial<Estado['galinheiro']>): Estado => ({
    ...inicio,
    moedas: 0,
    galinheiro: { arrumado: true, galinhas: [FOME], ovosGuardados: 0, ...galinheiro },
  });
  const ajudou = (estado: Estado) => fazer(estado, { tipo: 'passarTempo', em }).eventos.map((e) => e.tipo);

  it('ajuda quem só tem galinha com fome; com ovo no ninho ou a caminho, não precisa', () => {
    expect(ajudou(pobre({}))).toEqual(['vizinhaAjudou']);
    expect(ajudou(pobre({ ovosGuardados: 1 }))).toEqual([]);
    expect(ajudou(pobre({ galinhas: [{ comeu: { racao: 'alface', quando: comoTempoDeJogo(COMECO) } }] }))).toEqual([]);
    expect(casaLibera(1).culturas).toContain(VIZINHA_DA.cultura);
  });

  it('com a moeda a caminho não ajuda; se nada está a caminho, ajuda', () => {
    const vendeu = fazer({ ...pobre({}), cesto: { alface: 1 } }, { tipo: 'vender', em });
    expect(vendeu.eventos.map((e) => e.tipo)).toEqual(['caminhoneteSaiu']);
    expect(ajudou(vendeu.estado)).toEqual([]);
    const voltou = fazer(vendeu.estado, { tipo: 'passarTempo', em: COMECO + VIAGEM });
    expect(voltou.eventos.map((e) => e.tipo)).toEqual(['caminhoneteVoltou']);
    expect(ajudou({ ...voltou.estado, moedas: 0 })).toEqual(['vizinhaAjudou']);
  });

  it('dar a última alface para a galinha, sem moeda, ainda leva a dinheiro', () => {
    const estado = repetir(regras, { ...pobre({}), cesto: { alface: 1 } }, [
      { tipo: 'alimentar', em, galinha: 0, racao: 'alface' },
      { tipo: 'recolherOvos', em: COMECO + espera('alface') },
      { tipo: 'vender', em: COMECO + espera('alface') },
      { tipo: 'passarTempo', em: COMECO + espera('alface') + VIAGEM },
    ]);
    expect(estado.moedas).toBe(VENDA_DO_OVO);
    expect(estado.sementes).toEqual({});
  });
});

describe('partida qualquer, no começo novo', () => {
  /** Partida inventada com todas as ações, inclusive as que são recusadas. */
  function partida(quantas: number, semente: number): Acao[] {
    const dado = (assunto: number, i: number, lados: number) => Math.floor(sortear(semente, assunto, i) * lados);
    const tipos = ['limpar', 'limpar', 'preparar', 'preparar', 'plantar', 'plantar', 'regar', 'colher', 'colher', 'colher', 'vender',
      'comprarLote', 'comprarMelhoria', 'comprarQuarto', 'melhorarCasa', 'arrumarGalinheiro', 'comprarGalinha', 'alimentar', 'alimentar', 'recolherOvos'] as const;
    let hora = COMECO;
    return Array.from({ length: quantas }, (_, i): Acao => {
      hora += dado(1, i, 6000);
      const tipo = tipos[dado(2, i, tipos.length)]!;
      const alvos = [{ x: dado(3, i, 8), y: dado(4, i, 4) }];
      switch (tipo) {
        case 'plantar':
          return { tipo, em: hora, alvos, cultura: (['alface', 'alface', 'cenoura', 'milho'] as const)[dado(5, i, 4)]! };
        case 'comprarLote':
          return { tipo, em: hora, lote: { x: dado(5, i, 3) - 1, y: dado(6, i, 3) - 1 } };
        case 'comprarMelhoria':
          return { tipo, em: hora, melhoria: (['mao', 'cesto', 'regador'] as const)[dado(5, i, 3)]! };
        case 'comprarQuarto':
          return { tipo, em: hora, quarto: QUARTOS[dado(5, i, 4)]! };
        case 'alimentar':
          return { tipo, em: hora, galinha: dado(5, i, 9), racao: dado(6, i, 3) ? 'alface' : 'milho' };
        case 'limpar':
        case 'preparar':
        case 'regar':
        case 'colher':
          return { tipo, em: hora, alvos };
        default:
          return { tipo, em: hora };
      }
    });
  }

  it.each([1, 2, 3])('semente %d: sempre igual, só dados simples, tudo no lugar, e volta igual do salvamento', (semente) => {
    const acoes = partida(3000, semente);
    const vistos = new Set<string>();
    let estado = congelar({ ...regras.estadoInicial(semente, COMECO), moedas: 1500 });
    const primeiro = estado;
    let [saiu, voltou] = [0, 0];
    acoes.forEach((acao, i) => {
      const r = regras.aplicar(estado, congelar(acao));
      estado = congelar(r.estado);
      for (const e of r.eventos) {
        vistos.add(e.tipo);
        if (e.tipo === 'caminhoneteSaiu') saiu += e.moedas;
        if (e.tipo === 'caminhoneteVoltou') voltou += e.moedas;
      }
      expect(voltou + (estado.viagem?.moedas ?? 0)).toBe(saiu);
      if (i % 50) return;
      const noCesto = Object.values(estado.cesto).reduce((a, b) => a + b, 0);
      expect(noCesto).toBeLessThanOrEqual(regras.tamanhoDoCesto(estado));
      for (const n of [estado.moedas, estado.galinheiro.ovosGuardados, ...Object.values(estado.cesto)]) {
        expect(Number.isInteger(n) && n >= 0).toBe(true);
      }
      expect(estado.galinheiro.galinhas.length).toBeLessThanOrEqual(casaLibera(estado.casa).galinhas);
      if (Object.keys(estado.lotes).length > 1) expect(estado.quartos).toEqual([true, true, true, true]);
      expect(JSON.parse(JSON.stringify(estado))).toEqual(estado);
      expect(desempacotar(JSON.parse(JSON.stringify(empacotar(estado, COMECO, FORMATO_ATUAL))), FORMATO_ATUAL)).toEqual(estado);
    });
    expect(repetir(regras, primeiro, acoes)).toEqual(estado);
    for (const tipo of ['comprouQuarto', 'melhorouCasa', 'arrumouGalinheiro', 'comprouGalinha', 'alimentou', 'recolheuOvos', 'caminhoneteSaiu', 'caminhoneteVoltou', 'recusou']) {
      expect([...vistos]).toContain(tipo);
    }
  });
});
