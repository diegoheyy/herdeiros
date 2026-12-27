import type { Page } from '@playwright/test';
import type { Lote, Ponto, Quadrado, Selecao } from '../../src/contratos';
import { abrir, doisQuadros, expect, ondeEsta, test, tocar } from './apoio';

const usar = (page: Page, ferramenta: Selecao['ferramenta']) =>
  page.evaluate((ferramenta) => window.herdeiros.mundo.usar({ ferramenta, cultura: 'alface' }), ferramenta);
const camera = (page: Page) => page.evaluate(() => ({ ...window.herdeiros.mundo.camera }));
const limpos = (page: Page) =>
  page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados.filter((q) => q.chao === 'limpo').length);

/** Passa pelos pontos num gesto só, sem nenhum aviso no meio: é o arrasto rápido. */
async function gesto(page: Page, comDedo: boolean, pontos: Ponto[]): Promise<void> {
  if (comDedo) {
    const cdp = await page.context().newCDPSession(page);
    await tocar(cdp, 'touchStart', [pontos[0]!]);
    for (const p of pontos.slice(1)) await tocar(cdp, 'touchMove', [p]);
    await tocar(cdp, 'touchEnd', []);
    return;
  }
  await page.mouse.move(pontos[0]!.x, pontos[0]!.y);
  await page.mouse.down();
  for (const p of pontos.slice(1)) await page.mouse.move(p.x, p.y);
  await page.mouse.up();
}

/** Troca a fazenda inteira, para testar cenas que levariam horas de jogo. */
async function montarFazenda(page: Page, lado: number, cultura: 'milho' | null): Promise<void> {
  await page.evaluate(
    ([lado, cultura]) => {
      const { jogo, regras } = window.herdeiros;
      const agora = Date.now() + jogo.estado.relogio.ajuste;
      const quadrado = (cultura
        ? { chao: 'preparado', tralha: null, planta: { cultura, plantadaEm: agora - 1e9, regadaEm: null } }
        : { chao: 'limpo', tralha: null, planta: null }) as Quadrado;
      const lotes: Record<string, Lote> = {};
      for (let i = 0; i < lado * lado; i++) {
        const [x, y] = [i % lado, Math.floor(i / lado)];
        lotes[`${x},${y}`] = { x, y, dono: true, quadrados: Array.from({ length: 144 }, () => quadrado) };
      }
      const aplicar = regras.aplicar;
      regras.aplicar = (estado) => ({ estado: { ...estado, moedas: 1e6, lotes }, eventos: [] });
      jogo.executar({ tipo: 'comprarLote', em: Date.now(), lote: { x: 0, y: 0 } });
      regras.aplicar = aplicar;
    },
    [lado, cultura] as const,
  );
  await doisQuadros(page);
}

test('abre perto o bastante para o dedo, com a casa à vista, e fica parado', async ({ page, viewport }, info) => {
  await abrir(page);
  const antes = await camera(page);
  expect(antes.zoom * 128).toBeGreaterThanOrEqual(64);
  const casa = await ondeEsta(page, 1, -3);
  expect(casa.x).toBeGreaterThan(0);
  expect(casa.x).toBeLessThan(viewport!.width);
  expect(casa.y).toBeGreaterThan(0);
  const horta = await ondeEsta(page, 5, 5);
  expect(horta.y).toBeLessThan(viewport!.height);
  await page.waitForTimeout(600);
  expect(await camera(page)).toEqual(antes);
  await info.attach('mundo', { body: await page.screenshot(), contentType: 'image/png' });
});

