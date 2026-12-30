import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Estado } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, doisQuadros, expect, naFazenda, ondeEsta, test } from './apoio';

// Organizar com o tempo parado, na fazenda de verdade: áreas, estrada, prédios e a lição que ensina.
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
  // As áreas de quem já arrumou as suas.
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'arrumarSetores', em: Date.now() as never }));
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
  // Da área para outra pela fileira, sem voltar à lista.
  const titulo = await page.locator('#painel h2').textContent();
  await page.locator('.tira [aria-pressed="false"]').first().click();
  await expect(page.locator('#painel h2')).not.toHaveText(titulo!);
  // Trocar a cultura vale com o tempo parado.
  const antes = await estado(page);
  await page.locator('#painel [data-campo="cultura-milho"], #painel [data-campo="cultura-alface"]').first().click();
  expect((await estado(page)).relogio).toEqual(antes.relogio);
  await page.locator('#painel .fechar').click();
  await page.locator('#continuar').click();
  await expect(page.locator('#ferramentas')).toBeVisible();
});

test('o paiol muda de lugar pela barra de organizar, e desenhar para o tempo só enquanto se desenha', async ({ page }) => {
  await fazendaDele(page);
  await naFazenda(page, 'areas');
  await page.locator('[data-campo="novo-horta"]').click();
  await expect.poll(async () => (await estado(page)).relogio.pausadoEm).toBeDefined();
  await page.locator('#cancelar-desenho').click();
  await expect.poll(async () => (await estado(page)).relogio.pausadoEm).toBeUndefined();

  await page.locator('#pausar').click();
  await page.locator('#organizar-casa').click();
  await expect(page.locator('#painel h2')).toHaveText('Mudar de lugar');
  await foto(page, 'o3-predios');
  await page.locator('[data-campo="mudar-paiol"]').click();
  await doisQuadros(page);
  // Um pedaço de horta perto da casa, à vista em qualquer tela.
  const [x, y] = [8, 2] as const;
  let p = await ondeEsta(page, x, y);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#colocando')).toContainText('Aqui serve');
  await page.locator('#por-aqui').click();
  await expect.poll(async () => (await estado(page)).sede?.predios.paiol).toEqual({ x: x - 1, y: y - 1 });
  await doisQuadros(page);
  await foto(page, 'o4-paiol');
  await page.locator('#continuar').click();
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

test('a rua diz quanto cada área ganhou, o trecho solto avisa, e o trator parado explica por quê', async ({ page }) => {
  await fazendaDele(page);
  await page.evaluate(() => {
    const { jogo, mundo } = window.herdeiros;
    const em = Date.now() as never;
    // Um trecho solto no meio do lote 0,0, e uma rua que chega na casa pela esquerda dele.
    jogo.executar({ tipo: 'abrirEstrada', em, alvos: [6, 7, 8].map((y) => ({ x: 8, y })) });
    mundo.irPara({ x: 0, y: 0 });
  });
  await expect(page.locator('#recado')).toContainText('não chega na casa');
  await doisQuadros(page);
  await foto(page, 't1-solta');
  const soltas = () => page.evaluate(() => window.herdeiros.regras.ruasSoltas(window.herdeiros.jogo.estado).length);
  expect(await soltas()).toBe(3);
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'abrirEstrada', em: Date.now() as never, alvos: [0, 1, 2, 3, 4, 5].map((y) => ({ x: 8, y })) }));
  await expect(page.locator('#recado')).toContainText('Rua aberta!');
  expect(await soltas()).toBe(0);
  await doisQuadros(page);
  await foto(page, 't2-ganho');

  // Comprado, espera no pátio; o toque nele pergunta para qual área ele vai, e o jogo acha quem dirige.
  await page.evaluate(() => {
    const { jogo, mundo } = window.herdeiros;
    jogo.executar({ tipo: 'comprarTrator', em: Date.now() as never });
    mundo.irAteQuadrado({ x: 13, y: -6 });
  });
  await page.waitForTimeout(1000);
  await foto(page, 't3-porteira');
  const p = await ondeEsta(page, 13, -6);
  await page.mouse.click(p.x, p.y - 15);
  await expect(page.locator('#painel')).toContainText('Para qual área?');
  await page.locator('#painel [data-campo^="trator-em-"]').first().click();
  await expect(page.locator('#recado')).toContainText('vai dirigir o trator');
  await expect(page.locator('#painel h2')).toContainText('Horta');
});

