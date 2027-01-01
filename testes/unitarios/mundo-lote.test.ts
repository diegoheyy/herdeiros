import { Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { comoTempoDeJogo, type Lote, type Quadrado } from '../../src/contratos';
import type { Figuras, Peca } from '../../src/mundo/figuras';
import { gerarLote } from '../../src/mundo/gerador';
import { LoteNoMapa, type Arredores } from '../../src/mundo/lote-no-mapa';
import { regras } from './apoio';

const AGORA = comoTempoDeJogo(1e9);
const SEM_NADA: Arredores = { preco: null, terreno: { meu: () => false, aVenda: () => false }, placa: { x: 6, y: 0.9 }, quartos: null };

/** Figuras sem imagem, que anotam os pedidos. Planta tem 4 quadros de 420 ms, como na arte. */
function figurasDeMentira() {
  const prontas = new Map<string, Peca>();
  const pedidos: { nome: string; variacao: number }[] = [];
  const dar = (chave: string): Peca => {
    if (!prontas.has(chave)) prontas.set(chave, { textura: new Texture(), ax: 0.5, ay: 0.5, escala: 0.5 });
    return prontas.get(chave)!;
  };
  const figuras: Figuras = {
    peca(nome, { ms = 0, variacao = 0 } = {}) {
      pedidos.push({ nome, variacao });
      const quadro = nome.startsWith('planta/') ? Math.floor(ms / 420) % 4 : 0;
      return { ...dar(`${nome}#${quadro}`), sombra: null, sobre: [] };
    },
    miudeza: dar,
    mao: () => dar('mao'),
    caminhonete: () => ({ ...dar('caminhonete'), sombra: null, sobre: [] }),
    pulsoDaFoice: { x: 0, y: 0 },
    enfeite: () => null,
    incompletas: false,
    giro: () => null,
    chamarGente: () => {},
    chamarSede: () => {},
    chamarBichos: () => {},
    chamarCampo() {},
    chamarFabricas() {},
    chamarNatureza() {},
    chamar() {},
    destruir: () => {},
  };
  return { figuras, pedidos };
}

function plantado(): Lote {
  const pe: Quadrado = { chao: 'preparado', tralha: null, planta: { cultura: 'milho', plantadaEm: comoTempoDeJogo(0), regadaEm: null } };
  return { x: 3, y: 3, dono: true, quadrados: Array.from({ length: 144 }, () => pe) };
}
const texturas = (item: LoteNoMapa) => Array.from({ length: 144 }, (_, i) => item.noQuadrado(i)!.corpo.texture);

describe('lote no mapa', () => {
  it('planta com vários quadros balança, cada pé no seu tempo', () => {
    const { figuras } = figurasDeMentira();
    const item = new LoteNoMapa({ figuras, regras, semente: 1 }, plantado(), SEM_NADA, AGORA);
    const antes = texturas(item);
    expect(new Set(antes).size).toBeGreaterThan(1); // não começam todas no mesmo quadro
    expect(item.ventar(0)).toBe(false); // mesmo instante, nada a trocar
    expect(item.ventar(420)).toBe(true);
    expect(texturas(item).every((t, i) => t !== antes[i])).toBe(true);
    item.ventar(4 * 420);
    expect(texturas(item)).toEqual(antes); // a volta completa cai no começo
  });

  it('balançar não mexe no tamanho nem na inclinação, que são dos efeitos', () => {
    const { figuras } = figurasDeMentira();
    const item = new LoteNoMapa({ figuras, regras, semente: 1 }, plantado(), SEM_NADA, AGORA);
    const { corpo } = item.noQuadrado(0)!;
    corpo.scale.set(0.3);
    corpo.skew.x = 0.1;
    item.ventar(420);
    expect([corpo.scale.x, corpo.skew.x]).toEqual([0.3, 0.1]);
  });

  it('lote sem planta não gasta com vento', () => {
    const { figuras, pedidos } = figurasDeMentira();
    const item = new LoteNoMapa({ figuras, regras, semente: 1 }, { ...gerarLote(1, { x: 3, y: 3 }), dono: true }, SEM_NADA, AGORA);
    pedidos.length = 0;
    expect(item.ventar(420)).toBe(false);
    expect(pedidos).toEqual([]);
  });

  it('a tralha que volta ao desfazer aparece, mesmo num lote desenhado já limpo', () => {
    const { figuras } = figurasDeMentira();
    const sujo: Quadrado = { chao: 'mato', tralha: { tipo: 'lata' }, planta: null };
    const limpo: Quadrado = { chao: 'limpo', tralha: null, planta: null };
    const lote = (quadrado: Quadrado): Lote => ({ x: 3, y: 3, dono: true, quadrados: Array.from({ length: 144 }, () => quadrado) });
    const lata = figuras.peca('tralha/lata').textura;
    for (const comeco of [sujo, limpo]) {
      const item = new LoteNoMapa({ figuras, regras, semente: 1 }, lote(comeco), SEM_NADA, AGORA);
      item.atualizar(lote(limpo), AGORA);
      expect(item.noQuadrado(7)!.tralha?.texture).not.toBe(lata);
      item.atualizar(lote(sujo), AGORA);
      const { tralha, corpo } = item.noQuadrado(7)!;
      expect(tralha!.texture).toBe(lata);
      expect(item.coisas.getChildIndex(tralha!)).toBe(item.coisas.getChildIndex(corpo) + 1); // na frente do mato dela
      expect(tralha!.position.x).not.toBe(0);
    }
  });

  it('o mato é baixo em volta da placa, e só com placa', () => {
    const altos = (preco: number | null) => {
      const { figuras, pedidos } = figurasDeMentira();
      const quadrados = Array.from({ length: 144 }, (): Quadrado => ({ chao: 'mato', tralha: null, planta: null }));
      new LoteNoMapa({ figuras, regras, semente: 1 }, { x: 3, y: 3, dono: false, quadrados }, { ...SEM_NADA, preco }, AGORA);
      const mato = pedidos.filter((p) => p.nome === 'terra/mato');
      expect(mato).toHaveLength(144);
      // Os quatro quadrados logo à frente da placa, que fica em (6; 0,9).
      return Math.max(...[1 * 12 + 5, 1 * 12 + 6, 2 * 12 + 6, 2 * 12 + 7].map((i) => mato[i]!.variacao));
    };
    expect(altos(100)).toBeLessThanOrEqual(0.2);
    expect(altos(null)).toBeGreaterThan(0.2);
  });
});