test('30 quadrados num gesto só, sem o mapa sair do lugar', async ({ page, viewport, hasTouch }) => {
  await abrir(page);
  await usar(page, 'pano');
  const antes = await camera(page);
  // Vai e volta por fileiras do lote; só as pontas de cada fileira são avisadas.
  const cabe = (p: Ponto) => p.x > 8 && p.y > 8 && p.x < viewport!.width - 8 && p.y < viewport!.height - 8;
  const pontos: Ponto[] = [];
  let quadrados = 0;
  for (let y = 0; y < 12 && quadrados < 40; y++) {
    const fila: Ponto[] = [];
    for (let x = 0; x < 12; x++) {
      const p = await ondeEsta(page, x, y);
      if (cabe(p)) fila.push(p);
    }
    if (fila.length === 0) continue;
    quadrados += fila.length;
    if (y % 2) fila.reverse();
    pontos.push(fila[0]!, fila.at(-1)!);
  }
  expect(quadrados).toBeGreaterThanOrEqual(30);
  await gesto(page, hasTouch, pontos);
  expect(await limpos(page)).toBeGreaterThanOrEqual(30);
  expect(await camera(page)).toEqual(antes);
  await page.waitForTimeout(700); // os efeitos acabam sem reclamar no console
  expect(await camera(page)).toEqual(antes);
});

test('cada ferramenta faz a sua parte, do mato à colheita', async ({ page, hasTouch }) => {
  await abrir(page);
  const caminho = [await ondeEsta(page, 4, 4), await ondeEsta(page, 6, 4)];
  const fila = () => page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados.slice(4 * 12 + 4, 4 * 12 + 7));
  await usar(page, 'pano');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).map((q) => q.chao)).toEqual(['limpo', 'limpo', 'limpo']);
  await usar(page, 'enxada');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).map((q) => q.chao)).toEqual(['preparado', 'preparado', 'preparado']);
  await usar(page, 'semente');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).map((q) => q.planta?.cultura)).toEqual(['alface', 'alface', 'alface']);
  await usar(page, 'regador');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).every((q) => q.planta!.regadaEm !== null)).toBe(true);
  // A alface leva 18 s: adianta o relógio do aparelho.
  await page.evaluate(() => {
    const deVerdade = Date.now;
    Date.now = () => deVerdade() + 60_000;
  });
  await usar(page, 'cesto');
  await gesto(page, hasTouch, caminho);
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.cesto)).toEqual({ alface: 3 });
});

test('com ferramenta, dois dedos movem o mapa e não trabalham', async ({ page, viewport, hasTouch }) => {
  test.skip(!hasTouch, 'só existe no toque');
  await abrir(page);
  await usar(page, 'pano');
  const cdp = await page.context().newCDPSession(page);
  const meio = { x: viewport!.width / 2, y: viewport!.height / 2 };
  const antes = await ondeEsta(page, 3, 3);
  // Os dois chegam juntos. Um depois do outro depende do relógio, e está em `mundo-mao.test.ts`.
  const dedos = (d: number) => [{ x: meio.x + d, y: meio.y + d }, { x: meio.x + 80 + d, y: meio.y + d }];
  await tocar(cdp, 'touchStart', dedos(0));
  for (const d of [10, 20, 30]) await tocar(cdp, 'touchMove', dedos(d));
  await tocar(cdp, 'touchMove', dedos(30));
  await tocar(cdp, 'touchEnd', []);
  await page.waitForTimeout(200);
  expect(await limpos(page)).toBe(0);
  const depois = await ondeEsta(page, 3, 3);
  expect(depois.x - antes.x).toBeCloseTo(30, 0);
  expect(depois.y - antes.y).toBeCloseTo(30, 0);
});

test('a um milhão de lotes, o toque acerta o quadrado que está debaixo do dedo', async ({ page, hasTouch }) => {
  await abrir(page, 'teste&lote=1000000,-1000000');
  await page.evaluate(() => {
    window.herdeiros.mundo.aoTocar((toque) => Object.assign(window, { toque }));
  });
  const { x, y } = await ondeEsta(page, 12_000_006, -11_999_994);
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const toque = await page.evaluate(() => (window as unknown as { toque: unknown }).toque);
  expect(toque).toMatchObject({ quadrado: { x: 12_000_006, y: -11_999_994 }, lote: { x: 1_000_000, y: -1_000_000 } });
});

