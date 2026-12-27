import type { Page } from '@playwright/test';
import { abrir, arrastar, doisQuadros, expect, ondeEsta, test, tocar } from './apoio';

test('abre, ocupa a tela toda e nada sai da borda', async ({ page, viewport }, info) => {
  await abrir(page);
  const { width, height } = viewport!;
  await expect(page).toHaveTitle('Herdeiros');
  expect(await page.locator('#jogo canvas').boundingBox()).toEqual({ x: 0, y: 0, width, height });
  await expect(page.locator('#recado')).toBeVisible();
  for (const item of ['#barra', '#recado', '#barra button', '#ferramentas', '#melhorar']) {
    const caixa = (await page.locator(item).boundingBox())!;
    expect(caixa.x, item).toBeGreaterThanOrEqual(0);
    expect(caixa.y, item).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width, item).toBeLessThanOrEqual(width);
    expect(caixa.y + caixa.height, item).toBeLessThanOrEqual(height);
  }
  expect((await page.locator('#barra button').boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  await info.attach('tela', { body: await page.screenshot(), contentType: 'image/png' });
});

test('o chão acompanha o dedo, e fica onde foi solto', async ({ page, viewport, hasTouch }) => {
  await abrir(page);
  const meio = { x: viewport!.width / 2, y: viewport!.height / 2 };
  const antes = await ondeEsta(page, 3, 4);
  await arrastar(page, hasTouch, meio, { x: meio.x + 70, y: meio.y - 40 });
  const depois = await ondeEsta(page, 3, 4);
  expect(depois.x - antes.x).toBeCloseTo(70, 4);
  expect(depois.y - antes.y).toBeCloseTo(-40, 4);
  await page.waitForTimeout(300);
  expect(await ondeEsta(page, 3, 4)).toEqual(depois);
  // Arrastar não pode ter limpado nada.
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados.every((q) => q.chao === 'mato'))).toBe(true);
});

test('zoom com dois dedos ou roda do mouse, preso no ponto tocado', async ({ page, viewport, hasTouch }) => {
  await abrir(page);
  const zoom = () => page.evaluate(() => window.herdeiros.mundo.camera.zoom);
  const alvo = await ondeEsta(page, 5, 5);
  const antes = await zoom();
  if (hasTouch) {
    const cdp = await page.context().newCDPSession(page);
    const dedos = (abertura: number) => [
      { x: alvo.x - abertura, y: alvo.y },
      { x: alvo.x + abertura, y: alvo.y },
    ];
    await tocar(cdp, 'touchStart', dedos(30));
    for (const abertura of [36, 42, 48, 54, 60]) await tocar(cdp, 'touchMove', dedos(abertura));
    await tocar(cdp, 'touchEnd', []);
    expect((await zoom()) / antes).toBeCloseTo(2, 3);
  } else {
    await page.mouse.move(alvo.x, alvo.y);
    await page.mouse.wheel(0, -300);
    await expect.poll(zoom).toBeGreaterThan(antes * 1.3);
  }
  const depois = await ondeEsta(page, 5, 5);
  expect(Math.hypot(depois.x - alvo.x, depois.y - alvo.y)).toBeLessThan(0.5);

  await page.mouse.move(viewport!.width / 2, viewport!.height / 2);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 1000);
  await expect.poll(zoom).toBe(0.175);
});

test('toque muda a fazenda, e ela continua lá depois de recarregar', async ({ page, hasTouch }) => {
  await abrir(page);
  const { x, y } = await ondeEsta(page, 5, 5);
  const tocarNoQuadrado = () => (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const quadrado = () => page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados[5 * 12 + 5]!);

  await tocarNoQuadrado();
  await expect.poll(async () => (await quadrado()).chao).toBe('limpo');
  await tocarNoQuadrado();
  await expect.poll(async () => (await quadrado()).chao).toBe('preparado');
  await tocarNoQuadrado();
  await expect.poll(async () => (await quadrado()).planta?.cultura).toBe('alface');
  await expect(page.locator('#numeros')).toContainText('16 moedas');

  // Leva 1 s; na placa simulada do GitHub, em tela grande, os quadros atrasam tudo.
  await expect.poll(() => page.evaluate(() => window.herdeiros.salvamento.situacao), { timeout: 20_000 }).toBe('emDia');
  const antes = await page.evaluate(() => window.herdeiros.jogo.estado.lotes);
  await abrir(page);
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.lotes)).toEqual(antes);
});

test('exporta, estraga, importa e volta como estava', async ({ page }) => {
  await abrir(page);
  const limpar = (x: number) =>
    page.evaluate((x) => window.herdeiros.jogo.executar({ tipo: 'limpar', em: Date.now(), alvos: [{ x, y: 0 }] }), x);
  const lotes = () => page.evaluate(() => window.herdeiros.jogo.estado.lotes);
  await limpar(0);
  const antes = await lotes();
  const codigo = await page.evaluate(() => window.herdeiros.salvamento.exportar());
  await limpar(1);
  await page.evaluate((codigo) => window.herdeiros.salvamento.importar(codigo), codigo);
  await abrir(page);
  expect(await lotes()).toEqual(antes);
});

