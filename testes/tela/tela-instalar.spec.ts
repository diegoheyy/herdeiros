import type { Page } from '@playwright/test';
import { abrir, expect, test } from './apoio';

const guardado = (page: Page) => page.evaluate(async () => void (await navigator.serviceWorker.ready));

// O som tem o seu teste. Aqui fica desligado: a máquina pode não ter placa de som.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('herdeiros.som', 'nao')));

test('manifesto completo e ícones do tamanho que dizem', async ({ page, request, baseURL }) => {
  await abrir(page, 'teste&tela');
  const manifesto = await (await request.get('./manifesto.webmanifest')).json();
  expect(manifesto).toMatchObject({ name: 'Herdeiros', display: 'standalone', start_url: './', scope: './' });
  expect(manifesto.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
  const links = await page.locator('link[rel=icon], link[rel=apple-touch-icon]').evaluateAll((l) => l.map((x) => (x as HTMLLinkElement).href));
  const icones = [...manifesto.icons.map((i: { src: string; sizes: string }) => [new URL(i.src, baseURL).href, i.sizes]), ...links.map((l) => [l, null])];
  expect(icones).toHaveLength(5);
  for (const [endereco, tamanho] of icones) {
    const medida = await page.evaluate(async (e) => {
      const imagem = await createImageBitmap(await (await fetch(e)).blob());
      return `${imagem.width}x${imagem.height}`;
    }, endereco);
    if (tamanho) expect(medida, endereco).toBe(tamanho);
  }
});

test('depois de aberto uma vez, abre sem internet com a fazenda como estava', async ({ page, context }) => {
  await abrir(page, 'teste&tela');
  await guardado(page);
  await page.evaluate(async () => {
    window.herdeiros.jogo.executar({ tipo: 'limpar', em: Date.now(), alvos: [{ x: 0, y: 0 }] });
    await window.herdeiros.salvamento.salvarAgora();
  });
  await context.setOffline(true);
  await abrir(page, 'teste&tela');
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados[0]!.chao)).toBe('limpo');
  await expect(page.locator('#ferramentas')).toBeVisible();
});

test('versão nova avisa, não interrompe, e só troca quando o jogador quer', async ({ page }) => {
  await abrir(page, 'teste&tela');
  await guardado(page);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(page.locator('#versao-nova')).toBeHidden(); // a primeira visita não é novidade

  let carregou = 0;
  page.on('load', () => carregou++);
  // Outro endereço para o mesmo arquivo: o navegador trata como versão nova, com a antiga ainda no comando.
  await page.evaluate(async () => {
    await caches.open('herdeiros-antiga');
    await caches.open('outro-jogo');
    await navigator.serviceWorker.register('./sem-internet.js?nova');
  });
  await expect(page.locator('#versao-nova')).toBeVisible({ timeout: 15_000 });
  expect(carregou).toBe(0);

  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'limpar', em: Date.now(), alvos: [{ x: 1, y: 0 }] }));
  await Promise.all([page.waitForEvent('load'), page.locator('#versao-nova .forte').click()]);
  await page.waitForFunction(() => window.herdeiros?.mundo.lotesDesenhados > 0);
  const armarios = await page.evaluate(() => caches.keys());
  expect(armarios).not.toContain('herdeiros-antiga');
  expect(armarios).toContain('outro-jogo'); // não é nosso: não se mexe
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados[1]!.chao)).toBe('limpo');
});
