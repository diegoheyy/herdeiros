import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Estado, IdFabrica } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, doisQuadros, expect, ondeEsta, test } from './apoio';

// A fazenda de verdade, com o relógio do jogo parado: o que se vê não depende da máquina.
const BRUTO = JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')) as { salvoEm: number };
const estado = (page: Page): Promise<Estado> => page.evaluate(() => window.herdeiros.jogo.estado);

async function fazendaDele(page: Page): Promise<void> {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm + 2000);
  await abrir(page);
  const codigo = await paraCodigo(BRUTO as never);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), codigo);
  await abrir(page);
}

async function aba(page: Page): Promise<void> {
  await page.locator('#melhorar').click();
  await page.locator('[role="tab"][data-aba="fabricas"]').click();
}

/** Põe a fábrica direto pelas regras, com o canto no lote (1, 0). */
const por = (page: Page, fabrica: IdFabrica, x: number, y: number): Promise<string[]> =>
  page.evaluate(
    ([fabrica, x, y]) => {
      const { jogo } = window.herdeiros;
      const em = Date.now() as never;
      const eventos = [...jogo.executar({ tipo: 'porFabrica', em, fabrica, canto: { x, y } }), ...jogo.executar({ tipo: 'reservarFabrica', em, fabrica, reserva: 0 })];
      return eventos.flatMap((e) => (e.tipo === 'recusou' ? [e.motivo] : []));
    },
    [fabrica, x, y] as const,
  );

test('põe a primeira fábrica tocando no mapa, responde o que ela pode usar e enche a fila', async ({ page }) => {
  await fazendaDele(page);
  const antes = await estado(page);
  await aba(page);
  await expect(page.locator('#painel')).toContainText('Precisa de açúcar');
  await page.locator('[data-foco="Pôr moinho"]').click();
  await expect(page.locator('#colocando')).toBeVisible();
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 1, y: 0 }));
  await doisQuadros(page);
  const p = await ondeEsta(page, 17, 5);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#colocando')).toContainText('Aqui serve');
  await page.locator('#por-aqui').click();
  // O painel abre sozinho com a pergunta.
  await expect(page.locator('#painel .pergunta')).toHaveText('O que pode usar do paiol?');
  await page.locator('#painel [data-reserva="0"]').click();
  await page.locator('[data-industria="fazer-fuba"]').click();
  const depois = await estado(page);
  expect(depois.industria!.fabricas).toHaveLength(1);
  expect(depois.industria!.fabricas[0]).toMatchObject({ tipo: 'moinho', x: 16, y: 4, reserva: 0 });
  expect(depois.moedas).toBeLessThan(antes.moedas);
});

test('desfazer volta a fila, a resposta e a compra da fábrica', async ({ page }) => {
  await fazendaDele(page);
  await page.evaluate(() => {
    const { jogo } = window.herdeiros;
    const em = Date.now() as never;
    for (const acao of [
      { tipo: 'porFabrica', em, fabrica: 'moinho', canto: { x: 16, y: 4 } },
      { tipo: 'reservarFabrica', em, fabrica: 'moinho', reserva: 0 },
      { tipo: 'fazerNaFabrica', em, receita: 'fuba', vezes: 4 },
    ] as const) {
      jogo.comecarGesto();
      jogo.executar(acao);
    }
  });
  expect((await estado(page)).industria!.fabricas).toHaveLength(1);
  for (let i = 0; i < 3; i++) await page.locator('#desfazer').click();
  expect((await estado(page)).industria?.fabricas ?? []).toHaveLength(0);
});

test('a marca é texto puro, com cor e desenho', async ({ page }) => {
  await fazendaDele(page);
  expect(await por(page, 'moinho', 14, 2)).toEqual([]);
  await aba(page);
  await page.locator('[data-industria="marca"]').click();
  await page.locator('[data-industria="nome-da-marca"]').click();
  await page.locator('#nome-novo').fill('<b>Sítio</b> do Zé');
  await page.locator('#nome-salvar').click();
  await expect(page.locator('#nome-na-amostra')).toHaveText('<b>Sítio</b> do');
  await page.locator('[data-cor="3"]').click();
  await page.locator('[data-desenho="vaca"]').click();
  expect((await estado(page)).industria!.marca).toEqual({ nome: '<b>Sítio</b> do', cor: 3, desenho: 'vaca' });
});

test('a Produção mostra o que trava e leva até lá', async ({ page }) => {
  await fazendaDele(page);
  expect(await por(page, 'moinho', 14, 2)).toEqual([]);
  expect(await por(page, 'forno', 14, 7)).toEqual([]);
  await aba(page);
  await page.locator('[data-industria="producao"]').click();
  await expect(page.locator('[data-cadeia="queijo"]')).toContainText('Falta a fábrica: queijaria');
  await page.locator('[data-industria="ir-bolo"]').click();
  await expect(page.locator('#painel h2')).toContainText('Moinho');
});

test('tocar na fábrica do mapa abre o painel, e o painel cabe na tela', async ({ page }) => {
  await fazendaDele(page);
  expect(await por(page, 'moinho', 16, 4)).toEqual([]);
  await page.evaluate(() => window.herdeiros.mundo.irAteQuadrado({ x: 17, y: 5 }));
  await doisQuadros(page);
  await page.waitForTimeout(600);
  const p = await ondeEsta(page, 17, 5);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#painel h2')).toContainText('Moinho');
  const sobra = await page.locator('#painel').evaluate((e) => ({ largo: e.scrollWidth - e.clientWidth, topo: e.getBoundingClientRect().top }));
  expect(sobra.largo).toBeLessThanOrEqual(1);
  expect(sobra.topo).toBeGreaterThanOrEqual(0);
  for (const botao of await page.locator('#painel button:visible').all()) expect((await botao.boundingBox())!.height).toBeGreaterThanOrEqual(43);
});
