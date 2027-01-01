import type { Page } from '@playwright/test';
import { abrir, abrirInteira, arrastar, comProgresso, expect, ondeEsta, test, tocar, naLoja } from './apoio';

const executar = (page: Page, acao: object) =>
  page.evaluate((a) => void window.herdeiros.jogo.executar({ em: Date.now(), ...a } as never), acao);
/** Como `executar`, mas é um gesto do jogador: dá para desfazer. */
const gestoDe = (page: Page, acao: object) =>
  page.evaluate((a) => {
    window.herdeiros.jogo.comecarGesto();
    window.herdeiros.jogo.executar({ em: Date.now(), ...a } as never);
  }, acao);
const quadrados = (n: number) => Array.from({ length: n }, (_, i) => ({ x: i % 12, y: Math.floor(i / 12) }));
const estado = (page: Page) => page.evaluate(() => window.herdeiros.jogo.estado);

async function tocarNoMapa(page: Page, hasTouch: boolean, x: number, y: number): Promise<void> {
  const p = await ondeEsta(page, x, y);
  if (hasTouch) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
}

/** Um quadrado do lote pedido que esteja à vista e livre de botões. */
function quadradoLivre(page: Page, lote: { x: number; y: number }): Promise<{ x: number; y: number }> {
  return page.evaluate((lote) => {
    for (let i = 0; i < 144; i++) {
      const q = { x: lote.x * 12 + (i % 12), y: lote.y * 12 + Math.floor(i / 12) };
      const p = window.herdeiros.mundo.pontoNaTela(q);
      const perto = [[0, 0], [-6, 0], [6, 0], [0, -6], [0, 6]].every(([a, b]) => document.elementFromPoint(p.x + a!, p.y + b!)?.tagName === 'CANVAS');
      if (perto) return q;
    }
    throw new Error('Nenhum quadrado deste lote está à vista');
  }, lote);
}

/** Problemas de arrumação na tela de agora: fora da borda, um sobre o outro, texto cortado, botão pequeno. */
function conferirArrumacao(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problemas: string[] = [];
    const visivel = (e: Element) => (e as HTMLElement).checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
    const nome = (e: Element) => e.id || e.getAttribute('aria-label') || e.className;
    const caixas = [...document.querySelectorAll('#moedas, #cesto, #abrir-menu, #recado, #versao-nova, .acao, #sementes, #ferramentas, #painel')].filter(visivel);
    const lugar = (e: Element) => e.getBoundingClientRect();
    for (const [i, a] of caixas.entries()) {
      const r = lugar(a);
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) problemas.push(`${nome(a)} sai da tela`);
      for (const b of caixas.slice(i + 1)) {
        const s = lugar(b);
        if (r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom) problemas.push(`${nome(a)} sobre ${nome(b)}`);
      }
    }
    for (const e of document.querySelectorAll<HTMLElement>('.tela button')) {
      if (!visivel(e)) continue;
      if (e.offsetWidth < 44 || e.offsetHeight < 44) problemas.push(`botão ${nome(e)} com ${e.offsetWidth}x${e.offsetHeight}`);
    }
    for (const e of document.querySelectorAll<HTMLElement>('.tela :is(b, span, strong, small, p, h2, button, .conta, .papel):not(.so-leitor, .trilho, .icone, .chave, dialog)')) {
      if (!visivel(e)) continue;
      const pai = e.closest('button, .papel')!.getBoundingClientRect();
      const r = lugar(e);
      if (r.left < pai.left - 0.5 || r.right > pai.right + 0.5) problemas.push(`"${e.textContent}" vaza de ${nome(e.closest('button, .papel')!)}`);
    }
    return problemas;
  });
}

// O som tem o seu teste. Aqui fica desligado: a máquina pode não ter placa de som.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('herdeiros.som', 'nao')));

