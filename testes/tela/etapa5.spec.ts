import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Estado } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, comProgresso, doisQuadros, expect, ondeEsta, test } from './apoio';

// A fazenda de verdade, com o relógio do jogo parado: o que se vê não depende da máquina.
const BRUTO = JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')) as { salvoEm: number };
const FOTOS = process.env['FOTOS'];

const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(1500); // as folhas novas e a animação dos painéis
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const estado = (page: Page): Promise<Estado> => page.evaluate(() => window.herdeiros.jogo.estado);

async function fazendaDele(page: Page): Promise<void> {
  // A fazenda tem 17 lotes: na placa simulada, cada quadro custa caro.
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm + 2000);
  await abrir(page);
  const codigo = await paraCodigo(BRUTO as never);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), codigo);
  await abrir(page);
  // Nenhuma área nasce sozinha.
  expect((await estado(page)).campo?.setores ?? []).toEqual([]);
  // As áreas de quem já arrumou as suas.
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'arrumarSetores', em: Date.now() as never }));
}

async function abaCampo(page: Page): Promise<void> {
  await page.locator('#melhorar').click();
  await page.locator('[role="tab"][data-aba="campo"]').click();
}

test('a fazenda dele, arrumada, avisa quem está parado e resolve num toque', async ({ page }) => {
  await fazendaDele(page);
  const antes = await estado(page);
  expect(antes.campo!.setores.length).toBeGreaterThan(2);
  await expect(page.locator('#tutorial')).toBeHidden();
  await expect(page.locator('#sem-servico')).toContainText('2 ajudantes sem serviço');
  await foto(page, '1-abriu');
  await page.locator('#resolver').click();
  await expect(page.locator('#sem-servico')).toBeHidden();
  expect((await estado(page)).gente!.ajudantes.filter((a) => a.funcao === null)).toHaveLength(0);
});

test('de longe os setores aparecem e o toque abre o painel com o gargalo', async ({ page }) => {
  await fazendaDele(page);
  await abaCampo(page);
  await foto(page, '2-aba-campo');
  await page.locator('[data-campo="longe"]').click();
  await foto(page, '3-de-longe');
  await page.locator('#melhorar').click();
  await page.locator('[role="tab"][data-aba="campo"]').click();
  await page.locator('[data-campo="setor-2"]').click();
  await expect(page.locator('#gargalo')).not.toBeEmpty();
  await foto(page, '4-setor');
});

test('a estrada mostra o ganho antes de confirmar', async ({ page }) => {
  await fazendaDele(page);
  await abaCampo(page);
  await page.locator('[data-campo="estrada"]').click();
  // Um quadrado de um lote plantado, trazido para o meio de qualquer tela.
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 1, y: 0 }));
  await doisQuadros(page);
  const p = await ondeEsta(page, 17.5, 5.5);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#ganho')).toContainText('1 quadrados');
  await page.locator('#cancelar-desenho').click();
});

test('o trator anda na estrada e os bichos passam do limite', async ({ page }) => {
  await fazendaDele(page);
  // A estrada grande vem pronta, coluna a coluna.
  const feito = await page.evaluate(() => {
    const { jogo } = window.herdeiros;
    const em = Date.now() as never;
    const alvos: { x: number; y: number }[] = [];
    const lotes = Object.keys(jogo.estado.lotes).map((c) => c.split(',').map(Number) as [number, number]);
    const xs = lotes.map((l) => l[0]);
    const ys = lotes.map((l) => l[1]);
    for (let x = Math.min(...xs) * 12; x < (Math.max(...xs) + 1) * 12; x++) alvos.push({ x, y: -1 });
    for (const lx of new Set(xs)) for (let y = Math.min(...ys) * 12; y < (Math.max(...ys) + 1) * 12; y++) alvos.push({ x: lx * 12 + 6, y });
    jogo.executar({ tipo: 'abrirEstrada', em, alvos });
    jogo.executar({ tipo: 'comprarTrator', em });
    jogo.executar({ tipo: 'comprarCarreta', em });
    jogo.executar({ tipo: 'melhorarLugar', em, lugar: 'curral' });
    jogo.executar({ tipo: 'melhorarEsterqueira', em });
    // Vaca além do limite antigo: enche o curral até a regra recusar.
    for (let i = 0; i < 20 && !jogo.executar({ tipo: 'comprarBicho', em, bicho: 'vaca' }).some((x) => x.tipo === 'recusou'); i++);
    const situacao = window.herdeiros.regras.situacaoDoCampo(jogo.estado)!;
    // Cultura rápida primeiro: na cana, meia hora passa sem nada para o trator fazer.
    const rapida = (c: string) => Number(['alface', 'tomate', 'feijao', 'batata'].includes(c));
    for (const s of [...jogo.estado.campo!.setores].sort((a, b) => rapida(b.cultura) - rapida(a.cultura))) {
      if (jogo.executar({ tipo: 'ajudanteNoSetor', em, setor: s.id, funcao: 'trator', muda: 1 }).some((e) => e.tipo === 'recusou')) {
        jogo.executar({ tipo: 'ajudanteNoSetor', em, setor: s.id, funcao: 'colher', muda: -1 });
        jogo.executar({ tipo: 'ajudanteNoSetor', em, setor: s.id, funcao: 'trator', muda: 1 });
      }
      if (jogo.estado.gente!.ajudantes.some((a) => a.funcao === 'trator')) return { trator: s.id, temEstrada: situacao.temEstrada };
    }
    return { trator: 0, temEstrada: situacao.temEstrada };
  });
  expect(feito.temEstrada).toBe(true);
  const e = await estado(page);
  expect(e.campo!.tratores).toHaveLength(1);
  expect(e.campo!.carreta).toBe(0);
  expect(e.gente!.ajudantes.filter((a) => a.funcao === 'trator')).toHaveLength(1);
  if (e.bichos!.lugares.curral) expect(e.bichos!.vacas.length).toBeGreaterThan(4);
  // Meia hora depois, o trator fez serviço.
  await page.clock.setFixedTime(BRUTO.salvoEm + 1_800_000);
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'passarTempo', em: Date.now() as never }));
  expect((await estado(page)).gente!.ajudantes.find((a) => a.funcao === 'trator')!.feito).toBeGreaterThan(e.gente!.ajudantes.find((a) => a.funcao === 'trator')!.feito);
  const resumo = page.getByRole('button', { name: 'Que bom' });
  if (await resumo.isVisible()) await resumo.click();
  await doisQuadros(page);
  await foto(page, '5-estrada');
  await page.locator('#melhorar').click();
  await page.locator('[role="tab"][data-aba="bichos"]').click();
  await foto(page, '6-bichos');
});

