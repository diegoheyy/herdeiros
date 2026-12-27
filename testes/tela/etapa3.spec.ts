import type { Page } from '@playwright/test';
import { LOTE_DA_SEDE } from '../../src/contratos';
import { abrir, arrastar, comProgresso, doisQuadros, expect, test } from './apoio';

// Passos curtos, nos quatro tamanhos: nada aqui espera o tempo passar de verdade.
test.use({ comNovidades: true });

const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(400); // os painéis entram com uma animação
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const gente = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.gente);
const fazer = (page: Page, acao: object) =>
  page.evaluate((a) => {
    window.herdeiros.jogo.comecarGesto();
    window.herdeiros.jogo.executar({ em: Date.now(), ...a } as never);
  }, acao);

/** Casinha, moedas e o primeiro lote inteiro; a câmera na casa. */
async function comCasinha(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // o ajudante não anda: o teste fica curto
  await page.clock.install();
  await abrir(page);
  await comProgresso(page, { casa: 2, moedas: 1500, quartos: [true, true, true, true] });
  await naSede(page);
}

async function naSede(page: Page): Promise<void> {
  await page.evaluate((lote) => window.herdeiros.mundo.irPara(lote), LOTE_DA_SEDE);
  await doisQuadros(page);
}

/** Passa o bastante para quem vem pela estrada chegar. Com menos movimento, ele já aparece no lugar. */
async function chegar(page: Page): Promise<void> {
  await page.clock.fastForward(13_000);
  await fazer(page, { tipo: 'passarTempo' });
  await page.clock.runFor(200);
}

test('contratar, dar serviço e pintar a área, com a mãozinha a cada passo', async ({ page, hasTouch }) => {
  await comCasinha(page);
  await expect(page.locator('#novidade')).toContainText('contrate um ajudante');
  const casa = await page.evaluate(() => window.herdeiros.mundo.sedeNaTela('casa'));
  await page.mouse.click(casa.x, casa.y);
  await page.getByRole('button', { name: /^Contratar ajudante/ }).click();
  expect((await gente(page))?.ajudantes).toHaveLength(1);

  await chegar(page);
  await expect(page.locator('#novidade')).toContainText('escolha o serviço');
  await naSede(page);
  // O desenho dele entra um quadro depois do mapa: toca até pegar.
  await expect(async () => {
    await page.clock.runFor(300);
    const quem = await page.evaluate(() => window.herdeiros.mundo.ajudanteNaTela(0));
    await page.mouse.click(quem.x, quem.y);
    await expect(page.locator('#painel h2')).toHaveText('Zé', { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await page.locator('[data-escolha="limpar"]').click();
  await expect(page.locator('[data-escolha="limpar"]')).toHaveAttribute('aria-pressed', 'true');
  await foto(page, 'ajudante-painel');

  await page.locator('#pintar-area').click();
  await expect(page.locator('#pintura')).toBeVisible();
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 0 }));
  await doisQuadros(page);
  const meio = await page.evaluate(() => window.herdeiros.mundo.pontoNaTela({ x: 3, y: 3 }));
  await arrastar(page, hasTouch, meio, { x: meio.x + 12, y: meio.y + 4 }, 3);
  await expect.poll(async () => (await gente(page))!.ajudantes[0]!.area.length).toBeGreaterThan(0);
  await foto(page, 'area-pintada');

  // Pintar errado se desfaz.
  await page.locator('#desfazer').click();
  await expect.poll(async () => (await gente(page))!.ajudantes[0]!.area.length).toBe(0);
  await page.locator('#pintura-pronta').click();
  await expect(page.locator('#pintura')).toBeHidden();
});

test('o lote roda com o jogo fechado, e a volta tem resumo', async ({ page }) => {
  await comCasinha(page);
  await fazer(page, { tipo: 'contratar' });
  await fazer(page, { tipo: 'darFuncao', ajudante: 0, funcao: 'limpar' });
  await chegar(page);
  await page.evaluate(() => window.herdeiros.salvamento.salvarAgora());

  // Uma hora passa sem o jogo correr.
  await page.clock.setSystemTime((await page.evaluate(() => Date.now())) + 3_600_000);
  await abrir(page);
  await expect(page.locator('#resumo')).toContainText('Zé');
  const limpos = await page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados.filter((q) => q.chao === 'preparado').length);
  expect(limpos).toBeGreaterThan(100);
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 0 }));
  await doisQuadros(page);
  await foto(page, 'lote-sozinho');
  await page.locator('#resumo-ok').click();
  await expect(page.locator('#resumo')).toBeHidden();
});
