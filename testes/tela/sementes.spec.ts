import type { Page } from '@playwright/test';
import { TODAS_AS_CULTURAS } from '../../src/contratos';
import { abrir, comProgresso, expect, test } from './apoio';

// Antes de plantar: custo, tempo e preço de venda, sem número cortado, com todas as culturas liberadas.
const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};

/** As que só a licença dá: as da casa já vêm com ela. */
const semAsDaCasa = async (page: Page) => {
  const daCasa = await page.evaluate(() => window.herdeiros.regras.casaLibera(3).culturas);
  return TODAS_AS_CULTURAS.filter((c) => !daCasa.includes(c));
};

async function todasLiberadas(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await comProgresso(page, { casa: 3, quartos: [true, true, true, true], moedas: 100_000 });
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'limpar', em: Date.now() as never, alvos: [{ x: 0, y: 0 }] }));
  await page.evaluate(() => window.herdeiros.salvamento.salvarAgora());
  const negocio = (await page.evaluate(() => window.herdeiros.jogo.estado.negocio))!;
  await comProgresso(page, { negocio: { ...negocio, experiencia: 1_000_000, licencas: await semAsDaCasa(page) } });
}

/** O que passa da própria caixa, ou da caixa que o contém. */
const cortados = (page: Page, onde: string) =>
  page.evaluate((seletor) => {
    const raiz = document.querySelector(seletor)!;
    return [...raiz.querySelectorAll<HTMLElement>('button, .ficha > span, strong, .detalhe')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        const dono = (e.parentElement!.closest('button') ?? raiz).getBoundingClientRect();
        return r.width > 0 && (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 || r.left < dono.left - 1 || r.right > dono.right + 1);
      })
      .map((e) => e.textContent);
  }, onde);

test('cartões das sementes com as três contas, e a linha de detalhe', async ({ page }) => {
  await todasLiberadas(page);
  await page.locator('[data-ferramenta="semente"]').click();
  const sementes = page.locator('#sementes');
  await expect(sementes.locator('.cartao:visible')).toHaveCount(TODAS_AS_CULTURAS.length);
  await expect(page.locator('[data-cultura="cenoura"] .valor')).toContainText('5');
  await expect(page.locator('[data-cultura="cenoura"] .tempo')).toContainText('1 min');
  await expect(page.locator('[data-cultura="cenoura"] .venda')).toContainText('vende por');
  await expect(page.locator('#detalhe')).toContainText(/: .+ se regar\) · vende por \d+ hoje, média \d+ · lucro \d+ por canteiro$/);
  expect(await cortados(page, '#sementes')).toEqual([]);
  const caixa = (await sementes.boundingBox())!;
  expect(caixa.y).toBeGreaterThanOrEqual(0);
  expect(await sementes.evaluate((s) => s.scrollHeight - s.clientHeight)).toBeLessThanOrEqual(1);
  await foto(page, 'sementes');

  await page.locator('[data-cultura="cenoura"]').click();
  await expect(page.locator('#recado')).toContainText('Cenoura: 1 min (30 s se regar)');
});

test('licença e ajudante mostram as mesmas contas', async ({ page }) => {
  // Letra mais larga que a do Windows, como a do Android e a do GitHub: nada pode cortar.
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      const estilo = new CSSStyleSheet();
      estilo.replaceSync('.tela, .tela * { font-family: Verdana, "DejaVu Sans", sans-serif !important }');
      document.adoptedStyleSheets = [estilo];
    }),
  );
  await todasLiberadas(page);
  const um = { funcao: 'plantar', cultura: 'cenoura', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: Date.now() + 3_600_000, cursor: 0, feito: 0, contratadoEm: Date.now() };
  await comProgresso(page, { gente: { ajudantes: [um], alojamento: 0 } });
  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Gente/ }).click();
  await page.locator('[data-ajudante="0"]').click();
  await expect(page.locator('#painel .detalhe')).toContainText('Cenoura: 1 min');
  await expect(page.locator('#painel [data-escolha="milho"] .venda')).toContainText(/vende por \d+/);
  expect(await cortados(page, '#painel .culturas')).toEqual([]);
  await foto(page, 'ajudante');

  // Com uma cultura por comprar, o cartão da licença já diz o que ela dá.
  await page.locator('#painel .fechar').click();
  const negocio = (await page.evaluate(() => window.herdeiros.jogo.estado.negocio))!;
  await comProgresso(page, { negocio: { ...negocio, licencas: (await semAsDaCasa(page)).filter((c) => c !== 'cana') } });
  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Licenças/ }).click();
  await expect(page.locator('#painel .compra .ficha').first()).toContainText('vende por');
  expect(await cortados(page, '#painel')).toEqual([]);
  await foto(page, 'licenca');
});