test('pintar um setor novo e plantar uma árvore com o dedo', async ({ page }) => {
  await fazendaDele(page);
  await abaCampo(page);
  await page.locator('[data-campo="novo-pomar"]').click();
  const p = await ondeEsta(page, 3, 3);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#ganho')).toContainText('1 pedaço');
  await page.locator('#pronto-desenho').click();
  await expect(page.locator('#painel')).toContainText('Pomar');
  await foto(page, '7-pomar');
});

test('fazenda nova: a aba Campo só aparece quando há o que mandar, e com nove lotes há estrada, trator e curral maior', async ({ page }) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm);
  await abrir(page);
  await page.locator('#melhorar').click();
  await expect(page.locator('[role="tab"][data-aba="campo"]')).toHaveCount(0);
  await comProgresso(page, { moedas: 1_000_000_000, casa: 3, quartos: [true, true, true, true] });
  const feito = await page.evaluate(() => {
    const { jogo } = window.herdeiros;
    const em = Date.now() as never;
    const recusou = (acao: Parameters<typeof jogo.executar>[0]) => jogo.executar(acao).some((x) => x.tipo === 'recusou');
    jogo.executar({ tipo: 'limpar', em, alvos: [{ x: 0, y: 0 }] });
    for (const lote of [{ x: -1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: -1, y: 1 }, { x: 1, y: -1 }, { x: 2, y: 0 }, { x: 0, y: 2 }]) if (Object.keys(jogo.estado.lotes).length < 9) jogo.executar({ tipo: 'comprarLote', em, lote });
    jogo.executar({ tipo: 'melhorarAlojamento', em });
    jogo.executar({ tipo: 'contratar', em });
    jogo.executar({ tipo: 'criarSetor', em, setor: 'horta', quartos: ['1,0:0', '1,0:2'] });
    const alvos = Array.from({ length: 24 }, (_, x) => ({ x, y: -1 })).concat(Array.from({ length: 12 }, (_, y) => ({ x: 18, y })));
    const semEstrada = recusou({ tipo: 'abrirEstrada', em, alvos });
    const semTrator = recusou({ tipo: 'comprarTrator', em });
    const semMotorista = recusou({ tipo: 'ajudanteNoSetor', em, setor: jogo.estado.campo!.setores[0]!.id, funcao: 'trator', muda: 1 });
    return { lotes: Object.keys(jogo.estado.lotes).length, semEstrada, semTrator, semMotorista };
  });
  expect(feito).toEqual({ lotes: 9, semEstrada: false, semTrator: false, semMotorista: false });
  await page.locator('#melhorar').click();
  await page.locator('[role="tab"][data-aba="campo"]').click();
  await foto(page, '8-nova');
});

test.describe('aparelho que já tinha aberto o jogo', () => {
  test.use({ comNovidades: true, comTutorial: true });

  test('trazida a fazenda dele pelo código, nada do começo aparece', async ({ page }) => {
    test.setTimeout(150_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.setFixedTime(BRUTO.salvoEm + 2000);
    await abrir(page);
    await expect(page.locator('#tutorial')).toBeVisible();
    // Quem já tinha mexido um pouco: passo do tutorial, uma dica e uma novidade guardados.
    await page.evaluate(() => {
      localStorage.setItem('herdeiros.tutorial', '4');
      localStorage.setItem('herdeiros.dicas', 'tocar');
      localStorage.setItem('herdeiros.novidades', 'preco');
    });
    await page.locator('#abrir-menu').click();
    await page.locator('#trazer-copia').click();
    await page.getByLabel('Cole o código aqui').fill(await paraCodigo(BRUTO as never));
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Trocar a minha fazenda' }).click()]);
    await page.waitForFunction(() => window.herdeiros?.mundo.lotesDesenhados > 0);
    expect(Object.keys((await estado(page)).lotes).length).toBeGreaterThan(9);
    // Só o convite das lições, que são novas para ela, e uma de cada vez.
    await expect(page.locator('#licao')).toContainText('a pausa serve para organizar');
    await expect(page.locator('#novidade')).toBeHidden();
    await expect(page.locator('#tutorial')).toBeHidden();
    await page.locator('#licao-depois').click();
    await expect(page.locator('#licao')).toBeHidden();
    await expect(page.locator('#tutorial')).toBeHidden();
    await expect(page.locator('#recado')).toBeHidden();
    const guardadas = await page.evaluate(() => (localStorage.getItem('herdeiros.novidades') ?? '').split(','));
    expect(guardadas).toEqual(expect.arrayContaining(['quadro', 'licenca', 'semente-nova']));
    await foto(page, '9-trazida');
  });
});
