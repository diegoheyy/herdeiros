import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, doisQuadros, expect, naFazenda, ondeEsta, test } from './apoio';

// A fazenda grande vista de longe, os totais e o tutorial que leva até o galinheiro.
const BRUTO = JSON.parse(readFileSync('testes/progressos/v10-exemplo.json', 'utf8')) as { salvoEm: number };
const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};

async function fazendaDele(page: Page, depois = 2000): Promise<void> {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm + depois);
  await abrir(page);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), await paraCodigo(BRUTO as never));
  await abrir(page);
}
const zoom = (page: Page) => page.evaluate(() => window.herdeiros.mundo.camera.zoom);

test('a fazenda inteira cabe na tela, o toque de longe abre a área, e dá para afastar muito mais', async ({ page, viewport }) => {
  await fazendaDele(page);
  await page.evaluate(() => window.herdeiros.mundo.verDeLonge());
  await doisQuadros(page);
  await foto(page, 'l1-inteira');
  const [largura, altura] = [viewport!.width, viewport!.height];
  for (const [x, y] of [[-36, -24], [35, -24], [-36, 35], [35, 35]] as const) {
    const p = await ondeEsta(page, x, y);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(largura);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeLessThanOrEqual(altura);
  }
  // O meio de uma área que não esteja debaixo de um botão.
  const livre = await page.evaluate(() => {
    const { jogo, mundo } = window.herdeiros;
    for (const s of jogo.estado.campo!.setores) {
      for (const quarto of s.quartos) {
        const [lote, q] = quarto.split(':') as [string, string];
        const [lx, ly] = lote.split(',').map(Number) as [number, number];
        const p = mundo.pontoNaTela({ x: lx * 12 + (Number(q) % 2) * 6 + 3, y: ly * 12 + Math.floor(Number(q) / 2) * 6 + 3 });
        if (document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS') return { id: s.id, p };
      }
    }
    return null;
  });
  await page.mouse.click(livre!.p.x, livre!.p.y);
  await expect(page.locator('#painel h2')).toHaveText(new RegExp(` ${livre!.id}$`));
  await page.locator('#painel .fechar').click();

  const inteira = await zoom(page);
  await page.mouse.move(largura / 2, altura / 3);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 1000);
  await expect.poll(() => zoom(page), { timeout: 20_000 }).toBeLessThan(inteira / 3.9);
  await doisQuadros(page);
  await foto(page, 'l2-bem-longe');
  // Perto de novo, os lotes voltam a ser os de verdade.
  await page.evaluate(() => window.herdeiros.mundo.irAteQuadrado({ x: 14, y: -5 }));
  await doisQuadros(page);
  await foto(page, 'l3-patio');
});

test('os totais somam o que se produziu e vendeu', async ({ page }) => {
  await fazendaDele(page, 3_600_000);
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'passarTempo', em: Date.now() as never }));
  if (await page.locator('#resumo button').first().isVisible()) await page.locator('#resumo button').first().click();
  await naFazenda(page, 'totais');
  await expect(page.locator('#painel')).toContainText('Contando desde');
  const { totais } = await page.evaluate(() => window.herdeiros.jogo.estado);
  const soma = Object.values(totais!.produzido).reduce((s, n) => s + n, 0);
  expect(soma).toBeGreaterThan(100);
  await expect(page.locator('#total-produzido')).toHaveText(soma.toLocaleString('pt-BR'));
  await expect(page.locator('#painel [data-total]')).toHaveCount(Object.keys({ ...totais!.produzido, ...totais!.vendido }).length);
  // As cinco abas cabem lado a lado, sem cortar o nome.
  const cortadas = await page.locator('#painel .aba').evaluateAll((abas) => abas.filter((a) => a.scrollWidth > a.clientWidth + 1).map((a) => a.textContent));
  expect(cortadas).toEqual([]);
  expect(await page.locator('#painel').evaluate((p) => p.scrollWidth - p.clientWidth)).toBeLessThanOrEqual(0);
  const [abas, painel] = [(await page.locator('#painel .abas').boundingBox())!, (await page.locator('#painel').boundingBox())!];
  expect(abas.x + abas.width).toBeLessThanOrEqual(painel.x + painel.width);
  await foto(page, 'l4-totais');
});

test.describe('tutorial', () => {
  test.use({ comTutorial: true });

  test('com o galinheiro fora da tela, "Ir até lá" leva até ele', async ({ page }) => {
    test.setTimeout(150_000);
    await page.addInitScript(() => localStorage.setItem('herdeiros.tutorial', '6'));
    await abrir(page);
    await expect(page.locator('#tutorial')).toContainText('galinheiro');
    await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 0 }));
    await page.evaluate(() => window.herdeiros.mundo.irAteQuadrado({ x: -8, y: 12 }));
    const ir = page.locator('#ir-ate-la');
    await expect(ir).toBeVisible();
    await foto(page, 'l5-tutorial');
    await ir.click();
    await expect(ir).toBeHidden();
    await foto(page, 'l6-tutorial');
    const p = await page.evaluate(() => window.herdeiros.mundo.sedeNaTela('galinheiro'));
    await page.mouse.click(p.x, p.y);
    await expect(page.locator('#arrumar-galinheiro')).toBeVisible();
  });
});
