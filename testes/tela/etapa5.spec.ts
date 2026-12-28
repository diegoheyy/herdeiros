import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Estado } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, doisQuadros, expect, ondeEsta, test } from './apoio';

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
}

async function abaCampo(page: Page): Promise<void> {
  await page.locator('#melhorar').click();
  await page.locator('[role="tab"][data-aba="campo"]').click();
}

test('a fazenda dele vira setores, avisa quem está parado e resolve num toque', async ({ page }) => {
  await fazendaDele(page);
  const antes = await estado(page);
  expect(antes.campo!.setores.length).toBeGreaterThan(5);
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

test('a estrada mostra o ganho antes, o trator anda nela e os bichos passam do limite', async ({ page }) => {
  await fazendaDele(page);
  await abaCampo(page);
  await page.locator('[data-campo="estrada"]').click();
  // O traçado por toques é testado abaixo; aqui a estrada grande vem pronta, coluna a coluna.
  const p = await ondeEsta(page, 14.5, 9.5);
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('#ganho')).toContainText('1 quadrados');
  await page.locator('#cancelar-desenho').click();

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
    const situacao = window.herdeiros.regras.situacaoDoCampo(jogo.estado)!;
    for (const s of jogo.estado.campo!.setores) {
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