test('lote de endereço um milhão não treme', async ({ page, viewport, hasTouch }) => {
  await abrir(page, 'teste&lote=1000000,-1000000');
  await page.addStyleTag({ content: '#tela { display: none !important }' });
  const lote = await page.evaluate(() => window.herdeiros.mundo.camera.centro);
  expect(lote).toEqual({ x: 12_000_006, y: -11_999_994 });

  // Anda de 1 em 1 px: a cada passo o quadrado tem de andar 1 px, nem mais nem menos.
  const meio = { x: Math.round(viewport!.width / 2), y: Math.round(viewport!.height / 2) };
  await page.evaluate(() => {
    const lugares: number[] = [];
    Object.assign(window, { lugares });
    document.querySelector('canvas')!.addEventListener('pointermove', () => {
      lugares.push(window.herdeiros.mundo.pontoNaTela({ x: 12_000_006, y: -11_999_994 }).x);
    });
  });
  await doisQuadros(page);
  const antes = await page.screenshot();
  await arrastar(page, hasTouch, meio, { x: meio.x + 40, y: meio.y }, 40);
  await doisQuadros(page);
  const depois = await page.screenshot();

  const lugares = await page.evaluate(() => (window as unknown as { lugares: number[] }).lugares);
  // Desde o primeiro ponto do arrasto, um passo por vez: o mapa não espera o dedo se afastar.
  const andando = lugares.filter((x, i) => i === 0 || x !== lugares[i - 1]);
  expect(andando[1]! - andando[0]!).toBeLessThan(8);
  expect(andando.length).toBeGreaterThan(20);
  for (let i = 1; i < andando.length; i++) expect(andando[i]! - andando[i - 1]!).toBeCloseTo(Math.round(andando[i]! - andando[i - 1]!), 4);

  // E na imagem: a segunda é a primeira 40 px para o lado, e não uma parecida.
  const noLugar = await diferenca(page, antes, depois, 40);
  const umPixelFora = await diferenca(page, antes, depois, 39);
  console.log(`diferença no lugar certo ${noLugar.toFixed(5)}, um pixel fora ${umPixelFora.toFixed(5)}`);
  expect(noLugar).toBeLessThan(0.0005);
  // Prova que a comparação enxerga 1 px. O tamanho da diferença depende de quanto desenho há na tela.
  expect(umPixelFora).toBeGreaterThan(0.002);
});

test('longe da tela, o lote sai da memória', async ({ page }) => {
  await abrir(page);
  const desenhados = () => page.evaluate(() => window.herdeiros.mundo.lotesDesenhados);
  const noComeco = await desenhados();
  for (let i = 1; i <= 10; i++) {
    await page.evaluate((i) => window.herdeiros.mundo.irPara({ x: i * 1000, y: 0 }), i);
    await doisQuadros(page);
  }
  expect(await desenhados()).toBeLessThanOrEqual(noComeco + 2);
  expect(await page.evaluate(() => Object.keys(window.herdeiros.jogo.estado.lotes))).toEqual(['0,0']);
});

test('?fps mostra média, pior momento e desenhos por quadro', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#medidor')).toHaveCount(0);
  await abrir(page, 'teste&fps');
  const medidor = page.locator('#medidor');
  await expect(medidor).toHaveText(/média [1-9]\d* fps\s+pior\s+\d+ fps \(\d+ ms\)\s+desenhos\/quadro [1-9]\d*\s+lotes [1-9]\d* · versão \w+/);
  expect((await medidor.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

/** Parte dos pontos que mudou, comparando a imagem com ela mesma deslocada para a direita. */
function diferenca(page: Page, a: Buffer, b: Buffer, pxDeTela: number): Promise<number> {
  return page.evaluate(
    async ([a, b, pxDeTela]) => {
      const abrirImagem = async (base64: string) => {
        const imagem = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
        const tela = new OffscreenCanvas(imagem.width, imagem.height).getContext('2d')!;
        tela.drawImage(imagem, 0, 0);
        return tela.getImageData(0, 0, imagem.width, imagem.height);
      };
      const [antes, depois] = [await abrirImagem(a), await abrirImagem(b)];
      const desloca = pxDeTela * window.devicePixelRatio;
      let mudou = 0;
      let total = 0;
      for (let y = 0; y < antes.height; y++) {
        for (let x = 0; x + desloca < antes.width; x++) {
          const i = (y * antes.width + x) * 4;
          const j = i + desloca * 4;
          total++;
          if ([0, 1, 2].some((c) => Math.abs(antes.data[i + c]! - depois.data[j + c]!) > 24)) mudou++;
        }
      }
      return mudou / total;
    },
    [a.toString('base64'), b.toString('base64'), pxDeTela] as const,
  );
}