// A letra muda de aparelho para aparelho. A larga imita quem trocou a letra do celular.
for (const [qual, letra] of [['a letra do jogo', ''], ['uma letra larga', 'Verdana, "DejaVu Sans"']] as const)
test(`nada se sobrepõe, sai da tela ou corta, nem com 9 algarismos, com ${qual}`, async ({ page, viewport }) => {
  if (letra) {
    await page.addInitScript((l) => {
      const estilo = new CSSStyleSheet();
      estilo.replaceSync(`.tela, .tela * { font-family: ${l} !important }`);
      document.adoptedStyleSheets = [estilo];
    }, letra);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' }); // mede tudo já no lugar, e não chegando
  await abrir(page);
  expect(await conferirArrumacao(page), 'começo').toEqual([]);

  await comProgresso(page, { moedas: 987_654_321, cesto: { milho: 267 }, sementes: { alface: 3 }, melhorias: { mao: 1, cesto: 12, regador: 4 } });
  await expect(page.locator('#moedas')).toHaveText('987.654.321');
  await expect(page.locator('#cesto')).toHaveText('267/267');
  expect(await page.locator('#moedas').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), 'legível').toBeGreaterThanOrEqual(12);
  await page.evaluate(() => (document.getElementById('versao-nova')!.hidden = false));
  await gestoDe(page, { tipo: 'limpar', alvos: quadrados(1) });
  await expect(page.locator('#desfazer')).toBeVisible();
  await page.locator('[data-ferramenta=semente]').click();
  expect(await conferirArrumacao(page), 'sementes abertas').toEqual([]);

  if (viewport!.height > viewport!.width) {
    // Ao alcance do polegar: tudo que se usa jogando fica na metade de baixo.
    for (const botao of await page.locator('.baixo button').all()) {
      if (await botao.isVisible()) expect((await botao.boundingBox())!.y).toBeGreaterThan(viewport!.height / 2);
    }
  }

  await page.locator('#melhorar').click();
  await expect(page.locator('#desfazer')).toBeVisible();
  expect(await conferirArrumacao(page), 'melhorias').toEqual([]);
  await page.locator('#painel .fechar').click();
  await expect(page.locator('#painel')).toHaveCount(0);

  for (const abre of [null, '#guardar-copia', '#trazer-copia', '#instalar', '#recomecar']) {
    await page.locator('#abrir-menu').click();
    if (abre) await page.locator(abre).click();
    expect(await conferirArrumacao(page), `menu ${abre ?? 'inicial'}`).toEqual([]);
    const { largura, conteudo } = await page.locator('#menu').evaluate((m) => ({ largura: m.clientWidth, conteudo: m.scrollWidth }));
    expect(conteudo).toBeLessThanOrEqual(largura);
    await page.locator('#menu').getByRole('button', { name: 'Fechar' }).click();
  }
});

test('o dedo entre os botões chega ao mapa, e no botão não', async ({ page, viewport, hasTouch }) => {
  await abrir(page);
  // Vão entre "Melhorar" e "Vender": há camada da tela por cima, mas não botão.
  await executar(page, { tipo: 'limpar', alvos: quadrados(2) });
  const vao = await page.evaluate(() => {
    const m = document.getElementById('melhorar')!.getBoundingClientRect();
    return { x: m.right + 10, y: m.top + m.height / 2 };
  });
  const antes = await ondeEsta(page, 3, 4);
  await arrastar(page, hasTouch, vao, { x: vao.x + 50, y: vao.y - 40 });
  const depois = await ondeEsta(page, 3, 4);
  expect(depois.x - antes.x).toBeCloseTo(50, 3);
  expect(depois.y - antes.y).toBeCloseTo(-40, 3);

  const foice = (await page.locator('[data-ferramenta=foice]').boundingBox())!;
  await arrastar(page, hasTouch, { x: foice.x + 20, y: foice.y + 20 }, { x: viewport!.width / 2, y: viewport!.height / 2 });
  expect(await ondeEsta(page, 3, 4)).toEqual(depois);
});

test('o vão entre duas ferramentas não chega ao mapa', async ({ page }) => {
  await abrir(page);
  const vazou = await page.evaluate(() => {
    const barra = document.getElementById('ferramentas')!.getBoundingClientRect();
    const pontos: string[] = [];
    for (let x = barra.left + 8; x < barra.right - 8; x += 2) {
      for (let y = barra.top + 8; y < barra.bottom - 8; y += 2) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') pontos.push(`${x},${y}`);
    }
    return pontos;
  });
  expect(vazou).toEqual([]);
});

