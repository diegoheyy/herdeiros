import { abrir, comProgresso, doisQuadros, expect, ondeEsta, test } from './apoio';

// A pausa, com o relógio do jogo fixado pelas regras: nada aqui espera o tempo passar de verdade.
const FOTOS = process.env['FOTOS'];

test('pausar para o relógio, continua depois de reabrir, e agir lembra da pausa', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await comProgresso(page, { moedas: 123_456 });
  await page.locator('#pausar').click();
  await expect(page.locator('#pausado')).toContainText('Pausado');
  const relogio = () => page.evaluate(() => window.herdeiros.jogo.estado.relogio);
  const parado = (await relogio()).pausadoEm;
  expect(parado).toBeDefined();
  // O botão cabe ao lado do menu, sem encostar no cesto.
  const [cesto, pausar, menu] = await Promise.all(['#cesto', '#pausar', '#abrir-menu'].map(async (id) => (await page.locator(id).boundingBox())!));
  expect(cesto!.x + cesto!.width).toBeLessThanOrEqual(pausar!.x);
  // Deitado, a pausa fica embaixo do menu; nas outras telas, ao lado.
  const deitado = test.info().project.name.includes('deitado');
  if (deitado) expect(pausar!.y).toBeGreaterThanOrEqual(menu!.y + menu!.height);
  else expect(pausar!.x + pausar!.width).toBeLessThanOrEqual(menu!.x);

  await page.evaluate(() => window.herdeiros.salvamento.salvarAgora());
  await abrir(page);
  await expect(page.locator('#pausado')).toBeVisible();
  expect((await relogio()).pausadoEm).toBe(parado);

  const moedas = await page.evaluate(() => window.herdeiros.jogo.estado.moedas);
  // As ferramentas dão lugar aos botões de organizar, e a horta não se mexe.
  await expect(page.locator('#ferramentas')).toBeHidden();
  const q = await ondeEsta(page, 5, 5);
  if (hasTouch) await page.touchscreen.tap(q.x, q.y);
  else await page.mouse.click(q.x, q.y);
  await doisQuadros(page);
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'limpar', em: Date.now() as never, alvos: [{ x: 5, y: 5 }] }));
  await expect(page.locator('#pausado')).toHaveClass(/chama/);
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.moedas)).toBe(moedas);
  // Painéis abrem e se leem em pausa.
  await page.locator('#melhorar').click();
  await expect(page.locator('#painel')).toBeVisible();
  await page.locator('#painel .fechar').click();
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/pausa-${test.info().project.name}.png` });

  await page.locator('#continuar').click();
  await expect(page.locator('#pausado')).toBeHidden();
  expect((await relogio()).pausadoEm).toBeUndefined();
  if (!hasTouch) {
    await page.keyboard.press('p');
    await expect(page.locator('#pausado')).toBeVisible();
  }
});