test('25 lotes comprados e plantados: poucos desenhos por quadro', async ({ page, viewport }, info) => {
  await abrir(page, 'teste&fps');
  await montarFazenda(page, 5, 'milho');
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 2, y: 2 }));
  await page.mouse.move(viewport!.width / 2, viewport!.height / 2);
  for (let i = 0; i < 2; i++) await page.mouse.wheel(0, 1000);
  await expect.poll(async () => (await camera(page)).zoom).toBe(0.175);
  await page.locator('#medidor').click();
  await usar(page, 'cesto');
  // São sempre os mesmos lotes: poucos quadros já dão a conta, e a placa simulada demora em cada um.
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, i % 2 ? 40 : -40);
    await doisQuadros(page);
  }
  await page.waitForTimeout(600);
  const texto = (await page.locator('#medidor').textContent())!;
  const desenhos = Number(/desenhos\/quadro (\d+)/.exec(texto)![1]);
  console.log(`${info.project.name}: ${texto.replaceAll('\n', ' | ')}`);
  await info.attach('25 lotes', { body: await page.screenshot(), contentType: 'image/png' });
  expect(await page.evaluate(() => window.herdeiros.mundo.lotesDesenhados)).toBeGreaterThan(5);
  expect(desenhos).toBeGreaterThan(0);
  expect(desenhos).toBeLessThanOrEqual(100);
});

test('parado e longe de casa, a tela não é redesenhada', async ({ page }) => {
  await page.addInitScript(() => {
    const conta = { desenhos: 0 };
    Object.assign(window, { conta });
    const { drawElements } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      conta.desenhos++;
      return drawElements.apply(this, args);
    };
  });
  const desenhos = () => page.evaluate(() => (window as unknown as { conta: { desenhos: number } }).conta.desenhos);
  await abrir(page, 'teste&lote=500,500');
  await page.waitForTimeout(300);
  const antes = await desenhos();
  expect(antes).toBeGreaterThan(0);
  await page.waitForTimeout(700);
  expect(await desenhos()).toBe(antes);
});

test('comprar um lote tira a placa e a cerca, e abre os vizinhos', async ({ page }, info) => {
  await abrir(page);
  await montarFazenda(page, 1, null);
  const desenhadosAntes = await page.evaluate(() => window.herdeiros.mundo.lotesDesenhados);
  const eventos = await page.evaluate(() =>
    window.herdeiros.jogo.executar({ tipo: 'comprarLote', em: Date.now(), lote: { x: 0, y: 1 } }),
  );
  expect(eventos.map((e) => e.tipo)).toEqual(['comprouLote']);
  await doisQuadros(page);
  expect(await page.evaluate(() => window.herdeiros.mundo.lotesDesenhados)).toBe(desenhadosAntes);
  await info.attach('lote comprado', { body: await page.screenshot(), contentType: 'image/png' });
});

test('com menos movimento pedido, trabalha igual e nada se mexe sozinho', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await usar(page, 'pano');
  await gesto(page, hasTouch, [await ondeEsta(page, 4, 4), await ondeEsta(page, 7, 4)]);
  expect(await limpos(page)).toBe(4);
  await page.addStyleTag({ content: '#tela { display: none !important }' }); // o recado some sozinho
  await page.waitForTimeout(500);
  const uma = await page.screenshot();
  await page.waitForTimeout(500);
  expect((await page.screenshot()).equals(uma)).toBe(true);
});

test.describe('sem as folhas de figuras', () => {
  test.use({ reclamacaoEsperada: /Failed to load resource|figuras/ });
  for (const [qual, arquivo] of [['uma folha', '**/folha-2.webp*'], ['nada', '**/figuras/**']] as const) {
    test(`baixando ${qual === 'nada' ? 'nada' : 'só parte'}, o jogo abre em formas lisas, avisa e funciona`, async ({ page, hasTouch }, info) => {
      await page.route(arquivo, (rota) => rota.abort());
      await abrir(page);
      await expect(page.locator('#recado')).toContainText('Os desenhos não baixaram');
      await usar(page, 'pano');
      await gesto(page, hasTouch, [await ondeEsta(page, 4, 4), await ondeEsta(page, 6, 4)]);
      expect(await limpos(page)).toBe(3);
      await info.attach('formas lisas', { body: await page.screenshot(), contentType: 'image/png' });
    });
  }
});
