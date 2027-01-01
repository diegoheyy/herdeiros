import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { type CoisaDaSede, type IdCultura } from '../../src/contratos';
import { deCodigo, paraCodigo } from '../../src/salvar/codigo';
import { abrir, comProgresso, doisQuadros, expect, test } from './apoio';

test.use({ comNovidades: true });
// Jornadas compridas: rodam só na menor tela, onde é mais fácil uma coisa cair por cima da outra. Nas
// outras, a placa simulada do GitHub passa de 3 minutos em cada uma.
test.beforeEach(({ viewport }) => test.skip(viewport!.width !== 360, 'só na menor tela'));
// Aqui se conferem as novidades. O convite de uma lição, que chega com o relógio adiantado, tomava o lugar delas.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('herdeiros.licoes', 'pausa,areas,equipe,ajudantes,estrada,trator,pomar,carreta,fabrica,marca,agua,rotacao,metas')));
const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (FOTOS) await page.waitForTimeout(400); // os painéis entram com uma animação
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const fazer = (page: Page, acao: object) =>
  page.evaluate((a) => {
    window.herdeiros.jogo.comecarGesto();
    return window.herdeiros.jogo.executar({ em: Date.now(), ...a } as never).map((e) => e.tipo);
  }, acao);
const negocio = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.negocio!);
const passar = async (page: Page, ms: number) => {
  await page.clock.fastForward(ms);
  await fazer(page, { tipo: 'passarTempo' });
};

/** Toca numa coisa da sede, trazendo-a para a tela antes. */
async function tocarEm(page: Page, coisa: CoisaDaSede): Promise<void> {
  await page.evaluate((c) => window.herdeiros.mundo.irAteCoisa(c), coisa);
  await doisQuadros(page);
  const em = await page.evaluate((c) => window.herdeiros.mundo.sedeNaTela(c), coisa);
  await page.mouse.click(em.x, em.y);
}

