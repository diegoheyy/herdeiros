import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CAVALO_DE_PAU_MS,
  DIRECOES_DO_CHAO,
  FERRAMENTAS,
  FIGURAS_DA_ETAPA_1, FIGURAS_DA_ETAPA_2, FIGURAS_DA_ETAPA_3, FIGURAS_DA_ETAPA_4, FIGURAS_DA_ETAPA_5, FIGURAS_DA_ETAPA_6, FIGURAS_DA_ETAPA_7,
  FIGURAS_DO_COMECO_NOVO,
  TRALHAS,
  arrumarNoCesto,
  cavaloDePau,
  conferirIndice,
  escolherQuadro,
  quadroDoGiro,
  type FiguraFixa,
  type IndiceDeFiguras,
  type NomeDaFigura,
  type Quadro,
} from '../../src/contratos';
import { cortesDasFolhas } from '../../src/mundo/figuras';

// A arte de verdade, gerada por `npm run figuras`. Aqui só se confere o que foi gravado.
const pasta = join(process.cwd(), 'public/figuras');
const indice = JSON.parse(readFileSync(join(pasta, 'indice.json'), 'utf8')) as IndiceDeFiguras;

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
    expect(conferirIndice(indice, [...FIGURAS_DA_ETAPA_1, ...FIGURAS_DO_COMECO_NOVO, ...FIGURAS_DA_ETAPA_2, ...FIGURAS_DA_ETAPA_3, ...FIGURAS_DA_ETAPA_4, ...FIGURAS_DA_ETAPA_5, ...FIGURAS_DA_ETAPA_6, ...FIGURAS_DA_ETAPA_7])).toEqual([]);
  });

  it('para abrir, baixa até cinco folhas e 2,3 MB; o que só enfeita o movimento vem depois, em até 0,5 MB', () => {
    const peso = (arquivos: readonly string[]) => arquivos.reduce((soma, f) => soma + statSync(join(pasta, f)).size, 0);
    const [abrir, depois] = [indice.folhas.filter((f) => !f.depois), indice.folhas.filter((f) => f.depois && !f.gente && !f.bichos && !f.grupo)].map((l) => l.map((f) => f.arquivo)) as [string[], string[]];
    expect(abrir.length).toBeLessThanOrEqual(5);
    expect(peso([...abrir, 'indice.json'])).toBeLessThanOrEqual(2_300_000);
    expect(peso([...abrir, ...depois])).toBeLessThanOrEqual(2_500_000);
    expect(peso(depois)).toBeLessThanOrEqual(500_000);
    // A gente tem folha própria, que só baixa quando há ajudante.
    const daGente = indice.folhas.filter((f) => f.gente).map((f) => f.arquivo);
    expect(peso(daGente)).toBeLessThanOrEqual(800_000);
    expect(peso([...abrir, ...depois, ...daGente, 'indice.json'])).toBeLessThanOrEqual(3_450_000);

    // A casa grande, o caminhão e o descanso: só quando a fazenda usa, até 1,3 MB.
    expect(peso(indice.folhas.filter((f) => f.grupo && f.grupo !== 'campo' && f.grupo !== 'fabricas' && (f.grupo as string) !== 'natureza').map((f) => f.arquivo))).toBeLessThanOrEqual(1_300_000);
    // Setores e estradas (Etapa 5): só baixa quem usa, até 1,2 MB.
    expect(peso(indice.folhas.filter((f) => f.grupo === 'campo').map((f) => f.arquivo))).toBeLessThanOrEqual(1_200_000);
    // Fábricas, café e produtos feitos (Etapa 6): idem.
    expect(peso(indice.folhas.filter((f) => f.grupo === 'fabricas').map((f) => f.arquivo))).toBeLessThanOrEqual(1_200_000);
    // Água e energia (Etapa 7): folha própria, pequena, para não gastar memória de quem não usa.
    const daNatureza = indice.folhas.filter((f) => (f.grupo as string) === 'natureza');
    expect(daNatureza).toHaveLength(1);
    expect(peso(daNatureza.map((f) => f.arquivo))).toBeLessThanOrEqual(400_000);
    expect(daNatureza[0]!.largura * daNatureza[0]!.altura).toBeLessThanOrEqual(1024 * 1024);
    // Os bichos também: só baixa quem tem bicho, e somam até 1 MB.
    expect(peso(indice.folhas.filter((f) => f.bichos).map((f) => f.arquivo))).toBeLessThanOrEqual(1_000_000);

    const enfeites = Object.entries(indice.figuras).filter(([, f]) => indice.folhas[f.folha]!.depois && !indice.folhas[f.folha]!.gente && !indice.folhas[f.folha]!.bichos && !indice.folhas[f.folha]!.grupo).map(([nome]) => nome);
    expect(enfeites.sort()).toEqual(['cenario/marcaDePneu', 'cenario/poeira', 'movel/caminhoneteGirando']);
  });

  it('as folhas têm até 2048 x 2048, e o índice diz o tamanho certo delas', () => {
    for (const { arquivo, largura, altura, pixelsPorQuadrado, depois, grupo } of indice.folhas) {
      expect(existsSync(join(pasta, arquivo))).toBe(true);
      expect(medidaDoWebp(join(pasta, arquivo))).toEqual({ largura, altura });
      expect(Math.max(largura, altura)).toBeLessThanOrEqual(2048);
      expect(pixelsPorQuadrado).toBe((depois && !grupo) || (grupo && pixelsPorQuadrado === 160) ? 160 : 256);
    }
    const noDisco = readdirSync(pasta).filter((f) => f.endsWith('.webp')).sort();
    expect(noDisco).toEqual(indice.folhas.map((f) => f.arquivo).sort());
  });

  it('a terra cobre o losango inteiro com sobra, para não aparecer costura, e varia', () => {
    for (const nome of ['terra/seco', 'terra/limpo', 'terra/preparado', 'terra/molhado'] as const) {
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
    for (const ferramenta of [...FERRAMENTAS, 'racao', 'foice'] as const) {
      const { altura, apoio } = quadrosFixos(`mao/${ferramenta}`)[0]!;
      expect(altura - apoio.y, ferramenta).toBeLessThan(altura * 0.2);
    }
  });

  it('o que fica em pé tem sombra separada', () => {
    for (const tipo of TRALHAS) for (const q of quadrosFixos(`tralha/${tipo}`)) expect(q.sombra).toBeDefined();
    for (const nome of ['cenario/casinha', 'cenario/cercaX', 'cenario/cercaY', 'cenario/porteira', 'cenario/placa'] as const) {
      expect(quadrosFixos(nome)[0]!.sombra).toBeDefined();
    }
    for (const nome of FIGURAS_DO_COMECO_NOVO) {
      if (/^(cenario|movel)/.test(nome) && !['cenario/porteiraFrente', 'cenario/marcaDePneu', 'cenario/poeira'].includes(nome)) expect(quadrosFixos(nome)[0]!.sombra, nome).toBeDefined();
    }
  });

  it('a casa cresce a cada nível, e nenhuma passa do canto de 4 x 3 quadrados, que é o lugar dela', () => {
    const [barraco, casinha, casaVaranda] = (['cenario/barraco', 'cenario/casinha', 'cenario/casaVaranda'] as const).map((n) => quadrosFixos(n)[0]!);
    expect(barraco!.largura).toBeLessThan(casinha!.largura);
    expect(casinha!.largura).toBeLessThan(casaVaranda!.largura);
    // Canto da frente: 2 quadrados para o lado e 1,3 para a frente (degrau). Cada um desce 64 px na folha.
    for (const { altura, apoio } of [barraco!, casinha!, casaVaranda!]) expect(altura - apoio.y).toBeLessThanOrEqual((2 + 1.3) * 64);
  });

  it('a boca da chaminé fica no mesmo ponto nas três casas: a fumaça sai dela', () => {
    // 43 px à esquerda e 268 px acima do apoio, no zoom 1: a figura tem de chegar até ali.
    for (const nome of ['cenario/barraco', 'cenario/casinha', 'cenario/casaVaranda'] as const) {
      const { apoio } = quadrosFixos(nome)[0]!;
      expect(apoio.x, nome).toBeGreaterThan(43 * 2);
      expect(apoio.y, nome).toBeGreaterThanOrEqual(268 * 2);
    }
  });

  it('a caminhonete anda e fica vazia nas quatro direções: só a roda e o balanço mudam', () => {
    const carro = indice.figuras['movel/caminhonete']!;
    const lugar = (r: { x: number; y: number }) => `${r.x},${r.y}`;
    for (const [parada, andando] of [['parada', 'andando'], ['paradaVazia', 'andandoVazia']] as const) {
      for (const direcao of DIRECOES_DO_CHAO) {
        const quieta = escolherQuadro(carro, { ms: 0, sequencia: parada, direcao });
        const passos = Array.from({ length: 4 }, (_, i) => escolherQuadro(carro, { ms: i * 70, sequencia: andando, direcao }));
        expect(quieta.sobre).toBeUndefined();
        for (const q of passos) expect(lugar(q)).toBe(lugar(quieta));
        for (const roda of [0, 1]) expect(new Set(passos.map((q) => lugar(q.sobre![roda]!))).size, `${andando} ${direcao}`).toBe(4);
        expect(new Set(passos.map((q) => q.apoio.y)).size).toBeGreaterThan(1);
      }
    }
    const [cheia, vazia] = (['parada', 'paradaVazia'] as const).map((sequencia) => escolherQuadro(carro, { ms: 0, sequencia }));
    expect(lugar(cheia!)).not.toBe(lugar(vazia!));
  });

  it('o cavalo de pau vira 180 graus sem salto, e termina parado na vaga olhando SE', () => {
    const giro = indice.figuras['movel/caminhoneteGirando'] as FiguraFixa;
    const quadros = Array.from({ length: 67 }, (_, i) => cavaloDePau((i * 1000) / 60 / CAVALO_DE_PAU_MS)); // a 60 por segundo
    expect(quadros[0]!.volta).toBe(0.5); // chega olhando NO
    for (const [i, q] of quadros.entries()) {
      if (i === 0) continue;
      const antes = quadros[i - 1]!;
      const virou = antes.volta - q.volta;
      expect(virou).toBeGreaterThanOrEqual(0); // só para um lado
      expect(virou).toBeLessThanOrEqual(1 / 48); // nunca pula um desenho
      expect(Math.hypot(q.x - antes.x, q.y - antes.y)).toBeLessThan(0.12);
    }
    const fim = cavaloDePau(1);
    expect([fim.x, fim.y, fim.volta].map((n) => Math.abs(n))).toEqual([0, 0, 0].map((n) => expect.closeTo(n)));
    // Um desenho para cada ângulo, do NO ao SE, passando por SO.
    expect(new Set(giro.quadros.map((q) => `${q.x},${q.y}`)).size).toBe(25);
    expect(quadroDoGiro(giro, 0.5)).toBe(giro.quadros[0]);
    expect(quadroDoGiro(giro, 0.25)).toBe(giro.quadros[12]);
    expect(quadroDoGiro(giro, 0)).toBe(giro.quadros[24]);
  });

  it('o cesto começa vazio, enche sem diminuir e mostra o que foi colhido', () => {
    expect(arrumarNoCesto({}, 27)).toEqual([]);
    expect(arrumarNoCesto({ alface: 0 }, 27)).toEqual([]);
    expect(arrumarNoCesto({ cenoura: 1 }, 800).map((p) => p.item)).toEqual(['cenoura']);
    for (const cabe of [27, 827]) {
      let antes = 0;
      for (let n = 1; n <= cabe; n++) {
        const pecas = arrumarNoCesto({ alface: n }, cabe);
        expect(pecas.length).toBeGreaterThanOrEqual(antes);
        expect(pecas.length).toBeLessThanOrEqual(n);
        antes = pecas.length;
      }
      expect(antes).toBe(14);
    }
    const cheio = arrumarNoCesto({ alface: 9, cenoura: 9, milho: 6, ovo: 3 }, 27);
    expect(new Set(cheio.map((p) => p.item))).toEqual(new Set(['alface', 'cenoura', 'milho', 'ovo']));
  });

  it('o que é vivo se mexe', () => {
    for (const nome of ['planta/alface/3', 'planta/cenoura/2', 'planta/milho/3', 'cenario/fumaca'] as const) {
      const figura = indice.figuras[nome]!;
      const vistos = new Set([0, 500, 1000, 1500].map((ms) => escolherQuadro(figura, { ms }).x + ',' + escolherQuadro(figura, { ms }).y));
      expect(vistos.size, nome).toBeGreaterThan(1);
    }
    const galinha = indice.figuras['movel/galinha']!;
    for (const sequencia of ['andando', 'ciscando', 'comendo', 'comFome'] as const) {
      for (const direcao of DIRECOES_DO_CHAO) {
        const quadros = Array.from({ length: 8 }, (_, i) => escolherQuadro(galinha, { ms: i * 260, sequencia, direcao }));
        expect(new Set(quadros.map((q) => `${q.x},${q.y}`)).size, `${sequencia} ${direcao}`).toBeGreaterThan(1);
      }
    }
  });
});

