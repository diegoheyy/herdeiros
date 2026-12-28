import { abrir, comProgresso, expect, test } from './apoio';

// Trocar o nome do ajudante, com um nome comprido, e reabrir.
const FOTOS = process.env['FOTOS'];

test('o lápis troca o nome, que continua depois de reabrir e volta com o campo vazio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const agora = Date.now();
  const um = { funcao: null, cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: agora + 3_600_000, cursor: 0, feito: 0, contratadoEm: agora };
  await comProgresso(page, { casa: 3, moedas: 5000, gente: { ajudantes: [um], alojamento: 0 } });
  const abrirOAjudante = async () => {
    await page.locator('#melhorar').click();
    await page.getByRole('tab', { name: /^Gente/ }).click();
    await page.locator('[data-ajudante="0"]').click();
  };
  await abrirOAjudante();
  await expect(page.locator('#painel h2')).toHaveText('Zé');
  await page.locator('#trocar-nome').click();
  const campo = page.locator('#nome-novo');
  await expect(campo).toHaveValue('Zé');
  await expect(campo).toBeFocused();
  // O campo fica na metade de cima: o teclado do celular não chega nele.
  const caixa = (await page.locator('#renomear').boundingBox())!;
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(page.viewportSize()!.height / 2);
  await page.locator('#nome-sortear').click();
  await expect(campo).not.toHaveValue('Zé');
  // Letras que seriam atalho são só letras, e marcação é só texto.
  await campo.fill('');
  await campo.pressSequentially('<b>mvp</b> WWWWWWWW');
  await expect(campo).toHaveValue('<b>mvp</b> WWW');
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/renomear-${test.info().project.name}.png` });
  await page.locator('#nome-salvar').click();
  await expect(page.locator('#painel h2')).toHaveText('<b>mvp</b> WWW');
  await expect(page.locator('#pausado')).toBeHidden();
  expect(await page.locator('#painel').evaluate((p) => p.scrollWidth - p.clientWidth)).toBeLessThanOrEqual(1);
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/nome-comprido-${test.info().project.name}.png` });

  await page.evaluate(() => window.herdeiros.salvamento.salvarAgora());
  await abrir(page);
  await abrirOAjudante();
  await expect(page.locator('#painel h2')).toHaveText('<b>mvp</b> WWW');
  await page.locator('#trocar-nome').click();
  await campo.fill('   ');
  await page.locator('#nome-salvar').click();
  await expect(page.locator('#painel h2')).toHaveText('Zé');
  await page.locator('#desfazer').click();
  await expect(page.locator('#painel h2')).toHaveText('<b>mvp</b> WWW');
});
