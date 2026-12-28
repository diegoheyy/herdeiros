import type { Page } from '@playwright/test';
import type { Ajudante } from '../../src/contratos';
import { abrir, arrastar, comProgresso, doisQuadros, expect, test } from './apoio';

// A fazenda cheia: nenhum painel pode ter botão que não se alcança.
const FOTOS = process.env['FOTOS'];

/** Casa maior, oito ajudantes trabalhando, duas licenças à venda e moedas para tudo. */
async function cheia(page: Page): Promise<void> {
  await abrir(page);
  await comProgresso(page, { moedas: 100_000, casa: 3, quartos: [true, true, true, true] });
  await expect.poll(() => page.evaluate(() => Boolean(window.herdeiros.jogo.estado.negocio))).toBe(true);
  const negocio = await page.evaluate(() => window.herdeiros.jogo.estado.negocio!);
  const agora = Date.now();
  const um: Ajudante = { funcao: 'limpar', cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: agora as Ajudante['terminaEm'], cursor: 0, feito: 0, contratadoEm: (agora - 3_600_000) as Ajudante['contratadoEm'] };
  await comProgresso(page, { negocio: { ...negocio, experiencia: 600 }, gente: { ajudantes: Array.from({ length: 8 }, () => um), alojamento: 3 } });
  // Sem galinheiro arrumado e com a casa no máximo, a aba Casa não teria o que mostrar.
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'arrumarGalinheiro', em: Date.now() } as never));
}

/** Rola a lista até o fim como o jogador: com o dedo no celular, com a roda no computador. */
async function ateOFim(page: Page, comDedo: boolean): Promise<void> {
  const lista = page.locator('#painel .rolagem');
  const sobra = () => lista.evaluate((e) => e.scrollHeight - e.clientHeight - e.scrollTop);
  await expect(async () => {
    if ((await sobra()) > 1) {
      const c = (await lista.boundingBox())!;
      const x = c.x + c.width / 2;
      if (comDedo) await arrastar(page, true, { x, y: c.y + c.height - 8 }, { x, y: c.y + 8 }, 8);
      else {
        await page.mouse.move(x, c.y + c.height / 2);
        await page.mouse.wheel(0, 400);
      }
      await doisQuadros(page);
    }
    expect(await sobra()).toBeLessThanOrEqual(1);
  }).toPass({ timeout: 60_000 });
}

/** O último botão está inteiro dentro da lista e é ele que recebe o toque. */
async function ultimoAlcancado(page: Page, comDedo: boolean): Promise<void> {
  await ateOFim(page, comDedo);
  const botoes = page.locator('#painel .rolagem button');
  if ((await botoes.count()) === 0) return;
  await botoes.last().click({ trial: true });
  // Mede a partir da lista: com ajudantes as linhas se refazem, e um botão guardado pode já ter saído.
  const dentro = await page.locator('#painel .rolagem').evaluate((lista) => {
    const [r, l] = [[...lista.querySelectorAll('button')].at(-1)!.getBoundingClientRect(), lista.getBoundingClientRect()];
    return r.top >= l.top - 1 && r.bottom <= l.bottom + 1 && l.bottom <= innerHeight;
  });
  expect(dentro).toBe(true);
}

test('em todas as abas das melhorias o último botão se alcança e se toca', async ({ page, hasTouch }) => {
  // Muitos arrastos sem placa de vídeo: no GitHub leva de 14 a mais de 60 s (deitado, onde a lista é baixa).
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await cheia(page);
  await page.locator('#melhorar').click();
  const abas = page.locator('#painel [role="tab"]');
  await expect(abas).toHaveText(['Ferramentas', 'Casa', 'Gente', 'Licenças', 'Campo']);
  await expect(abas.first()).toHaveAttribute('aria-selected', 'true');
  const titulo = (await page.locator('#painel h2').boundingBox())!.y;
  for (const nome of ['Ferramentas', 'Casa', 'Gente', 'Licenças', 'Campo']) {
    await page.getByRole('tab', { name: new RegExp(`^${nome}`) }).click();
    await ultimoAlcancado(page, hasTouch);
    if (FOTOS && nome === 'Gente') await page.screenshot({ path: `${FOTOS}/abas-${test.info().project.name}.png` });
  }
  // O título não anda com a lista (a altura do painel muda de uma aba para outra, a lista é que rola).
  await page.getByRole('tab', { name: /^Gente/ }).click();
  const antes = (await page.locator('#painel h2').boundingBox())!.y;
  await ateOFim(page, hasTouch);
  expect((await page.locator('#painel h2').boundingBox())!.y).toBeCloseTo(antes, 0);
  expect(titulo).toBeGreaterThan(0);
  // Reabre na última usada.
  await page.locator('#painel .fechar').click();
  await page.locator('#melhorar').click();
  await expect(page.getByRole('tab', { name: /^Gente/ })).toHaveAttribute('aria-selected', 'true');
});

test('nos outros painéis e nas sementes nada fica fora de alcance', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await cheia(page);
  for (const coisa of ['quadro', 'paiol'] as const) {
    await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: -1 }));
    await doisQuadros(page);
    await expect(async () => {
      const em = await page.evaluate((c) => window.herdeiros.mundo.sedeNaTela(c), coisa);
      await page.mouse.click(em.x, em.y);
      await expect(page.locator('#painel .rolagem')).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await ultimoAlcancado(page, hasTouch);
    await page.locator('#painel .fechar').click();
  }
  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Gente/ }).click();
  await page.locator('[data-ajudante="7"]').click();
  await ultimoAlcancado(page, hasTouch);
  await page.locator('#painel .fechar').click();

  await page.locator('[data-ferramenta="semente"]').click();
  const fora = await page.locator('#sementes').evaluate((s) => {
    const caixa = s.getBoundingClientRect();
    return { cima: Math.round(caixa.top), baixo: Math.round(innerHeight - caixa.bottom), cortado: s.scrollHeight - s.clientHeight };
  });
  expect(fora.cima).toBeGreaterThanOrEqual(0);
  expect(fora.baixo).toBeGreaterThanOrEqual(0);
  expect(fora.cortado).toBeLessThanOrEqual(1);

  await page.locator('#abrir-menu').click();
  const menu = page.locator('#menu');
  const ultimo = menu.locator('button:visible').last();
  await ultimo.scrollIntoViewIfNeeded();
  await ultimo.click({ trial: true });
});

test('o salário guardado aparece junto das moedas, explica ao tocar e a compra respeita', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const agora = Date.now();
  const um: Ajudante = { funcao: 'limpar', cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: (agora + 3_600_000) as Ajudante['terminaEm'], cursor: 0, feito: 0, contratadoEm: agora as Ajudante['contratadoEm'] };
  // Dá para o cesto maior por pouco: os 24 guardados seguram.
  const preco = await page.evaluate(() => window.herdeiros.regras.precoDaMelhoria(window.herdeiros.jogo.estado, 'cesto')!);
  await comProgresso(page, { casa: 3, moedas: preco + 10, gente: { ajudantes: [um, um], alojamento: 0 } });
  await expect(page.locator('#moedas')).toContainText('24 para salário');
  await page.locator('#moedas').click();
  await expect(page.locator('#recado')).toContainText('as compras não usam esse dinheiro');
  await page.locator('#melhorar').click();
  await page.getByRole('button', { name: /^Comprar cesto maior/ }).click({ force: true });
  await expect(page.locator('#recado')).toHaveText('Faltam 14, porque 24 está guardado para o salário');
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/reserva-${test.info().project.name}.png` });
});