describe('o que vai para a placa em metade do tamanho', () => {
  const metades = (cortes: ReturnType<typeof cortesDasFolhas>) => cortes.flatMap((c, i) => (c.metade ? [i] : []));
  const folhaDe = (nome: NomeDaFigura) => indice.figuras[nome]!.folha;

  it('o giro dos veículos, a casa grande e o descanso; o resto vai inteiro', () => {
    const quais = metades(cortesDasFolhas(indice, false));
    for (const nome of ['movel/caminhoneteGirando', 'movel/caminhaoGirando', 'cenario/sobrado', 'cenario/detalhe1', 'movel/descanso1'] as const) expect(quais, nome).toContain(folhaDe(nome));
    expect(quais).toHaveLength(5);
  });

  it('as quatro folhas do começo só com a chave ligada', () => {
    expect(metades(cortesDasFolhas(indice, false, true))).toEqual(expect.arrayContaining([0, 1, 2, 3]));
    expect(metades(cortesDasFolhas(indice, false, false))).not.toContain(0);
  });

  it('com o caminhão, da folha da caminhonete girando só vem a poeira', () => {
    const giro = folhaDe('movel/caminhoneteGirando');
    expect(cortesDasFolhas(indice, false)[giro]!.pedaco).toBeNull();
    const pedaco = cortesDasFolhas(indice, true)[giro]!.pedaco!;
    expect(pedaco.largura * pedaco.altura).toBeLessThan(512 * 1024);
    for (const q of quadrosFixos('cenario/poeira')) {
      expect(q.x).toBeGreaterThanOrEqual(pedaco.x);
      expect(q.x + q.largura).toBeLessThanOrEqual(pedaco.x + pedaco.largura);
      expect(q.y + q.altura).toBeLessThanOrEqual(pedaco.y + pedaco.altura);
    }
  });
});
