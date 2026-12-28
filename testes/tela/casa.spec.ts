import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { LOTE_DA_SEDE } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, comProgresso, doisQuadros, expect, test } from './apoio';

// A casa que cresce: passos curtos, nos quatro tamanhos, com o relógio do jogo parado.
const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(1500); // a folha da sede grande baixa quando a fazenda usa
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const casa = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.casa);

async function naSede(page: Page): Promise<void> {
  await page.evaluate((lote) => window.herdeiros.mundo.irPara(lote), LOTE_DA_SEDE);
  await doisQuadros(page);
}

test('do sobrado em diante o painel diz o que vem, e a obra acontece', async ({ page }) => {
  await abrir(page);
  await comProgresso(page, { casa: 3, moedas: 200_000, quartos: [true, true, true, true] });
  await page.clock.setFixedTime(Date.now());
  await naSede(page);

  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Casa/ }).click();
  const painel = page.locator('#painel');
  await expect(painel).toContainText('4º pedido');
  await foto(page, 'painel-sobrado');
  await painel.getByRole('button', { name: /Aumentar a casa/ }).click();
  await expect.poll(() => casa(page)).toBe(4);
  await expect(painel).toBeHidden(); // fecha para a obra aparecer
  await foto(page, 'obra-sobrado');
  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Casa/ }).click();
  await expect(painel).toContainText('caminhão');
});

test('a fazenda com a casa bem grande abre, com os ajudantes parados descansando', async ({ page }) => {
  await abrir(page);
  const antes = Date.now() - 3_600_000;
  const ajudante = { funcao: 'colher', cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: antes, cursor: 0, feito: 0, contratadoEm: antes };
  // Aqui o relógio corre: parado, a foto sai antes de a folha do descanso ser desenhada.
  await page.emulateMedia({ reducedMotion: 'reduce' }); // ninguém anda: quem está à toa já aparece no canto
  await comProgresso(page, { casa: 8, moedas: 5000, quartos: [true, true, true, true], gente: { ajudantes: Array(8).fill(ajudante), alojamento: 2 } });
  await naSede(page);
  expect(await casa(page)).toBe(8);
  await page.waitForTimeout(5000);
  await foto(page, 'casa-8-descanso');
});

test('no painel do ajudante os nomes das funções cabem no botão', async ({ page }) => {
  await abrir(page);
  const antes = Date.now() - 3_600_000;
  const ajudante = { funcao: null, cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: antes, cursor: 0, feito: 0, contratadoEm: antes };
  await comProgresso(page, { casa: 3, moedas: 5000, quartos: [true, true, true, true], gente: { ajudantes: [ajudante], alojamento: 0 } });
  await page.locator('#melhorar').click();
  await page.getByRole('tab', { name: /^Gente/ }).click();
  await page.locator('#painel').getByRole('button', { name: 'Ver', exact: true }).first().click();
  await expect(page.locator('[data-escolha="galinhas"]')).toBeVisible();
  const sobra = await page.locator('[data-escolha]').evaluateAll((botoes) => botoes.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent));
  expect(sobra).toEqual([]);
});

test('fazenda nova já tem o quintal inteiro, e tocar nele é tocar em casa, não em lote à venda', async ({ page }) => {
  await abrir(page);
  await comProgresso(page, { quartos: [true, true, true, true], casa: 3, moedas: 50 });
  await page.clock.setFixedTime(Date.now());
  // O pátio das máquinas, no chão do lote (1, -1), que ainda não é dele.
  const em = { x: 14, y: -5 };
  await page.evaluate((q) => window.herdeiros.mundo.irAteQuadrado(q), em);
  await doisQuadros(page);
  const p = await page.evaluate((q) => window.herdeiros.mundo.pontoNaTela(q), em);
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
  await doisQuadros(page);
  await expect(page.locator('#painel')).toBeHidden();
  expect(await page.evaluate(() => window.herdeiros.regras.eDoJogador(window.herdeiros.jogo.estado, { x: 14, y: -5 }))).toBe(false);
  await foto(page, 'quintal-novo');
});

test('a fazenda do Diego abre com a praça, recebe as moedas de volta, e casinha, fonte e rua passam pela obra', async ({ page }) => {
  test.slow(); // é a fazenda grande, com uma obra atrás da outra
  await abrir(page);
  const bruto = JSON.parse(readFileSync('testes/progressos/v10-exemplo.json', 'utf8')) as { salvoEm: number };
  const codigo = await paraCodigo(bruto);
  await page.clock.setFixedTime(bruto.salvoEm);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), codigo);
  await abrir(page);
  await naSede(page);
  const estado = () => page.evaluate(() => { const { moedas, sede, gente, casa } = window.herdeiros.jogo.estado; return { moedas, sede, alojamento: gente!.alojamento, casa }; });
  const antes = await estado();
  expect(antes.moedas).toBeGreaterThan(147_000); // já com um ou outro salário pago
  expect(antes.sede).toEqual({ quintal: [], predios: {} });
  await foto(page, 'praca');

  // Com dinheiro para tudo: a 16ª melhoria traz a sexta casinha, e a casa no nível 11, a fonte.
  await comProgresso(page, { moedas: 900_000_000 });
  await naSede(page);
  const fazer = (acao: object) => page.evaluate((a) => window.herdeiros.jogo.executar({ em: Date.now(), ...a } as never).map((e) => e.tipo), acao);
  expect(await fazer({ tipo: 'melhorarAlojamento' })).toContain('melhorouAlojamento');
  expect(await fazer({ tipo: 'melhorarCasa' })).toContain('melhorouCasa');
  await page.waitForTimeout(1500);
  await foto(page, 'praca-obra');
  // Uma rua que encosta no quintal abre a cerca; o alojamento sai e volta.
  expect(await fazer({ tipo: 'abrirEstrada', alvos: [{ x: 18, y: -12 }, { x: 19, y: -12 }] })).toContain('abriuEstrada');
  expect(await fazer({ tipo: 'mudarPredio', predio: 'alojamento', canto: { x: 20, y: -8 } })).toContain('mudouPredio');
  await page.waitForTimeout(500);
  expect(await fazer({ tipo: 'mudarPredio', predio: 'alojamento', canto: null })).toContain('mudouPredio');
  await page.waitForTimeout(3500); // as obras terminam
  expect(await estado()).toMatchObject({ alojamento: 16, casa: 11, sede: { predios: {} } });
  await foto(page, 'praca-pronta');
});