test('com a mão, o toque não mexe na terra, só diz o que é e com que ferramenta; a ferramenta vai para o mundo', async ({ page, hasTouch }) => {
  await abrirInteira(page);
  await page.evaluate(() => {
    const usadas: unknown[] = [];
    Object.assign(window, { usadas });
    const { mundo } = window.herdeiros;
    const usar = mundo.usar.bind(mundo);
    mundo.usar = (s) => (usadas.push(s), usar(s));
  });
  const { x, y } = await quadradoLivre(page, { x: 0, y: 0 });
  await expect(page.locator('#recado')).toHaveText('Pegue a foice e arraste no mato');
  const terra = () => page.evaluate((q) => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados[q.y * 12 + q.x]!, { x, y });
  /** Toca e confere que nada mudou, nem na terra nem nas moedas. */
  const soDiz = async (texto: string | RegExp) => {
    const antes = [await terra(), (await estado(page)).moedas];
    await tocarNoMapa(page, hasTouch, x, y);
    await expect(page.locator('#recado')).toHaveText(texto);
    expect([await terra(), (await estado(page)).moedas]).toEqual(antes);
  };
  await soDiz('Para limpar, pegue a Foice.');
  await executar(page, { tipo: 'limpar', alvos: [{ x, y }] });
  await soDiz('Terra limpa. Para preparar, pegue a Enxada.');
  await executar(page, { tipo: 'preparar', alvos: [{ x, y }] });
  await soDiz('Terra pronta. Para plantar, pegue a Semente.');
  await executar(page, { tipo: 'plantar', alvos: [{ x, y }], cultura: 'alface' });
  await soDiz(/^Alface: pronta em 1\d s$/);

  await page.locator('[data-ferramenta=semente]').click();
  await page.locator('[data-cultura=milho]').click();
  await expect(page.locator('#sementes')).toBeHidden();
  await page.locator('[data-ferramenta=foice]').click();
  await page.locator('[data-ferramenta=foice]').click(); // de novo: guarda
  expect(await page.evaluate(() => (window as unknown as { usadas: unknown[] }).usadas)).toEqual([
    { ferramenta: 'semente', cultura: 'alface' },
    { ferramenta: 'semente', cultura: 'milho' },
    { ferramenta: 'foice', cultura: 'milho' },
    { ferramenta: 'livre', cultura: 'milho' },
  ]);
});

test('vende o cesto pelo valor que o botão mostra', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#vender')).toBeHidden();
  await comProgresso(page, { cesto: { alface: 2, milho: 1 } });
  await expect(page.locator('#vender')).toContainText('+66');
  await page.locator('#vender').click();
  await expect(page.locator('#moedas b')).toHaveText('84', { timeout: 20_000 }); // a moeda vem na volta
  await expect(page.locator('#vender')).not.toContainText('+');
  expect((await estado(page)).cesto).toEqual({});
});

test('vendeu com a casa fora da tela: o botão diz que a caminhonete está na estrada, e o mapa não vai atrás dela', async ({ page }) => {
  await abrir(page);
  await comProgresso(page, { cesto: { alface: 2 } });
  const vender = page.locator('#vender');
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 3 }));
  const camera = () => page.evaluate(() => window.herdeiros.mundo.camera.centro);
  const antes = await camera();
  // A hora é do teste: numa máquina lenta, a viagem acabaria no meio dele.
  await page.evaluate(() => {
    const comeco = Date.now();
    Object.assign(window, { passou: 0 });
    Date.now = () => comeco + (window as unknown as { passou: number }).passou;
  });
  await vender.click();
  await expect(vender).toHaveText('Na estrada');
  await expect(page.locator('.flutua')).toHaveCount(0); // o "+12" flutua por cima de propósito
  expect(await conferirArrumacao(page)).toEqual([]);
  await vender.click();
  await expect(page.locator('#recado')).toContainText('A caminhonete foi vender e');
  expect((await estado(page)).moedas).toBe(18); // a moeda só vem na volta
  // Voltando para casa, é a caminhonete que se vê, e não o botão.
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: -1 }));
  await expect(vender).toBeHidden();
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: 3 }));
  expect(await camera()).toEqual(antes);
  await expect(vender).toHaveText('Na estrada');
  await page.evaluate(() => Object.assign(window, { passou: 8100 }));
  await expect(vender).toBeHidden({ timeout: 20_000 }); // chegou: a volta é avisada no relógio de verdade
  expect(await page.evaluate(() => window.herdeiros.mundo.caminhonete.naEstrada)).toBe(false);
  await expect.poll(async () => (await estado(page)).moedas, { timeout: 20_000 }).toBe(30);
});

