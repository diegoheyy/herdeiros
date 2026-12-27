import type { Page } from '@playwright/test';
import { abrir, comProgresso, expect, test } from './apoio';

const comprar = (page: Page, acao: object) =>
  page.evaluate((a) => {
    window.herdeiros.jogo.comecarGesto();
    return window.herdeiros.jogo.executar({ em: Date.now(), ...a } as never).map((e) => e.tipo);
  }, acao);
// As obras são só desenho: aqui se confere que cada compra passa por elas sem reclamar, inclusive desfeita no meio.
test('cada compra faz a sua obra, e desfazer no meio deixa tudo no lugar', async ({ page }) => {
  test.slow(); // em tela grande, a placa simulada leva segundos por quadro de obra
  await abrir(page);
  await comProgresso(page, { moedas: 100_000 });
  expect(await comprar(page, { tipo: 'comprarQuarto', quarto: 1 })).toContain('comprouQuarto');
  await page.waitForTimeout(600); // a obra anda
  for (const quarto of [2, 3]) expect(await comprar(page, { tipo: 'comprarQuarto', quarto })).toContain('comprouQuarto');
  expect(await comprar(page, { tipo: 'arrumarGalinheiro' })).toContain('arrumouGalinheiro');
  await page.waitForTimeout(500); // a obra anda
  expect(await comprar(page, { tipo: 'melhorarCasa' })).toContain('melhorouCasa');
  await page.waitForTimeout(500); // a obra anda
  expect(await comprar(page, { tipo: 'comprarGalinha' })).toContain('comprouGalinha');
  await page.evaluate(() => window.herdeiros.jogo.desfazer(Date.now()));
  expect(await comprar(page, { tipo: 'comprarMelhoria', melhoria: 'cesto' })).toContain('comprouMelhoria');
  await page.waitForTimeout(500); // a obra anda
  expect(await comprar(page, { tipo: 'comprarLote', lote: { x: 1, y: 0 } })).toContain('comprouLote');
  await page.waitForTimeout(200);
  await page.evaluate(() => window.herdeiros.jogo.desfazer(Date.now()));
  await page.waitForTimeout(2500); // a obra anda
});
