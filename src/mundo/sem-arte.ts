import type { Figura, FiguraFixa, IndiceDeFiguras, NomeDaFigura, Quadro } from '../contratos';
import { ALTURA_DO_QUADRADO as A, LARGURA_DO_QUADRADO as L } from '../contratos';
import { Empacotador } from './empacotador';

/**
 * DESENHO DE EMERGÊNCIA
 *
 * Quando uma folha de figuras não baixa (internet que cai no meio), o jogo abre assim mesmo, com formas
 * lisas no lugar. Não é arte: é para dar para jogar até recarregar. Só é baixado se for preciso.
 */
type Caixa = readonly [esquerda: number, cima: number, direita: number, baixo: number];
type Forma = readonly [caixa: Caixa, desenha: (c: CanvasRenderingContext2D) => void];

const TRACO = '#4a342a';
const DOBRO = 2;

function pintar(c: CanvasRenderingContext2D, cor: string): void {
  c.fillStyle = cor;
  c.fill();
  c.strokeStyle = TRACO;
  c.lineWidth = 2.4;
  c.lineJoin = 'round';
  c.stroke();
}

const losango = (cor: string): Forma => [
  [-L / 2 - 2, -A / 2 - 1, L / 2 + 2, A / 2 + 1],
  (c) => {
    c.beginPath();
    for (const [x, y] of [[0, -A / 2 - 1], [L / 2 + 2, 0], [0, A / 2 + 1], [-L / 2 - 2, 0]] as const) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = cor;
    c.fill();
  },
];
/** Um bloco de cantos redondos, com o pé (ou o meio) no apoio. */
const bloco = (cor: string, largura: number, altura: number, pe = 0): Forma => [
  [-largura / 2 - 3, pe - altura - 3, largura / 2 + 3, pe + 3],
  (c) => {
    c.beginPath();
    c.roundRect(-largura / 2, pe - altura, largura, altura, Math.min(largura, altura) * 0.3);
    pintar(c, cor);
  },
];
/** Um tramo na beira do quadrado: `lado` 1 desce para a direita (x), -1 para a esquerda (y). */
const tramo = (cor: string, lado: 1 | -1, quantos = 1): Forma => [
  [-L / 2, -60, L / 2, 40],
  (c) => {
    const [dx, dy] = [(L / 4) * quantos * lado, (A / 4) * quantos];
    c.beginPath();
    for (const [x, y] of [[-dx, -dy - 34], [dx, dy - 34], [dx, dy - 22], [-dx, -dy - 22]] as const) c.lineTo(x, y);
    c.closePath();
    pintar(c, cor);
  },
];

const CHAO: Record<string, string> = { seco: '#eee5cf', limpo: '#d3dab2', preparado: '#9c7556', molhado: '#7b5946', estradaX: '#f2e4c8', estradaY: '#f2e4c8' };
const FRUTO: Record<string, string> = { alface: '#92a968', cenoura: '#e38d4f', milho: '#efc65f', tomate: '#d9584a', batata: '#dcb47a', feijao: '#e2b878', morango: '#d6453f', abobora: '#eda23d', trigo: '#e3b24c', cana: '#c3b458' };
const CENARIO: Record<string, Forma> = {
  cercaX: tramo('#c0b09c', 1),
  cercaY: tramo('#c0b09c', -1),
  cercaNovaX: tramo('#dfc29a', 1),
  cercaNovaY: tramo('#dfc29a', -1),
  porteira: tramo('#987252', -1, 2),
  casinha: bloco('#f3e5c9', 260, 200, 50),
  fumaca: bloco('#fbf5e8', 1, 1),
  placa: bloco('#dfc29a', 120, 46, -40),
  barraco: bloco('#c3a988', 220, 150, 50),
  casaVaranda: bloco('#f3e5c9', 300, 220, 50),
  galinheiroVelho: bloco('#a89a84', 170, 110, 24),
  galinheiro: bloco('#dfc29a', 170, 120, 24),
  ninho0: bloco('#c9a86a', 60, 24, 10),
  ninho1: bloco('#e8d49a', 60, 28, 10),
  ninho2: bloco('#eede9f', 60, 32, 10),
  ninho3: bloco('#fbf1c0', 60, 36, 10),
  comedouroVazio: bloco('#987252', 100, 28, 12),
  comedouroCheio: bloco('#efc65f', 100, 32, 12),
  ovo: bloco('#fbf5e8', 34, 42, 8),
  capimCortado: bloco('#b8c981', 70, 12, 4),
  porteiraFrente: bloco('#987252', 14, 70, 4),
  quadro: bloco('#dfc29a', 110, 90),
  paiol1: bloco('#c8a076', 130, 100, 30),
  paiol2: bloco('#c8a076', 180, 120, 36),
  paiol3: bloco('#c8a076', 220, 140, 40),
};

function formaDe(nome: NomeDaFigura): Forma {
  const [grupo, qual, fase] = nome.split('/') as [string, string, string?];
  switch (grupo) {
    case 'terra':
      return qual === 'mato' ? bloco('#b8c981', 60, 30, 8) : losango(CHAO[qual]!);
    case 'planta':
      return fase === '3' ? bloco(FRUTO[qual]!, 46, qual === 'milho' ? 90 : 40, 8) : bloco('#92a968', 14 + 12 * Number(fase), 10 + 12 * Number(fase), 6);
    case 'cenario':
      return CENARIO[qual] ?? bloco('#c3b8a4', 40, 30, 8); // enfeite sem forma própria
    case 'mao':
      return bloco('#fbf1da', 56, 56, -10);
    case 'movel':
      return qual === 'galinha' ? bloco('#fbf5e8', 28, 26, 2) : bloco('#9bb9c2', 150, 80, 24);
    default:
      return bloco('#c3b8a4', 40, 30, 8); // tralha
  }
}

export function desenharSemArte(nomes: readonly NomeDaFigura[]): { tela: HTMLCanvasElement; indice: IndiceDeFiguras } {
  const folha = new Empacotador();
  const guardados = nomes.map((nome) => {
    const [caixa, desenha] = formaDe(nome);
    return { nome, ...folha.guardar(...caixa, DOBRO, desenha) };
  });
  const { tela, lugar } = folha.fechar();
  const figuras: Partial<Record<NomeDaFigura, Figura>> = {};
  for (const { nome, id, apoio } of guardados) {
    const quadros: [Quadro] = [{ ...lugar(id), apoio }];
    figuras[nome] = nome.startsWith('movel/')
      ? { modo: 'movel', folha: 0, sequencias: { parada: { msPorQuadro: 1000, direcoes: { SE: quadros } } } }
      : ({ modo: 'parada', folha: 0, quadros } satisfies FiguraFixa);
  }
  return {
    tela,
    indice: { formato: 1, folhas: [{ arquivo: '', largura: tela.width, altura: tela.height, pixelsPorQuadrado: L * DOBRO }], figuras },
  };
}