test('vendeu, o aviso de cesto cheio some', async ({ page }) => {
  await abrir(page);
  const pronta = { tipo: 'colher', em: Date.now() + 60_000, alvos: quadrados(1) };
  await comProgresso(page, { cesto: { alface: 27 } });
  for (const tipo of ['limpar', 'preparar']) await executar(page, { tipo, alvos: quadrados(1) });
  await executar(page, { tipo: 'plantar', cultura: 'alface', alvos: quadrados(1) });
  await executar(page, pronta);
  // Escondido, o recado guarda o texto velho: o que conta é o que se vê.
  const aviso = page.locator('#recado').filter({ hasText: 'Cesto cheio', visible: true });
  await expect(aviso).toHaveCount(1);
  await page.locator('#vender').click();
  // Bem antes dos 4 s em que ele sumiria sozinho.
  await expect(aviso).toHaveCount(0, { timeout: 2000 });
});

test('desfazer: volta a venda e a compra, some no fim e não deixa o toque apressado cair no mapa', async ({ page, hasTouch }) => {
  await abrirInteira(page);
  await comProgresso(page, { moedas: 640, cesto: { alface: 2 } });
  const botao = page.locator('#desfazer');
  await expect(botao).toBeHidden();

  // "Na estrada" só se escreve com a caminhonete fora de vista e antes de ela voltar: olha para longe da
  // sede e para o relógio do jogo, para a máquina lenta não perder a viagem.
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: -4 }));
  await page.clock.setFixedTime(Date.now());
  await page.locator('#vender').click();
  await expect(page.locator('#vender')).toHaveText('Na estrada');
  await botao.click(); // a caminhonete volta com a carga
  await expect(page.locator('#moedas b')).toHaveText('640');
  await expect(page.locator('#cesto')).toHaveText('2/27');
  await expect(page.locator('#vender')).toBeVisible();
  await expect(botao).toBeHidden();

  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 1, y: 0 }));
  const vizinho = await quadradoLivre(page, { x: 1, y: 0 });
  await tocarNoMapa(page, hasTouch, vizinho.x, vizinho.y);
  await page.locator('#painel .preco').click();
  await expect(page.locator('#recado')).toContainText('O lote é seu');
  const caixa = (await botao.boundingBox())!;
  const meio = { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
  const tocarAli = () => (hasTouch ? page.touchscreen.tap(meio.x, meio.y) : page.mouse.click(meio.x, meio.y));
  await tocarAli();
  await tocarAli(); // de novo, sem ver que acabou: no mapa, abriria a compra do lote que está ali embaixo
  await expect(page.locator('#painel')).toHaveCount(0);
  await expect(page.locator('#recado').filter({ hasText: 'O lote é seu', visible: true })).toHaveCount(0);
  const { moedas, lotes } = await estado(page);
  expect({ moedas, lotes: Object.keys(lotes) }).toEqual({ moedas: 640, lotes: ['0,0'] });
  expect(lotes['0,0']!.quadrados.every((q) => q.chao === 'mato')).toBe(true);
});

test('desfazer com o painel aberto não tira os preços do lugar, e o que voltou é o que fica salvo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // mede o painel já no lugar
  await abrir(page);
  await comProgresso(page, { moedas: 640 });
  await page.locator('#melhorar').click();
  const compra = page.getByRole('button', { name: /^Comprar cesto maior/ });
  const antes = await compra.boundingBox();
  await compra.click();
  await expect(page.locator('#cesto')).toHaveText('0/47');
  await expect(page.locator('#desfazer')).toBeVisible();
  expect(await compra.boundingBox()).toEqual(antes);
  await page.locator('#desfazer').click();
  await expect(page.locator('#cesto')).toHaveText('0/27');
  await expect(page.locator('#moedas b')).toHaveText('640');
  await page.evaluate(() => window.herdeiros.salvamento.salvarAgora());
  await abrir(page);
  await expect(page.locator('#cesto')).toHaveText('0/27');
  await expect(page.locator('#moedas b')).toHaveText('640');
  await expect(page.locator('#desfazer')).toBeHidden(); // a lista acaba ao fechar
});

