import type { Page } from '@playwright/test';
import { LOTE_DA_SEDE, type Bichos } from '../../src/contratos';
import { abrir, arrastar, comProgresso, doisQuadros, expect, ondeEsta, test } from './apoio';

// Passos curtos, nos quatro tamanhos: a fazenda já abre no ponto, sem esperar o tempo passar.
test.use({ comNovidades: true });
// As novidades das etapas anteriores já foram vistas: aqui só as dos bichos.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('herdeiros.novidades', 'quadro,paiol,licenca,semente-nova,preco,contratar,funcao,area')));

const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(400); // os painéis entram com uma animação
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};

const UMA_HORA = 3_600_000;
/** Nos testes dos balões, os avisos dos bichos já foram vistos: senão eles ficam na frente. */
const semAvisos = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('herdeiros.novidades', 'quadro,paiol,licenca,semente-nova,preco,contratar,funcao,area,bicho-licenca,bicho-por,bicho-racao,bicho-recolher,bicho-adubo'));
const bichos = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.bichos);
const estado = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado);

const criacao = (mais: Partial<Bichos> = {}): object => ({
  licencas: [],
  lugares: {},
  vacas: [],
  porcos: [],
  colmeias: [],
  reserva: { vaca: null, porco: null },
  pronto: { leite: 0, trufa: 0, mel: 0 },
  esterco: 0,
  curtindoDesde: Date.now() - UMA_HORA,
  adubo: 0,
  ...mais,
});

async function irPara(page: Page, lote: { x: number; y: number }): Promise<void> {
  await page.evaluate((l) => window.herdeiros.mundo.irPara(l), lote);
  await doisQuadros(page);
}

/** Nível alto, paiol com milho e moedas. Com menos movimento, ninguém anda. */
async function fazendaRica(page: Page, mais: object = {}): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await comProgresso(page, { casa: 3, moedas: 100_000, quartos: [true, true, true, true] });
  // Os pedidos (e com eles o paiol e o nível) abrem na primeira ação.
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'limpar', em: Date.now() as never, alvos: [{ x: 0, y: 0 }] }));
  await page.evaluate(() => window.herdeiros.salvamento.salvarAgora());
  const negocio = (await estado(page)).negocio!;
  await comProgresso(page, { negocio: { ...negocio, experiencia: 100_000, paiol: { milho: 90 } }, ...mais });
}

async function tocarEm(page: Page, x: number, y: number): Promise<void> {
  const p = await ondeEsta(page, x, y);
  await page.mouse.click(p.x, p.y);
}

async function melhorar(page: Page, aba: 'licencas' | 'bichos'): Promise<void> {
  if (!(await page.locator('#painel').isVisible())) await page.locator('#melhorar').click();
  await page.locator(`[data-aba="${aba}"]`).click();
}