test('de uma pessoa para outra sem voltar ao menu, e a área muda num toque', async ({ page }) => {
  await fazendaDele(page);
  await page.evaluate(() => {
    const { jogo } = window.herdeiros;
    jogo.executar({ tipo: 'ajudanteNoSetor', em: Date.now() as never, setor: jogo.estado.gente!.ajudantes.find((a) => a.setor !== undefined)!.setor!, quem: 'equipe', muda: -1 });
  });
  await page.locator('#pausar').click();
  await page.locator('#organizar-gente').click();
  // Abre em quem está sem serviço: um toque na área e já tem o que fazer.
  const quem = await page.evaluate(() => window.herdeiros.jogo.estado.gente!.ajudantes.findIndex((a) => a.funcao === null));
  await expect(page.locator(`.tira [data-ficha="pessoa-${quem}"]`)).toHaveAttribute('aria-pressed', 'true');
  await foto(page, 'p1-pessoa');
  await page.locator('#painel [data-ficha^="area-"]').first().click();
  await expect.poll(async () => (await estado(page)).gente!.ajudantes[quem]!.setor).toBeDefined();
  await page.locator('.tira [data-ficha="pessoa-2"]').click();
  await expect(page.locator('.tira [data-ficha="pessoa-2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#voltar')).toHaveCount(0);
  const area = page.locator('#painel [data-ficha^="area-"][aria-pressed="false"]').first();
  const id = Number((await area.getAttribute('data-ficha'))!.slice(5));
  const funcao = (await estado(page)).gente!.ajudantes[2]!.funcao;
  await area.click();
  await expect.poll(async () => (await estado(page)).gente!.ajudantes[2]).toMatchObject({ setor: id, funcao });
  // Pintar e tocar em Pronto volta para a mesma pessoa.
  await page.locator('#pintar-area').click();
  await page.locator('#pintura-pronta').click();
  await expect(page.locator('.tira [data-ficha="pessoa-2"]')).toHaveAttribute('aria-pressed', 'true');
});

test('redesenhar: parar todos, limpar a terra, apagar as áreas, criar outra e repartir', async ({ page }) => {
  await fazendaDele(page);
  await page.locator('#pausar').click();
  await page.locator('#organizar-areas').click();
  await foto(page, 'p2-areas');
  await page.locator('[data-campo="parar-todos"]').click();
  await expect(page.locator('#recado')).toContainText('largaram o serviço');
  expect((await estado(page)).gente!.ajudantes.map((a) => a.funcao).filter((f) => f !== null)).toEqual(['galinhas', 'vender']);
  await page.locator('[data-campo="apagar-todas"]').click();
  await expect.poll(async () => (await estado(page)).campo!.setores.length).toBe(0);

  await page.locator('[data-campo="limpar-terra"]').click();
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 0 }));
  await doisQuadros(page);
  const p = await ondeEsta(page, 5, 7);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#ganho')).toContainText('plantas saem');
  await foto(page, 'p3-limpar');
  await page.locator('#pronto-desenho').click();
  await expect(page.locator('#recado')).toContainText('plantas saíram');

  await page.locator('#organizar-areas').click();
  await page.locator('[data-campo="novo-horta"]').click();
  await page.mouse.click(p.x, p.y);
  await page.locator('#pronto-desenho').click();
  await expect(page.locator('#painel h2')).toContainText('Horta');
  await foto(page, 'p4-area');
  await page.locator('#organizar-areas').click();
  await page.locator('[data-campo="repartir"]').click();
  await expect.poll(async () => (await estado(page)).gente!.ajudantes.filter((a) => a.funcao === null).length).toBe(0);
});