test('compra lote e melhoria sem sair do mapa, e diz quanto falta', async ({ page, hasTouch }) => {
  await abrirInteira(page);
  const vizinho = await quadradoLivre(page, { x: 1, y: 0 });
  await tocarNoMapa(page, hasTouch, vizinho.x, vizinho.y);
  const painel = page.locator('#painel');
  await expect(painel).toContainText('Mais 144 quadrados');
  await expect(painel).toContainText('faltam 562');
  await painel.locator('.preco').click({ force: true }); // responde mesmo sem moeda
  await expect(page.locator('#recado')).toHaveText('Faltam 562 moedas');
  expect((await estado(page)).moedas).toBe(18);

  // Tocar no mapa fecha o painel e não mexe na horta.
  const meu = await quadradoLivre(page, { x: 0, y: 0 });
  await tocarNoMapa(page, hasTouch, meu.x, meu.y);
  await expect(painel).toHaveCount(0);
  expect((await estado(page)).lotes['0,0']!.quadrados.every((q) => q.chao === 'mato')).toBe(true);

  await comProgresso(page, { moedas: 640 });
  await tocarNoMapa(page, hasTouch, vizinho.x, vizinho.y);
  await painel.locator('.preco').click();
  await expect(painel).toHaveCount(0);
  await expect(page.locator('#recado')).toContainText('O lote é seu');
  await expect(page.locator('#moedas')).toHaveText('60');

  await naLoja(page, 'ferramentas');
  await painel.getByRole('button', { name: /^Comprar cesto maior/ }).click();
  await expect(page.locator('#cesto')).toHaveText('0/47');
  await expect(painel).toContainText('Cesto maior · nível 1');
  const { moedas, melhorias, lotes } = await estado(page);
  expect({ moedas, cesto: melhorias.cesto, dono: lotes['1,0']!.dono }).toEqual({ moedas: 20, cesto: 1, dono: true });
});

test('um toque só no mapa nunca aperta o botão que abriu debaixo do dedo', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'só o toque manda um clique depois de soltar o dedo');
  await abrirInteira(page);
  await comProgresso(page, { moedas: 640 });
  // O clique atrasado do navegador cai no que estiver no ponto: aqui, o "comprar" do painel recém-aberto.
  await page.evaluate(() => {
    document.addEventListener('click', () => (document.body.dataset['cliques'] = 'sim'), true);
  });
  const vizinho = await quadradoLivre(page, { x: 1, y: 0 });
  await tocarNoMapa(page, hasTouch, vizinho.x, vizinho.y);
  await expect(page.locator('#painel')).toContainText('Mais 144 quadrados');
  await page.waitForTimeout(400); // tempo de sobra para o clique atrasado chegar
  expect(await page.evaluate(() => document.body.dataset['cliques'])).toBeUndefined();
  expect((await estado(page)).moedas).toBe(640);
});

test('logo depois de uma varrida rápida, no mapa ou saindo de um botão, o botão responde ao primeiro toque', async ({ page, viewport, hasTouch }) => {
  test.skip(!hasTouch, 'só o toque tem embalo');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const cdp = await page.context().newCDPSession(page);
  const cesto = page.locator('[data-ferramenta=cesto]');
  const { x, y, width, height } = (await cesto.boundingBox())!;
  const noMapa = { x: 60, y: viewport!.height * 0.45 };
  const melhorar = (await page.locator('#melhorar').boundingBox())!;
  const noBotao = { x: melhorar.x + 20, y: melhorar.y + 20 }; // na tela pequena, fica em cima da horta
  for (const [meio, apertado] of [[noMapa, 'true'], [noMapa, 'false'], [noBotao, 'true'], [noBotao, 'false']] as const) {
    await tocar(cdp, 'touchStart', [meio]);
    for (let i = 1; i <= 8; i++) await tocar(cdp, 'touchMove', [{ x: meio.x + i * 28, y: meio.y }]);
    await tocar(cdp, 'touchEnd', []);
    // Dedo de gente: encosta e solta 60 ms depois.
    await tocar(cdp, 'touchStart', [{ x: x + width / 2, y: y + height / 2 }]);
    await page.waitForTimeout(60);
    await tocar(cdp, 'touchEnd', []);
    await expect(cesto).toHaveAttribute('aria-pressed', apertado);
  }
});

