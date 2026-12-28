import type { Page } from '@playwright/test';
import { LOTE_DA_SEDE } from '../../src/contratos';
import { abrir, comProgresso, doisQuadros, expect, test } from './apoio';

// A casa que cresce: passos curtos, nos quatro tamanhos, com o relógio do jogo parado.
const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(1500); // a folha da sede grande baixa quando a fazenda usa
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const casa = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.casa);

async function naSede(page: Page): Promise<void> {
  await page.evaluate((lote) => window.herdeiros.mundo.irPara(lote), LOTE_DA_SEDE);
  await doisQuadros(page);
}

test('do sobrado em diante o painel diz o que vem, e a obra acontece', async ({ page }) => {
  await abrir(page);
  await comProgresso(page, { casa: 3, moedas: 200_000, quartos: [true, true, true, true] });
  await page.clock.setFixedTime(Date.now());
  await naSede(page);

  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Casa/ }).click();
  const painel = page.locator('#painel');
  await expect(painel).toContainText('4º pedido');
  await foto(page, 'painel-sobrado');
  await painel.getByRole('button', { name: /Aumentar a casa/ }).click();
  await expect.poll(() => casa(page)).toBe(4);
  await expect(painel).toBeHidden(); // fecha para a obra aparecer
  await foto(page, 'obra-sobrado');
  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Casa/ }).click();
  await expect(painel).toContainText('caminhão');
});

test('a fazenda com a casa bem grande abre, com os ajudantes parados descansando', async ({ page }) => {
  await abrir(page);
  const antes = Date.now() - 3_600_000;
  const ajudante = { funcao: 'colher', cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: antes, cursor: 0, feito: 0, contratadoEm: antes };
  // Aqui o relógio corre: parado, a foto sai antes de a folha do descanso ser desenhada.
  await page.emulateMedia({ reducedMotion: 'reduce' }); // ninguém anda: quem está à toa já aparece no canto
  await comProgresso(page, { casa: 8, moedas: 5000, quartos: [true, true, true, true], gente: { ajudantes: Array(8).fill(ajudante), alojamento: 2 } });
  await naSede(page);
  expect(await casa(page)).toBe(8);
  await page.waitForTimeout(5000);
  await foto(page, 'casa-8-descanso');
});

test('no painel do ajudante os nomes das funções cabem no botão', async ({ page }) => {
  await abrir(page);
  const antes = Date.now() - 3_600_000;
  const ajudante = { funcao: null, cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: antes, cursor: 0, feito: 0, contratadoEm: antes };
  await comProgresso(page, { casa: 3, moedas: 5000, quartos: [true, true, true, true], gente: { ajudantes: [ajudante], alojamento: 0 } });
  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Gente/ }).click();
  await page.locator('#painel').getByRole('button', { name: 'Ver', exact: true }).first().click();
  await expect(page.locator('[data-escolha="galinhas"]')).toBeVisible();
  const sobra = await page.locator('[data-escolha]').evaluateAll((botoes) => botoes.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent));
  expect(sobra).toEqual([]);
});