test('licença, curral posto com o dedo e ração: a vaca come, e tudo se desfaz', async ({ page }) => {
  await fazendaRica(page, { bichos: criacao({ licencas: ['abelha'] }), casa: 2 });
  await irPara(page, LOTE_DA_SEDE);
  await expect(page.locator('#novidade')).toContainText('bicho');

  await melhorar(page, 'licencas');
  await page.getByRole('button', { name: /^Licença de vaca/ }).click();
  expect((await bichos(page))!.licencas).toContain('vaca');
  // Já abre na aba Bichos, e as cinco abas cabem de lado.
  await expect(page.locator('#painel')).toHaveAttribute('data-aba', 'bichos');
  expect(await page.locator('.abas').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  expect(await page.locator('#painel').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await foto(page, 'aba-bichos');

  await page.getByRole('button', { name: /^Pôr curral/ }).click();
  await irPara(page, { x: 0, y: 0 });
  await tocarEm(page, 2, 2);
  await expect(page.locator('#por-aqui')).toBeEnabled();
  await foto(page, 'previa-curral');
  await page.locator('#por-aqui').click();
  await expect.poll(async () => (await bichos(page))!.lugares.curral).toBe('0,0:0');

  // Terminada a obra, o painel já abre perguntando, com o estoque de cada comida.
  await expect(page.locator('#painel h2')).toHaveText('Curral');
  await expect(page.locator('.pergunta')).toHaveText('O que a vaca pode comer do paiol?');
  await expect(page.locator('#estoque')).toContainText('milho 90');
  await expect(page.locator('#come-e-da')).toContainText('dá 1 leite');
  await foto(page, 'pergunta-comida');
  await page.getByRole('button', { name: 'Comer, deixando 20 guardados' }).click();
  await expect.poll(async () => (await bichos(page))!.vacas[0]!.comeu !== null).toBe(true);
  expect((await estado(page)).negocio!.paiol.milho).toBe(87);
  await foto(page, 'painel-curral');

  await page.locator('#desfazer').click();
  await expect.poll(async () => (await estado(page)).negocio!.paiol.milho).toBe(90);
});

test('recolher o leite pelo balão e adubar com o Regador', async ({ page, hasTouch }) => {
  await fazendaRica(page, {
    bichos: criacao({
      licencas: ['vaca'],
      lugares: { curral: '0,0:1' },
      vacas: [{ comeu: null }, { comeu: null }],
      pronto: { leite: 2, trufa: 0, mel: 0 },
      adubo: 6,
    }),
  });
  await irPara(page, { x: 0, y: 0 });
  // O desenho dos bichos baixa depois do mapa: toca até pegar.
  await expect(async () => {
    await tocarEm(page, 9, 3);
    expect((await estado(page)).cesto.leite ?? 0).toBe(2);
  }).toPass({ timeout: 20_000 });
  await foto(page, 'curral');

  // Um canteiro com planta, e o adubo nele.
  const em = { x: 4, y: 6 };
  await page.evaluate((alvo) => {
    const agir = (tipo: 'limpar' | 'preparar') => window.herdeiros.jogo.executar({ tipo, em: Date.now() as never, alvos: [alvo] });
    agir('limpar');
    agir('preparar');
  }, em);
  await page.locator('[data-ferramenta="regador"]').click();
  await page.locator('#regar-adubo').click();
  await expect(page.locator('#regas')).toBeHidden();
  const q = await ondeEsta(page, em.x, em.y);
  await arrastar(page, hasTouch, q, { x: q.x + 6, y: q.y + 2 }, 3);
  await expect.poll(async () => (await estado(page)).lotes['0,0']!.quadrados[em.y * 12 + em.x]!.adubo ?? 0).toBeGreaterThan(0);
  await foto(page, 'adubado');
});

test('a caixa de abelha mostra o alcance e muda de lugar; o ajudante aduba', async ({ page }) => {
  await fazendaRica(page, { bichos: criacao({ licencas: ['abelha'] }) });
  await irPara(page, { x: 0, y: 0 });
  await page.evaluate(() => {
    for (const alvo of [{ x: 3, y: 3 }, { x: 5, y: 5 }]) window.herdeiros.jogo.executar({ tipo: 'limpar', em: Date.now() as never, alvos: [alvo] });
  });
  await melhorar(page, 'bichos');
  await page.getByRole('button', { name: /^Pôr caixa/ }).click();
  await tocarEm(page, 3, 3);
  await foto(page, 'alcance-da-abelha');
  await page.locator('#por-aqui').click();
  await expect.poll(async () => (await bichos(page))!.colmeias).toEqual([{ x: 3, y: 3 }]);

  await expect(async () => {
    await tocarEm(page, 3, 3);
    await expect(page.locator('#painel h2')).toHaveText('Caixa de abelha', { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await page.locator('#mudar-lugar').click();
  await tocarEm(page, 5, 5);
  await page.locator('#por-aqui').click();
  await expect.poll(async () => (await bichos(page))!.colmeias).toEqual([{ x: 5, y: 5 }]);
});

/**
 * Toca no balão de um lugar parado. Ele fica `sobe` pontos do mapa acima do ponto do lugar, que está
 * `desvio` do meio do quadrado dado.
 */
async function tocarNoBalao(page: Page, quadrado: { x: number; y: number }, desvio: { x: number; y: number }, sobe: number): Promise<void> {
  const [p, ao] = [await ondeEsta(page, quadrado.x, quadrado.y), await ondeEsta(page, quadrado.x + 1, quadrado.y)];
  const zoom = (ao.x - p.x) / 64;
  await page.mouse.click(p.x + desvio.x * zoom, p.y + (desvio.y - sobe) * zoom);
}

/** O curral fica no canto do lote: o ponto do abrigo, visto do meio do quadrado (7, 7). */
const balaoDoCurral = (page: Page) => tocarNoBalao(page, { x: 7, y: 7 }, { x: 16, y: -2 }, 170);

async function fecharPainel(page: Page): Promise<void> {
  await page.locator('#painel .fechar').click();
  await expect(page.locator('#painel')).toBeHidden();
}

for (const [nome, reserva, paiol, foiDito] of [
  ['escolher', null, 90, '.pergunta'],
  ['falta', 0, 0, '.fazendo'],
] as const) {
  test(`curral parado mostra o balão (${nome}), e tocar nele abre o painel`, async ({ page }) => {
    await semAvisos(page);
    await fazendaRica(page, {
      bichos: criacao({ licencas: ['vaca'], lugares: { curral: '0,0:3' }, vacas: [{ comeu: null }], reserva: { vaca: reserva, porco: null } }),
    });
    const negocio = (await estado(page)).negocio!;
    const vaca = (await bichos(page))!;
    await comProgresso(page, { negocio: { ...negocio, paiol: { milho: paiol } }, bichos: { ...vaca, vacas: [{ comeu: null }] } });
    await irPara(page, { x: 0, y: 0 });
    await page.waitForTimeout(1500); // o desenho dos bichos baixa depois do mapa
    await foto(page, `balao-${nome}`);
    await expect(async () => {
      await balaoDoCurral(page);
      await expect(page.locator(`#painel ${foiDito}`).first()).toContainText(nome === 'falta' ? 'Falta milho ou trigo' : 'pode comer', { timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await fecharPainel(page);
  });
}

test('abelha sem flor e adubo parado também têm balão', async ({ page }) => {
  await semAvisos(page);
  await fazendaRica(page, { bichos: criacao({ licencas: ['abelha'], colmeias: [{ x: 6, y: 6 }], adubo: 6 }) });
  await irPara(page, { x: 0, y: 0 });
  await page.waitForTimeout(1500);
  await foto(page, 'balao-flor');
  await expect(async () => {
    await tocarNoBalao(page, { x: 6, y: 6 }, { x: 0, y: 0 }, 130);
    await expect(page.locator('#flores')).toContainText('Sem flor por perto: plante morango', { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await fecharPainel(page);

  // A esterqueira fica na sede. O balão abre o Regador já com a escolha do adubo.
  await irPara(page, { x: 0.42, y: -1.42 }); // a esterqueira no meio da tela
  await page.waitForTimeout(500);
  await foto(page, 'balao-adubo');
  await expect(async () => {
    await tocarNoBalao(page, { x: 10, y: -11 }, { x: 32, y: 10 }, 130);
    await expect(page.locator('#regar-adubo')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
});
