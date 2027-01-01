import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { paraCodigo } from '../../src/salvar/codigo';
import { vagaDoTrator } from '../../src/mundo/tratores';
import { abrir, doisQuadros, expect, naFazenda, ondeEsta, test } from './apoio';

/** A fazenda grande do Diego (versão 11): 35 ajudantes, 12 áreas e 5 tratores parados. */
const BRUTO = JSON.parse(readFileSync('testes/progressos/v11-exemplo.json', 'utf8')) as { salvoEm: number };

async function fazendaDele(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm);
  await abrir(page);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), await paraCodigo(BRUTO as never));
  await abrir(page);
  const resumo = page.getByRole('button', { name: 'Que bom' });
  if (await resumo.isVisible()) await resumo.click();
}
const foto = async (page: Page, nome: string) => {
  await doisQuadros(page);
  await page.screenshot({ path: `test-results/equipe-${test.info().project.name}-${nome}.png` });
};
const motoristas = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.gente!.ajudantes.filter((a) => a.funcao === 'trator').length);
/** Nada passa da largura do painel, e todo botão tem tamanho de dedo. */
async function cabeNaTela(page: Page): Promise<void> {
  const ruins = await page.evaluate(() => {
    const painel = document.querySelector('#painel')!.getBoundingClientRect();
    return [...document.querySelectorAll('#painel .rolagem *')].flatMap((e) => {
      const r = e.getBoundingClientRect();
      if (!r.width || e.closest('svg')) return [];
      if (r.right > painel.right + 1 || r.left < painel.left - 1) return [`fora: ${e.className} ${e.textContent?.slice(0, 30)}`];
      return e.tagName === 'BUTTON' && r.height < 43.5 ? [`baixo: ${e.textContent?.slice(0, 30)} ${r.height}`] : [];
    });
  });
  expect(ruins).toEqual([]);
}

test('as áreas dizem quantas pessoas pedem, e Repartir arruma tudo de uma vez', async ({ page }) => {
  await fazendaDele(page);
  await naFazenda(page, 'areas');
  await expect(page.locator('#quantas-pessoas')).toContainText('As áreas pedem');
  await expect(page.locator('#quantas-pessoas')).toContainText('5 tratores parados');
  await expect(page.locator('[data-campo="setor-10"]')).toContainText('Sobram 2');
  await expect(page.locator('[data-campo="setor-4"]')).toContainText('Falta');
  await expect(page.locator('[data-campo="setor-8"]')).toContainText('o trator dá conta');
  await cabeNaTela(page);
  await foto(page, '1-areas');
  await page.locator('[data-campo="repartir"]').click();
  await expect(page.locator('body')).toContainText('mudaram de lugar');
  expect(await motoristas(page)).toBeGreaterThan(3);
  await foto(page, '2-repartida');
  await page.locator('#desfazer').click();
  expect(await motoristas(page)).toBe(3);
});

test('na área: Pôr trator com todos ocupados, dizendo quem foi; e tirar devolve para a equipe', async ({ page }) => {
  await fazendaDele(page);
  await naFazenda(page, 'areas');
  await page.locator('[data-campo="setor-4"]').click();
  await expect(page.locator('#painel')).toContainText('Colhe, prepara e planta sozinho');
  await cabeNaTela(page);
  await foto(page, '3-area');
  await page.locator('[data-campo="mais-trator"]').click();
  expect(await motoristas(page)).toBe(4);
  await expect(page.locator('body')).toContainText('vai dirigir o trator na Horta 4');
  await expect(page.locator('#painel')).toContainText(/dirige\. Faz o serviço de \d+/);
  await cabeNaTela(page);
  await foto(page, '4-com-trator');
  await page.locator('[data-campo="menos-trator"]').click();
  await expect(page.locator('body')).toContainText('desceu do trator e ficou na equipe da Horta 4');
  expect(await motoristas(page)).toBe(3);
});

test('tocar num trator parado pergunta para qual área ele vai', async ({ page }) => {
  await fazendaDele(page);
  // O quarto trator é o primeiro sem motorista, e tem sempre a mesma vaga.
  const vaga = vagaDoTrator(3);
  await page.evaluate((v) => window.herdeiros.mundo.irAteQuadrado({ x: Math.floor(v.x), y: Math.floor(v.y) }), vaga);
  await doisQuadros(page);
  const p = await ondeEsta(page, vaga.x, vaga.y);
  await page.mouse.click(p.x, p.y - 12);
  await expect(page.locator('#painel')).toContainText('Para qual área?');
  await expect(page.locator('#painel h2')).toContainText('Trator 4');
  await cabeNaTela(page);
  await foto(page, '5-trator');
  await page.locator('[data-campo^="trator-em-"]').first().click();
  expect(await motoristas(page)).toBe(4);
  await expect(page.locator('[data-campo="menos-trator"]')).toBeVisible();
});

test('o pedido da vez mostra o que já há e quem não é feito por ninguém', async ({ page }) => {
  await fazendaDele(page);
  await naFazenda(page, 'pedidos');
  await expect(page.locator('.pedido.aberto')).toHaveCount(1);
  await expect(page.locator('.pedido').first()).toContainText('Pedido da vez');
  await expect(page.locator('.pedido.aberto')).toContainText('de');
  await cabeNaTela(page);
  await foto(page, '6-pedidos');
});

test('a pessoa: uma área, o trator, e o que ela faz agora', async ({ page }) => {
  await fazendaDele(page);
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'passarTempo', em: Date.now() as never }));
  await naFazenda(page, 'gente');
  await expect(page.locator('[data-grupo="equipe"]')).toContainText('Áreas');
  await foto(page, '7-gente');
  await page.locator('[data-ajudante="24"]').click();
  await expect(page.locator('#painel')).toContainText('Horta 4');
  await expect(page.locator('[data-escolha="equipe"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-escolha="plantar"]')).toHaveCount(0);
  await cabeNaTela(page);
  await foto(page, '8-pessoa');
  await page.locator('[data-escolha="trator"]').click();
  await expect(page.locator('[data-escolha="trator"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.gente!.ajudantes[24]!.funcao)).toBe('trator');
});
