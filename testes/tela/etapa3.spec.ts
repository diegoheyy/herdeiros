import type { Page } from '@playwright/test';
import { LOTE_DA_SEDE, type Ajudante } from '../../src/contratos';
import { abrir, arrastar, comProgresso, doisQuadros, expect, test } from './apoio';

// Passos curtos, nos quatro tamanhos: a fazenda já abre no ponto, sem esperar o tempo passar.
test.use({ comNovidades: true });

const FOTOS = process.env['FOTOS'];
const foto = async (page: Page, nome: string) => {
  if (!FOTOS) return;
  await page.waitForTimeout(400); // os painéis entram com uma animação
  await page.screenshot({ path: `${FOTOS}/${nome}-${test.info().project.name}.png` });
};
const gente = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado.gente);

const UMA_HORA = 3_600_000;

/** Quem foi contratado há uma hora e já chegou. */
function ajudante(mais: Partial<Ajudante> = {}): object {
  const antes = Date.now() - UMA_HORA;
  return { funcao: null, cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: antes, cursor: 0, feito: 0, contratadoEm: antes - UMA_HORA, ...mais };
}

/** Casinha, moedas e o primeiro lote inteiro, com a câmera na casa. Com menos movimento, ninguém anda. */
async function comCasinha(page: Page, mais: object = {}): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await comProgresso(page, { casa: 2, moedas: 1500, quartos: [true, true, true, true], ...mais });
  await naSede(page);
}

async function naSede(page: Page): Promise<void> {
  await page.evaluate((lote) => window.herdeiros.mundo.irPara(lote), LOTE_DA_SEDE);
  await doisQuadros(page);
}

test('contratar pela casa, com a mãozinha mostrando o caminho', async ({ page }) => {
  await comCasinha(page);
  await expect(page.locator('#novidade')).toContainText('contrate um ajudante');
  const casa = await page.evaluate(() => window.herdeiros.mundo.sedeNaTela('casa'));
  await page.mouse.click(casa.x, casa.y);
  await page.getByRole('button', { name: /^Contratar ajudante/ }).click();
  expect((await gente(page))?.ajudantes).toHaveLength(1);
  await expect(page.locator('#novidade')).toContainText('escolha o serviço');
});

test('tocar no ajudante dá serviço, e a área se pinta com o dedo e se desfaz', async ({ page, hasTouch }) => {
  await comCasinha(page, { gente: { ajudantes: [ajudante()], alojamento: 0 } });
  // O desenho dele chega um pouco depois do mapa: toca até pegar.
  await expect(async () => {
    const quem = await page.evaluate(() => window.herdeiros.mundo.ajudanteNaTela(0));
    await page.mouse.click(quem.x, quem.y);
    await expect(page.locator('#painel h2')).toHaveText('Zé', { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await page.locator('[data-escolha="limpar"]').click();
  await expect(page.locator('[data-escolha="limpar"]')).toHaveAttribute('aria-pressed', 'true');
  await foto(page, 'ajudante-painel');

  await page.locator('#pintar-area').click();
  await expect(page.locator('#pintura')).toBeVisible();
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 0 }));
  await doisQuadros(page);
  const meio = await page.evaluate(() => window.herdeiros.mundo.pontoNaTela({ x: 3, y: 3 }));
  await arrastar(page, hasTouch, meio, { x: meio.x + 12, y: meio.y + 4 }, 3);
  await expect.poll(async () => (await gente(page))!.ajudantes[0]!.area.length).toBeGreaterThan(0);
  await foto(page, 'area-pintada');

  // Pintar errado se desfaz.
  await page.locator('#desfazer').click();
  await expect.poll(async () => (await gente(page))!.ajudantes[0]!.area.length).toBe(0);
  await page.locator('#pintura-pronta').click();
  await expect(page.locator('#pintura')).toBeHidden();
});

test('o lote roda com o jogo fechado, e a volta tem resumo', async ({ page }) => {
  const fechado = { ultimaHora: Date.now() - UMA_HORA, ajuste: 0 };
  await comCasinha(page, { relogio: fechado, gente: { ajudantes: [ajudante({ funcao: 'limpar' })], alojamento: 0 } });
  await expect(page.locator('#resumo')).toContainText('Zé');
  const limpos = await page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados.filter((q) => q.chao === 'preparado').length);
  expect(limpos).toBeGreaterThan(100);
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 0 }));
  await doisQuadros(page);
  await foto(page, 'lote-sozinho');
  await page.locator('#resumo-ok').click();
  await expect(page.locator('#resumo')).toBeHidden();
});

test('o salário se vê trabalhando, e a falta dele avisa e leva até o ajudante', async ({ page }) => {
  const agora = () => ajudante({ funcao: 'limpar', terminaEm: Date.now() as Ajudante['terminaEm'] });
  await comCasinha(page, { gente: { ajudantes: [agora(), agora()], alojamento: 1 } });
  await expect(page.locator('#gasto')).toHaveText('salário 12/min');

  await comProgresso(page, { moedas: 0, gente: { ajudantes: [ajudante({ funcao: 'limpar' }), ajudante({ funcao: 'colher' })], alojamento: 1 } });
  await naSede(page);
  const aviso = page.locator('#recado');
  await expect(aviso).toContainText('Seus ajudantes pararam: faltam moedas');
  await expect(page.locator('#gasto')).toBeHidden();
  await foto(page, 'sem-salario');

  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 3, y: 3 }));
  await doisQuadros(page);
  await aviso.click();
  await expect
    .poll(async () => {
      const p = await page.evaluate(() => window.herdeiros.mundo.ajudanteNaTela(0));
      const tela = page.viewportSize()!;
      return p.x > 0 && p.x < tela.width && p.y > 0 && p.y < tela.height;
    })
    .toBe(true);
  await doisQuadros(page);
  // Como acima: o toque só pega depois que o desenho dele chega.
  await expect(async () => {
    const quem = await page.evaluate(() => window.herdeiros.mundo.ajudanteNaTela(0));
    await page.mouse.click(quem.x, quem.y);
    await expect(page.locator('#painel .sem-salario')).toContainText('faltam moedas para o salário', { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await expect(page.locator('#painel .salario')).toContainText('6 moedas por minuto');
});

test('quem volta sabe que pararam por falta de moedas, e a área aparece com o painel', async ({ page }) => {
  const fechado = { ultimaHora: Date.now() - UMA_HORA, ajuste: 0 };
  const areas = [ajudante({ funcao: 'limpar', area: ['0,0:0', '0,0:1', '0,0:2'] }), ajudante({ funcao: 'limpar', area: ['0,0:1', '0,0:3'] })];
  await comCasinha(page, { moedas: 2, relogio: fechado, gente: { ajudantes: areas, alojamento: 1 } });
  await expect(page.locator('#resumo')).toContainText('pararam por falta de moedas há');
  await page.locator('#resumo-ok').click();
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 0 }));
  await doisQuadros(page);
  await foto(page, 'area-nenhuma');
  await page.evaluate(() => window.herdeiros.mundo.mostrarArea(0));
  await doisQuadros(page);
  await foto(page, 'area-de-um');
  await page.evaluate(() => window.herdeiros.mundo.pintar({ ajudante: 1, aoPassar: () => {} }));
  await doisQuadros(page);
  await foto(page, 'area-pintando');
});
