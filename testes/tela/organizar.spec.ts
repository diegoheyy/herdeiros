import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Estado } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, doisQuadros, expect, ondeEsta, test } from './apoio';

// Organizar com o tempo parado, na fazenda de verdade: áreas, estrada, quintal e a lição que ensina.
const BRUTO = JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')) as { salvoEm: number };
const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const estado = (page: Page): Promise<Estado> => page.evaluate(() => window.herdeiros.jogo.estado);

async function fazendaDele(page: Page): Promise<void> {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm + 2000);
  await abrir(page);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), await paraCodigo(BRUTO as never));
  await abrir(page);
}

test('em pausa: as áreas ganham cor só com a lista aberta, e o toque na terra abre a área', async ({ page }) => {
  await fazendaDele(page);
  await page.locator('#pausar').click();
  await expect(page.locator('#organizar')).toBeVisible();
  await expect(page.locator('#ferramentas')).toBeHidden();
  await foto(page, 'o1-pausa');
  await page.locator('#organizar-areas').click();
  await expect(page.locator('#painel')).toContainText('Nova área');
  await foto(page, 'o2-areas');
  await page.locator('#painel [data-campo^="setor-"]').first().click();
  // Trocar a cultura vale com o tempo parado.
  const antes = await estado(page);
  await page.locator('#painel [data-campo="cultura-milho"], #painel [data-campo="cultura-alface"]').first().click();
  expect((await estado(page)).relogio).toEqual(antes.relogio);
  await page.locator('#painel .fechar').click();
  await page.locator('#continuar').click();
  await expect(page.locator('#ferramentas')).toBeVisible();
});

test('o quintal cresce, o paiol muda para ele, e desenhar para o tempo só enquanto se desenha', async ({ page }) => {
  await fazendaDele(page);
  await page.locator('#melhorar').click();
  await page.locator('[role="tab"][data-aba="casa"]').click();
  await page.locator('[data-campo="quintal"]').click();
  await expect.poll(async () => (await estado(page)).relogio.pausadoEm).toBeDefined();
  await doisQuadros(page);
  await foto(page, 'o3-quintal');
  // O pedaço de baixo da casa que ainda é horta, à vista em qualquer tela.
  const [quarto, x, y] = ['0,0:1', 8, 2] as const;
  let p = await ondeEsta(page, x, y);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#ganho')).toContainText('1 pedaço');
  await page.locator('#pronto-desenho').click();
  await expect.poll(async () => (await estado(page)).sede?.quintal).toEqual([quarto]);
  await expect.poll(async () => (await estado(page)).relogio.pausadoEm).toBeUndefined();

  await page.locator('#melhorar').click();
  await page.locator('[data-campo="mudar-paiol"]').click();
  await doisQuadros(page);
  p = await ondeEsta(page, x, y);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#colocando')).toContainText('Aqui serve');
  await page.locator('#por-aqui').click();
  await expect.poll(async () => (await estado(page)).sede?.predios.paiol).toEqual({ x: x - 1, y: y - 1 });
  await doisQuadros(page);
  await foto(page, 'o4-paiol');
  // Tocar nele no lugar novo abre o paiol.
  await page.waitForTimeout(300);
  p = await page.evaluate(() => window.herdeiros.mundo.sedeNaTela('paiol'));
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#painel')).toContainText('No paiol:');
});

test.describe('lições', () => {
  test.use({ comNovidades: true });

  test('a da pausa é oferecida, anda com o que ele faz, e a da estrada se abre pelo menu', async ({ page }) => {
    await fazendaDele(page);
    // Adiantada num aparelho novo: o convite espera a novidade de um toque só, se houver.
    if (await page.locator('#entendi').isVisible()) await page.locator('#entendi').click();
    await expect(page.locator('#licao')).toContainText('Pausar e organizar');
    await foto(page, 'o5-convite');
    await page.locator('#licao-seguir').click();
    await expect(page.locator('#licao')).toContainText('Toque em Pausar');
    await page.locator('#pausar').click();
    await expect(page.locator('#licao')).toContainText('Tempo parado');
    await foto(page, 'o6-licao');
    await page.locator('#continuar').click();
    await expect(page.locator('#licao')).toContainText('É isso');
    await page.locator('#licao-seguir').click();
    await expect(page.locator('#licao')).toBeHidden();

    await page.locator('#abrir-menu').click();
    await page.locator('#licoes').click();
    await page.locator('#licao-estrada').click();
    await page.locator('#pausar').click();
    await page.locator('#organizar-estrada').click();
    await expect(page.locator('#licao')).toContainText('Arraste o dedo no chão');
    await foto(page, 'o7-estrada');
    // Largou no meio: a lição volta para o passo que abre de novo.
    await page.locator('#cancelar-desenho').click();
    await expect(page.locator('#licao')).toContainText('Toque em Estrada');
    await page.locator('#licao-depois').click();
    await expect(page.locator('#licao')).toBeHidden();
  });
});
