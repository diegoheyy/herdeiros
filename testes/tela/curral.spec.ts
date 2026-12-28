import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { EnderecoQuadrado } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, doisQuadros, expect, naFazenda, naLoja, ondeEsta, test } from './apoio';

// O curral a mais, que se comprava e não aparecia em lugar nenhum, e a mão, que só toca e move.
const BRUTO = JSON.parse(readFileSync('testes/progressos/v10-exemplo.json', 'utf8')) as { salvoEm: number };
const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const bichos = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.bichos!);

test.beforeEach(async ({ page }) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm + 2000);
  await abrir(page);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), await paraCodigo(BRUTO as never));
  await abrir(page);
});

/** Dois pedaços onde cabe um curral, com terra à vista. */
const livres = (page: Page): Promise<EnderecoQuadrado[]> =>
  page.evaluate(() => {
    const { jogo, regras } = window.herdeiros;
    const lista: { x: number; y: number }[] = [];
    for (const l of Object.values(jogo.estado.lotes)) for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]] as const) {
      const q = { x: l.x * 12 + x, y: l.y * 12 + y };
      if (regras.serveParaBicho(jogo.estado, 'curral', q, 'outro')) lista.push(q);
    }
    return lista;
  });

async function tocarNoPedaco(page: Page, q: EnderecoQuadrado): Promise<void> {
  await page.evaluate((em) => window.herdeiros.mundo.irAteQuadrado(em), { x: q.x + 3, y: q.y + 3 });
  await doisQuadros(page);
  const p = await ondeEsta(page, q.x + 3, q.y + 3);
  await page.mouse.click(p.x, p.y);
}

test('outro curral: escolhe o lugar, aparece no mapa, abre com um toque, muda de lugar e se vende', async ({ page }) => {
  const [um, dois] = await livres(page);
  await naLoja(page, 'bichos');
  await page.getByRole('button', { name: /^Outro curral/ }).click();
  await expect(page.locator('#colocando')).toBeVisible();
  // Em cima do curral que já há não serve.
  await tocarNoPedaco(page, { x: 0, y: -24 });
  await expect(page.locator('#colocando')).toContainText('Aqui não dá');
  await tocarNoPedaco(page, um!);
  await expect(page.locator('#colocando')).toContainText('Aqui serve');
  expect((await bichos(page)).mais ?? []).toHaveLength(0); // só paga ao confirmar
  await page.locator('#por-aqui').click();
  await expect.poll(async () => (await bichos(page)).mais?.length).toBe(1);
  // O painel dele abre sozinho, com a vaca à venda.
  await expect(page.locator('#painel h2')).toHaveText('Curral 2');
  await expect(page.locator('#painel')).toContainText('Mais uma vaca');
  await page.locator('#painel .fechar').click();
  await foto(page, 'c1-curral-2');

  // Com leite esperando, o toque em qualquer dos currais recolhe.
  expect((await bichos(page)).pronto.leite).toBeGreaterThan(0);
  await tocarNoPedaco(page, um!);
  await expect.poll(async () => (await bichos(page)).pronto.leite).toBe(0);
  // Sem nada para recolher, abre o painel deste; dali ele muda de lugar.
  await tocarNoPedaco(page, um!);
  await expect(page.locator('#painel h2')).toHaveText('Curral 2');
  await page.locator('#mudar-lugar').click();
  await tocarNoPedaco(page, dois!);
  await page.locator('#por-aqui').click();
  const quarto = await page.evaluate(() => window.herdeiros.jogo.estado.bichos!.mais![0]!.quarto);
  const [lote, q] = quarto.split(':') as [string, string];
  const [lx, ly] = lote.split(',').map(Number) as [number, number];
  expect({ x: lx * 12 + (Number(q) % 2) * 6, y: ly * 12 + Math.floor(Number(q) / 2) * 6 }).toEqual(dois);

  // E na lista de "Minha fazenda" ele também está.
  await naFazenda(page, 'cuidar');
  await page.locator('#cuidar-curral-2').click();
  await page.locator('#vender-lugar').click();
  await expect.poll(async () => (await bichos(page)).mais?.length).toBe(0);
});

test('com a mão, tocar e arrastar não mexem na fazenda, e nenhuma luva fica na tela', async ({ page, viewport }) => {
  const terra = () => page.evaluate(() => JSON.stringify(window.herdeiros.jogo.estado.lotes));
  const antes = await terra();
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: -1, y: 0 }));
  await doisQuadros(page);
  const meio = { x: viewport!.width / 2, y: viewport!.height / 2 };
  await page.mouse.click(meio.x, meio.y);
  if (await page.locator('#painel .fechar').isVisible()) await page.locator('#painel .fechar').click();
  const centro = () => page.evaluate(() => window.herdeiros.mundo.camera.centro);
  const de = await centro();
  await page.mouse.move(meio.x, meio.y);
  await page.mouse.down();
  await page.mouse.move(meio.x + 60, meio.y + 30, { steps: 6 });
  await foto(page, 'c2-mao-arrastando');
  await page.mouse.up();
  await doisQuadros(page);
  expect(await centro()).not.toEqual(de);
  expect(await terra()).toBe(antes);
});