/** Nenhum pedaço da tela por cima de outro. */
async function semSobrepor(page: Page): Promise<void> {
  // O aviso que acabou de entrar ainda está descendo, e sem placa de vídeo os quadros demoram: espera assentar.
  await page.evaluate(() => Promise.allSettled(['#novidade', '#recado'].flatMap((s) => document.querySelector(s)?.getAnimations().map((a) => a.finished) ?? [])));
  const batendo = await page.evaluate(() => {
    const caixas = ['#moedas', '#cesto', '#abrir-menu', '#novidade', '#recado', '#painel', '#melhorar', '#desfazer', '#vender', '#sementes', '#ferramentas']
      .map((s) => ({ s, e: document.querySelector<HTMLElement>(s) }))
      .filter(({ e }) => e && !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
      .map(({ s, e }) => ({ s, r: e!.getBoundingClientRect() }));
    return caixas.flatMap((a, i) =>
      caixas.slice(i + 1).filter((b) => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1).map((b) => `${a.s} x ${b.s}`),
    );
  });
  expect(batendo).toEqual([]);
}

/** Planta, espera e colhe no primeiro lote até haver `quanto` de cada produto entre o cesto e o paiol. */
async function produzir(page: Page, cultura: IdCultura, quanto: number): Promise<void> {
  const alvos = Array.from({ length: 144 }, (_, i) => ({ x: i % 12, y: Math.floor(i / 12) }));
  for (let vez = 0; vez < 6; vez++) {
    const tem = await page.evaluate((c) => (window.herdeiros.jogo.estado.cesto[c] ?? 0) + (window.herdeiros.jogo.estado.negocio?.paiol[c] ?? 0), cultura);
    if (tem >= quanto) return;
    await fazer(page, { tipo: 'limpar', alvos });
    await fazer(page, { tipo: 'preparar', alvos });
    await fazer(page, { tipo: 'plantar', alvos, cultura });
    await passar(page, 120_000);
    await fazer(page, { tipo: 'colher', alvos });
    await fazer(page, { tipo: 'guardar' });
  }
  throw new Error(`não deu para juntar ${quanto} de ${cultura}`);
}

/** De casa com varanda até um pedido entregue e uma licença tirada, pelos botões. */
async function jogarAteALicenca(page: Page, nome: string): Promise<void> {
  await expect.poll(() => page.evaluate(() => Boolean(window.herdeiros.jogo.estado.negocio))).toBe(true);
  await expect(page.locator('#novidade')).toContainText('quadro');
  await foto(page, `${nome}-sede`);
  await semSobrepor(page);
  await passar(page, 300_000);

  await tocarEm(page, 'quadro');
  await expect(page.locator('#painel h2')).toHaveText('Pedidos');
  // Troca o que pedir ovo: aqui só se planta.
  for (let vez = 0; vez < 10 && (await negocio(page)).quadro.every((v) => v.pedido.itens.ovo); vez++) {
    await page.locator('[data-foco="trocar0"]').click();
    await passar(page, 130_000);
  }
  await foto(page, `${nome}-pedidos`);
  await semSobrepor(page);
  // Paiol folgado: o que sobra de uma colheita não pode travar a seguinte.
  for (let i = 0; i < 4; i++) await fazer(page, { tipo: 'melhorarPaiol' });
  const quadro = (await negocio(page)).quadro;
  const vaga = quadro.findIndex((v) => !v.pedido.itens.ovo);
  for (const [cultura, n] of Object.entries(quadro[vaga]!.pedido.itens)) await produzir(page, cultura as IdCultura, n!);

  // Um passo antes de subir de nível, para a entrega fazer subir.
  await page.evaluate(() => window.herdeiros.salvamento.salvarAgora());
  const dados = (await deCodigo(await page.evaluate(() => window.herdeiros.salvamento.exportar()))) as { cabecalho: { negocio: { experiencia: number }; viagem?: unknown } };
  await comProgresso(page, { negocio: { ...dados.cabecalho.negocio, experiencia: 549 }, viagem: null });

  await tocarEm(page, 'paiol');
  await expect(page.locator('#painel h2')).toHaveText('Paiol');
  await foto(page, `${nome}-paiol`);
  await semSobrepor(page);
  await page.locator('#painel .fechar').click();
  await passar(page, 60_000); // a caminhonete de antes já voltou

  await tocarEm(page, 'quadro');
  await page.locator(`[data-entregar="${vaga}"]`).click();
  expect((await negocio(page)).quadro[vaga]!.numero).toBeGreaterThan(quadro[vaga]!.numero);
  await page.locator('#desfazer').click();
  expect((await negocio(page)).quadro[vaga]!.numero).toBe(quadro[vaga]!.numero);
  await passar(page, 60_000);
  await tocarEm(page, 'quadro');
  await page.locator(`[data-entregar="${vaga}"]`).click();
  await passar(page, 60_000);
  await expect.poll(async () => (await negocio(page)).experiencia).toBeGreaterThan(549);

  await expect(page.locator('#novidade')).toContainText('casa');
  await tocarEm(page, 'casa');
  await expect(page.locator('#painel')).toContainText('Licença de tomate');
  await foto(page, `${nome}-casa`);
  await semSobrepor(page);
  await page.getByRole('button', { name: /^Licença de tomate por/ }).click();
  expect((await negocio(page)).licencas).toEqual(['tomate']);
  await page.locator('[data-ferramenta="semente"]').click();
  await expect(page.locator('[data-cultura="tomate"]')).toBeVisible();
  await semSobrepor(page);
  await foto(page, `${nome}-sementes`);
}

test('fazenda nova: entregar um pedido e tirar uma licença', async ({ page }) => {
  test.slow();
  await page.clock.install();
  await abrir(page);
  await comProgresso(page, { moedas: 100_000, casa: 3, quartos: [true, true, true, true] });
  await jogarAteALicenca(page, 'nova');
});

test('a fazenda do progresso de teste: entregar um pedido e tirar uma licença', async ({ page }) => {
  test.slow();
  await page.clock.install();
  await abrir(page);
  const guardada = JSON.parse(readFileSync('testes/progressos/etapa-1.json', 'utf8')) as object;
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), await paraCodigo(guardada));
  await abrir(page);
  // Falta a casa com varanda: compra o que ela pede.
  for (const quarto of [1, 2, 3]) await fazer(page, { tipo: 'comprarQuarto', quarto });
  for (let i = 0; i < 2; i++) await fazer(page, { tipo: 'melhorarCasa' });
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.casa)).toBe(3);
  await jogarAteALicenca(page, 'guardada');
});