test('guarda e traz a fazenda pelo menu, e código ruim não troca nada', async ({ page }) => {
  await abrir(page);
  await executar(page, { tipo: 'limpar', alvos: quadrados(3) });
  const antes = (await estado(page)).lotes;
  await page.locator('#abrir-menu').click();
  await page.locator('#guardar-copia').click();
  const codigo = await page.getByLabel('Código da fazenda').inputValue();
  expect(codigo).toMatch(/^HERDEIROS1\./);
  await page.getByRole('button', { name: 'Voltar' }).click();

  await executar(page, { tipo: 'limpar', alvos: quadrados(9) });
  await page.locator('#trazer-copia').click();
  const campo = page.getByLabel('Cole o código aqui');
  const trocar = page.getByRole('button', { name: 'Trocar a minha fazenda' });
  await trocar.click();
  await expect(page.locator('.erro')).toHaveText('Cole o código primeiro.');
  await campo.fill(codigo.slice(0, 60));
  await trocar.click();
  await expect(page.locator('.erro')).toContainText('incompleto');
  await campo.fill(codigo);
  await Promise.all([page.waitForEvent('load'), trocar.click()]);
  await page.waitForFunction(() => window.herdeiros?.mundo.lotesDesenhados > 0);
  expect((await estado(page)).lotes).toEqual(antes);
});

test('começar de novo pergunta duas vezes, e o segundo toque no mesmo lugar não apaga', async ({ page }) => {
  await abrir(page);
  await executar(page, { tipo: 'limpar', alvos: quadrados(5) });
  const { semente } = await estado(page);
  await page.locator('#abrir-menu').click();
  await page.locator('#recomecar').click();
  const primeiro = (await page.locator('#recomecar-1').boundingBox())!;
  await page.locator('#recomecar-1').click();
  const segundo = (await page.locator('#recomecar-2').boundingBox())!;
  const cruza = segundo.y < primeiro.y + primeiro.height && primeiro.y < segundo.y + segundo.height;
  expect(cruza, 'o "sim" não pode ficar onde estava o "quero"').toBe(false);
  await Promise.all([page.waitForEvent('load'), page.locator('#recomecar-2').click()]);
  await page.waitForFunction(() => window.herdeiros?.mundo.lotesDesenhados > 0);
  const nova = await estado(page);
  expect(nova.semente).not.toBe(semente);
  expect(nova.lotes['0,0']!.quadrados.every((q) => q.chao === 'mato')).toBe(true);
  await expect(page.locator('#recado')).toHaveText('Pegue a foice e arraste no mato'); // as dicas voltam
});

test('no computador, tudo pelo teclado', async ({ page, isMobile }) => {
  test.skip(isMobile, 'celular não tem teclado');
  await abrirInteira(page);
  const naMao = page.locator('.ferramenta[aria-pressed=true]');
  await page.keyboard.press('2');
  await expect(naMao).toHaveAttribute('data-ferramenta', 'foice');
  await page.keyboard.press('4');
  await page.keyboard.press('4');
  await expect(naMao).toHaveAttribute('data-ferramenta', 'semente');
  await expect(page.locator('.cartao[aria-pressed=true]')).toHaveAttribute('data-cultura', 'cenoura');
  await page.keyboard.press('m');
  await expect(page.locator('#painel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#painel')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(naMao).toHaveAttribute('data-ferramenta', 'livre');
  await page.keyboard.press('v');
  await expect(page.locator('#recado')).toHaveText('O cesto está vazio');
  await gestoDe(page, { tipo: 'limpar', alvos: quadrados(4) });
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await estado(page)).lotes['0,0']!.quadrados[3]!.chao).toBe('mato');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeVisible();
});

test('tela cheia: o menu entra, lembra a escolha e volta no primeiro toque', async ({ page }) => {
  await abrir(page);
  const cheia = () => page.evaluate(() => document.fullscreenElement !== null);
  await page.locator('#abrir-menu').click();
  await page.locator('#tela-cheia').click();
  await expect.poll(cheia).toBe(true);
  await abrir(page);
  expect(await cheia()).toBe(false);
  await page.locator('#abrir-menu').click();
  await expect.poll(cheia).toBe(true);
});
