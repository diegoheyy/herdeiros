import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DIRECOES_DO_CHAO,
  FERRAMENTAS,
  FIGURAS_DA_ETAPA_1,
  TRALHAS,
  conferirIndice,
  escolherQuadro,
  type IndiceDeFiguras,
  type NomeDaFigura,
  type Quadro,
} from '../../src/contratos';

// A arte de verdade, gerada por `npm run figuras`. Aqui só se confere o que foi gravado.
const pasta = join(process.cwd(), 'public/figuras');
const indice = JSON.parse(readFileSync(join(pasta, 'indice.json'), 'utf8')) as IndiceDeFiguras;

/** Figura a mais, ainda sem nome no contrato: o chão por baixo do capim de `terra/mato`. */
const CHAO_SECO = 'terra/seco' as NomeDaFigura;

const quadrosFixos = (nome: NomeDaFigura): readonly Quadro[] => {
  const figura = indice.figuras[nome]!;
  if (figura.modo === 'movel') throw new Error(`${nome} é móvel`);
  return figura.quadros;
};

/** Largura e altura escritas no cabeçalho do WebP com transparência (VP8X). */
function medidaDoWebp(arquivo: string): { largura: number; altura: number } {
  const b = readFileSync(arquivo);
  expect(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16)).toBe('RIFFWEBPVP8X');
  return { largura: b.readUIntLE(24, 3) + 1, altura: b.readUIntLE(27, 3) + 1 };
}

describe('figuras da etapa 1', () => {
  it('tem todas as figuras, sem problema nenhum no índice', () => {
    expect(conferirIndice(indice, FIGURAS_DA_ETAPA_1)).toEqual([]);
  });

  it('cabe em duas folhas de 2048 x 2048, e o índice diz o tamanho certo delas', () => {
    expect(indice.folhas.length).toBeLessThanOrEqual(2);
    for (const { arquivo, largura, altura, pixelsPorQuadrado } of indice.folhas) {
      expect(existsSync(join(pasta, arquivo))).toBe(true);
      expect(medidaDoWebp(join(pasta, arquivo))).toEqual({ largura, altura });
      expect(Math.max(largura, altura)).toBeLessThanOrEqual(2048);
      expect(pixelsPorQuadrado).toBe(256);
    }
    const noDisco = readdirSync(pasta).filter((f) => f.endsWith('.webp')).sort();
    expect(noDisco).toEqual(indice.folhas.map((f) => f.arquivo).sort());
  });

  it('a terra cobre o losango inteiro com sobra, para não aparecer costura, e varia', () => {
    for (const nome of [CHAO_SECO, 'terra/limpo', 'terra/preparado', 'terra/molhado'] as const) {
      const quadros = quadrosFixos(nome);
      expect(new Set(quadros.map((q) => `${q.x},${q.y}`)).size).toBeGreaterThanOrEqual(5);
      for (const { largura, altura, apoio } of quadros) {
        expect(apoio.x).toBeGreaterThan(128);
        expect(largura - apoio.x).toBeGreaterThan(128);
        expect(apoio.y).toBeGreaterThan(64);
        expect(altura - apoio.y).toBeGreaterThan(64);
      }
    }
  });

  it('o mato vai do mais ralo ao mais alto', () => {
    const alturas = quadrosFixos('terra/mato').map((q) => q.apoio.y);
    expect(alturas.at(-1)!).toBeGreaterThan(alturas[0]! * 2);
  });

  it('a luva fica acima do ponto do dedo, para o dedo não tapar', () => {
    for (const ferramenta of FERRAMENTAS) {
      const { altura, apoio } = quadrosFixos(`mao/${ferramenta}`)[0]!;
      expect(altura - apoio.y, ferramenta).toBeLessThan(altura * 0.2);
    }
  });

  it('o que fica em pé tem sombra separada', () => {
    for (const tipo of TRALHAS) for (const q of quadrosFixos(`tralha/${tipo}`)) expect(q.sombra).toBeDefined();
    for (const nome of ['cenario/casinha', 'cenario/cercaX', 'cenario/cercaY', 'cenario/porteira', 'cenario/placa'] as const) {
      expect(quadrosFixos(nome)[0]!.sombra).toBeDefined();
    }
  });

  it('o que é vivo se mexe', () => {
    for (const nome of ['planta/alface/3', 'planta/cenoura/2', 'planta/milho/3', 'cenario/fumaca'] as const) {
      const figura = indice.figuras[nome]!;
      const vistos = new Set([0, 500, 1000, 1500].map((ms) => escolherQuadro(figura, { ms }).x + ',' + escolherQuadro(figura, { ms }).y));
      expect(vistos.size, nome).toBeGreaterThan(1);
    }
    const galinha = indice.figuras['movel/galinha']!;
    for (const sequencia of ['andando', 'ciscando'] as const) {
      for (const direcao of DIRECOES_DO_CHAO) {
        const quadros = Array.from({ length: 8 }, (_, i) => escolherQuadro(galinha, { ms: i * 130, sequencia, direcao }));
        expect(new Set(quadros).size, `${sequencia} ${direcao}`).toBeGreaterThan(1);
      }
    }
  });
});
