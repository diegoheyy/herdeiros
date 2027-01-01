import type { Page } from '@playwright/test';
import type { Lote, Ponto, Quadrado, Selecao } from '../../src/contratos';
import { abrir, abrirInteira, descansar, diferenca, doisQuadros, expect, ondeEsta, test, tocar } from './apoio';

const usar = (page: Page, ferramenta: Selecao['ferramenta']) =>
  page.evaluate((ferramenta) => window.herdeiros.mundo.usar({ ferramenta, cultura: 'alface' }), ferramenta);
const camera = (page: Page) => page.evaluate(() => ({ ...window.herdeiros.mundo.camera }));
const limpos = (page: Page) =>
  page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados.filter((q) => q.chao === 'limpo').length);

/** Passa pelos pontos num gesto só, sem nenhum aviso no meio: é o arrasto rápido. */
async function gesto(page: Page, comDedo: boolean, pontos: Ponto[]): Promise<void> {
  if (comDedo) {
    const cdp = await page.context().newCDPSession(page);
    await tocar(cdp, 'touchStart', [pontos[0]!]);
    for (const p of pontos.slice(1)) await tocar(cdp, 'touchMove', [p]);
    await tocar(cdp, 'touchEnd', []);
    return;
  }
  await page.mouse.move(pontos[0]!.x, pontos[0]!.y);
  await page.mouse.down();
  for (const p of pontos.slice(1)) await page.mouse.move(p.x, p.y);
  await page.mouse.up();
}

/** Troca a fazenda inteira, para testar cenas que levariam horas de jogo. */
async function montarFazenda(page: Page, lado: number, cultura: 'milho' | null): Promise<void> {
  await page.evaluate(
    ([lado, cultura]) => {
      const { jogo, regras } = window.herdeiros;
      const agora = Date.now() + jogo.estado.relogio.ajuste;
      const quadrado = (cultura
        ? { chao: 'preparado', tralha: null, planta: { cultura, plantadaEm: agora - 1e9, regadaEm: null } }
        : { chao: 'limpo', tralha: null, planta: null }) as Quadrado;
      const lotes: Record<string, Lote> = {};
      for (let i = 0; i < lado * lado; i++) {
        const [x, y] = [i % lado, Math.floor(i / lado)];
        lotes[`${x},${y}`] = { x, y, dono: true, quadrados: Array.from({ length: 144 }, () => quadrado) };
      }
      const aplicar = regras.aplicar;
      regras.aplicar = (estado) => ({ estado: { ...estado, moedas: 1e6, lotes }, eventos: [] });
      jogo.executar({ tipo: 'comprarLote', em: Date.now(), lote: { x: 0, y: 0 } });
      regras.aplicar = aplicar;
    },
    [lado, cultura] as const,
  );
  await doisQuadros(page);
}

test('abre perto o bastante para o dedo, com a casa à vista, e fica parado', async ({ page, viewport }, info) => {
  await abrir(page);
  const antes = await camera(page);
  expect(antes.zoom * 128).toBeGreaterThanOrEqual(40); // cabe a horta de 6 x 6 e a caminhonete inteira
  const casa = await ondeEsta(page, 2, -4);
  expect(casa.x).toBeGreaterThan(0);
  expect(casa.x).toBeLessThan(viewport!.width);
  expect(casa.y).toBeGreaterThan(0);
  const horta = await ondeEsta(page, 5, 5);
  expect(horta.y).toBeLessThan(viewport!.height);
  await page.waitForTimeout(600);
  expect(await camera(page)).toEqual(antes);
  await info.attach('mundo', { body: await page.screenshot(), contentType: 'image/png' });
});

test('30 quadrados num gesto só, sem o mapa sair do lugar', async ({ page, viewport, hasTouch }) => {
  await abrirInteira(page);
  await usar(page, 'foice');
  const antes = await camera(page);
  // Vai e volta por fileiras do lote; só as pontas de cada fileira são avisadas.
  const cabe = (p: Ponto) => p.x > 8 && p.y > 8 && p.x < viewport!.width - 8 && p.y < viewport!.height - 8;
  const pontos: Ponto[] = [];
  let quadrados = 0;
  for (let y = 0; y < 12 && quadrados < 40; y++) {
    const fila: Ponto[] = [];
    for (let x = 0; x < 12; x++) {
      const p = await ondeEsta(page, x, y);
      if (cabe(p)) fila.push(p);
    }
    if (fila.length === 0) continue;
    quadrados += fila.length;
    if (y % 2) fila.reverse();
    pontos.push(fila[0]!, fila.at(-1)!);
  }
  expect(quadrados).toBeGreaterThanOrEqual(30);
  await gesto(page, hasTouch, pontos);
  expect(await limpos(page)).toBeGreaterThanOrEqual(30);
  expect(await camera(page)).toEqual(antes);
  await page.waitForTimeout(700); // os efeitos acabam sem reclamar no console
  expect(await camera(page)).toEqual(antes);
});

test('cada ferramenta faz a sua parte, do mato à colheita', async ({ page, hasTouch }) => {
  await abrirInteira(page);
  const caminho = [await ondeEsta(page, 4, 4), await ondeEsta(page, 6, 4)];
  const fila = () => page.evaluate(() => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados.slice(4 * 12 + 4, 4 * 12 + 7));
  await usar(page, 'foice');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).map((q) => q.chao)).toEqual(['limpo', 'limpo', 'limpo']);
  await usar(page, 'enxada');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).map((q) => q.chao)).toEqual(['preparado', 'preparado', 'preparado']);
  await usar(page, 'semente');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).map((q) => q.planta?.cultura)).toEqual(['alface', 'alface', 'alface']);
  await usar(page, 'regador');
  await gesto(page, hasTouch, caminho);
  expect((await fila()).every((q) => q.planta!.regadaEm !== null)).toBe(true);
  // A alface leva 18 s: adianta o relógio do aparelho.
  await page.evaluate(() => {
    const deVerdade = Date.now;
    Date.now = () => deVerdade() + 60_000;
  });
  await usar(page, 'cesto');
  await gesto(page, hasTouch, caminho);
  expect(await page.evaluate(() => window.herdeiros.jogo.estado.cesto)).toEqual({ alface: 3 });
});

/**
 * Joga o mapa: o dedo solta ainda em movimento. A hora de cada aviso vai escrita, de 16 em 16 ms, porque a placa
 * simulada é lenta e o teste não consegue mandar os avisos no ritmo de um dedo.
 */
async function jogar(page: Page, comDedo: boolean, de: Ponto, dx: number, passos = 8, semEsperar = false): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const comeco = Date.now();
  const mandar = (qual: 'Start' | 'Move' | 'End', i: number) => {
    const [x, y, timestamp] = [de.x + (dx * i) / passos, de.y, (comeco + i * 16) / 1000];
    if (comDedo) return cdp.send('Input.dispatchTouchEvent', { type: `touch${qual}`, touchPoints: qual === 'End' ? [] : [{ x, y, id: 0 }], timestamp });
    const type = ({ Start: 'mousePressed', Move: 'mouseMoved', End: 'mouseReleased' } as const)[qual];
    return cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: qual === 'End' ? 0 : 1, clickCount: 1, timestamp });
  };
  const mandados: Promise<unknown>[] = [];
  const mandarEsperando = async (qual: 'Start' | 'Move' | 'End', i: number) => {
    const mandado = mandar(qual, i);
    mandados.push(mandado);
    if (!semEsperar) await mandado;
  };
  await mandarEsperando('Start', 0);
  for (let i = 1; i <= passos; i++) await mandarEsperando('Move', i);
  await mandarEsperando('End', passos);
  await Promise.all(mandados);
}

test('solto em movimento, o mapa desliza um pouco e para; encostar o dedo para na hora', async ({ page, viewport, hasTouch }) => {
  await abrir(page);
  const onde = () => ondeEsta(page, 3, 4);
  const meio = { x: viewport!.width / 2 - 60, y: viewport!.height * 0.42 };
  const antes = await onde();
  await jogar(page, hasTouch, meio, 120);
  await expect.poll(async () => (await onde()).x - antes.x).toBeGreaterThan(121);
  await page.waitForTimeout(1200);
  const parado = await onde();
  expect(parado.x - antes.x).toBeLessThan(120 + 1.8 * 170 + 1);
  expect(parado.y).toBeCloseTo(antes.y, 3);
  await page.waitForTimeout(300);
  expect(await onde()).toEqual(parado); // parou de vez

  await jogar(page, hasTouch, meio, 120);
  // O segundo toque é num botão: também para. Dali em diante o mapa não anda mais nada.
  const [logo, depois] = await page.evaluate(async () => {
    const { mundo } = window.herdeiros;
    document.getElementById('melhorar')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77 }));
    const logo = mundo.pontoNaTela({ x: 3, y: 4 });
    await new Promise((ok) => setTimeout(ok, 400));
    return [logo, mundo.pontoNaTela({ x: 3, y: 4 })];
  });
  expect(depois).toEqual(logo);
});

test('com a tela travada, o arrasto que chega num aviso só também desliza', async ({ page, viewport, hasTouch }) => {
  await abrir(page);
  await page.evaluate(() => {
    const tela = document.querySelector('canvas')!;
    Object.assign(window, { avisos: 0 });
    tela.addEventListener('pointermove', () => (window as unknown as { avisos: number }).avisos++);
    // O dedo encosta e o aparelho engasga: quando volta, o arrasto inteiro já aconteceu.
    tela.addEventListener('pointerdown', () => { const fim = performance.now() + 500; while (performance.now() < fim); });
  });
  const antes = await ondeEsta(page, 3, 4);
  await jogar(page, hasTouch, { x: viewport!.width / 2 - 60, y: viewport!.height * 0.42 }, 120, 8, true);
  await page.waitForTimeout(1000);
  const andou = (await ondeEsta(page, 3, 4)).x - antes.x;
  console.log(`avisos: ${await page.evaluate(() => (window as unknown as { avisos: number }).avisos)}, andou ${andou.toFixed(0)} px`);
  expect(andou).toBeGreaterThan(160);
});

test('arrasto rápido que chega num passo só, sem nada no meio, também desliza', async ({ page, viewport, hasTouch }) => {
  await abrir(page);
  const antes = await ondeEsta(page, 3, 4);
  await jogar(page, hasTouch, { x: viewport!.width / 2 - 60, y: viewport!.height * 0.42 }, 60, 1);
  await page.waitForTimeout(1000);
  expect((await ondeEsta(page, 3, 4)).x - antes.x).toBeGreaterThan(100);
});

test('com menos movimento pedido, o mapa fica onde o dedo soltou', async ({ page, viewport, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const antes = await ondeEsta(page, 3, 4);
  await jogar(page, hasTouch, { x: viewport!.width / 2 - 60, y: viewport!.height * 0.42 }, 120);
  await page.waitForTimeout(300);
  expect((await ondeEsta(page, 3, 4)).x - antes.x).toBeCloseTo(120, 3);
});

test('o toque no mapa logo depois de jogar o mapa não se perde, e pega o quadrado que está debaixo do dedo', async ({ page, viewport, hasTouch }) => {
  test.skip(!hasTouch, 'o toque engolido é do navegador do celular');
  await abrir(page);
  await jogar(page, true, { x: viewport!.width / 2 + 30, y: viewport!.height * 0.42 }, -60);
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => {
    window.herdeiros.mundo.aoTocar(({ quadrado, naTela }) => {
      const p = window.herdeiros.mundo.pontoNaTela(quadrado);
      Object.assign(window, { longe: Math.hypot((p.x - naTela.x) / 2, p.y - naTela.y) / window.herdeiros.mundo.camera.zoom });
    });
  });
  await tocar(cdp, 'touchStart', [{ x: viewport!.width / 2, y: viewport!.height * 0.42 }]);
  await page.waitForTimeout(60);
  await tocar(cdp, 'touchEnd', []);
  // Do centro do quadrado até a ponta são 32 unidades do mundo.
  expect(await page.evaluate(() => (window as unknown as { longe?: number }).longe)).toBeLessThanOrEqual(32.01);
});

/** Mapa parado e sem os botões, para as fotos se compararem. */
async function paraFotografar(page: Page) {
  // Fotografar e comparar 1920x1080 sem placa de vídeo leva meio minuto, e o que se confere não muda numa tela menor.
  if (page.viewportSize()!.width > 1280) await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' }); // nada se mexe, nem as galinhas: dá para comparar as fotos
  await abrirInteira(page);
  // Os canteiros e as árvores do quintal baixam com o jogo já aberto, e o mapa os põe em até meio segundo.
  await page.waitForFunction(() => ['folha-10.webp', 'folha-15.webp'].every((f) => performance.getEntriesByType('resource').some((r) => r.name.includes(f) && (r as PerformanceResourceTiming).responseEnd > 0)));
  await page.waitForTimeout(2000);
  // O relógio do jogo parado: o anel de quanto falta andaria entre uma foto e outra.
  await page.clock.setFixedTime(Date.now());
  await page.addStyleTag({ content: '#tela { display: none !important }' });
  return async () => {
    await page.waitForTimeout(400);
    return page.screenshot();
  };
}

// A placa arredonda a cor um pouquinho diferente conforme a ordem do desenho: não se vê, e não conta.
const [IGUAL, MUDOU] = [0.00002, 0.002];

test('desfazer devolve a varrida inteira ao mapa, com a tralha', async ({ page, hasTouch }) => {
  // São cinco fotos do mapa inteiro sem placa de vídeo: no GitHub leva de 25 a 50 s (16 s num computador comum).
  test.setTimeout(150_000);
  const foto = await paraFotografar(page);
  await usar(page, 'foice');
  const caminho = [await ondeEsta(page, 3, 4), await ondeEsta(page, 7, 4)];
  const desfazer = () => page.evaluate(() => window.herdeiros.jogo.desfazer(Date.now()));
  await gesto(page, hasTouch, caminho); // a luva fica no fim do caminho
  expect(await limpos(page)).toBe(12); // cinco quadrados de caminho, com a foice de 2 x 2
  const feito = await foto();
  expect(await desfazer()).toBe(true);
  expect(await limpos(page)).toBe(0);
  const sujo = await foto();
  expect(await diferenca(page, sujo, feito)).toBeGreaterThan(MUDOU);
  expect(await desfazer()).toBe(false);

  await gesto(page, hasTouch, caminho);
  expect(await diferenca(page, await foto(), feito)).toBeLessThan(IGUAL);
  await desfazer();
  expect(await diferenca(page, await foto(), sujo)).toBeLessThan(IGUAL);
});

test('desfazer a compra tira o lote, e a placa e a cerca voltam', async ({ page }, info) => {
  const foto = await paraFotografar(page);
  const desfazer = () => page.evaluate(() => window.herdeiros.jogo.desfazer(Date.now()));
  const sujo = await foto();
  // Comprar refaz os lotes da tela, e desfazer também: a placa e a cerca velha voltam.
  await page.evaluate(() => {
    const { jogo, regras } = window.herdeiros;
    const aplicar = regras.aplicar;
    regras.aplicar = (estado, acao) => aplicar({ ...estado, moedas: 1000 }, acao);
    jogo.comecarGesto();
    jogo.executar({ tipo: 'comprarLote', em: Date.now(), lote: { x: 1, y: 0 } });
    regras.aplicar = aplicar;
  });
  const comprado = await foto();
  expect(await diferenca(page, comprado, sujo)).toBeGreaterThan(MUDOU);
  await desfazer();
  const devolvido = await foto();
  expect(await diferenca(page, devolvido, sujo)).toBeLessThan(IGUAL);
  await info.attach('desfeito', { body: devolvido, contentType: 'image/png' });
});

test('desfazer a venda chama a caminhonete de volta antes da hora, e desfazer outra coisa não', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => window.herdeiros.mundo.irPara({ x: 0, y: -1 }));
  const naEstrada = () => page.evaluate(() => window.herdeiros.mundo.caminhonete.naEstrada);
  const agir = (acao: object) =>
    page.evaluate((a) => {
      const { jogo, regras } = window.herdeiros;
      const aplicar = regras.aplicar;
      if ((a as { tipo: string }).tipo === 'vender') regras.aplicar = (estado, acao) => aplicar({ ...estado, cesto: { alface: 3 } }, acao);
      jogo.comecarGesto();
      jogo.executar({ em: Date.now(), ...a } as never);
      regras.aplicar = aplicar;
    }, acao);
  const desfazer = () => page.evaluate(() => window.herdeiros.jogo.desfazer(Date.now()));
  // A partir daqui, a hora é do teste: a placa simulada é lenta demais para contar com a de verdade.
  await page.evaluate(() => {
    const comeco = Date.now();
    Object.assign(window, { passou: 0 });
    Date.now = () => comeco + (window as unknown as { passou: number }).passou;
  });
  const aos = async (ms: number) => {
    await page.evaluate((ms) => Object.assign(window, { passou: ms }), ms);
    await doisQuadros(page);
  };
  await agir({ tipo: 'vender' });
  expect(await naEstrada()).toBe(true);
  await agir({ tipo: 'limpar', alvos: [{ x: 1, y: 1 }] });
  await aos(1500);
  await desfazer(); // só a limpeza
  await aos(4000);
  expect(await naEstrada()).toBe(true);
  await aos(9000);
  await agir({ tipo: 'passarTempo' }); // a moeda da volta, que encerra a viagem
  expect(await naEstrada()).toBe(false);

  await agir({ tipo: 'vender' });
  await aos(9000 + 1200);
  await desfazer();
  expect(await naEstrada()).toBe(true); // vem de ré, sem pular para a vaga
  await aos(9000 + 1200 + 1500);
  expect(await naEstrada()).toBe(false);
});

test('com ferramenta, dois dedos movem o mapa e não trabalham', async ({ page, viewport, hasTouch }) => {
  test.skip(!hasTouch, 'só existe no toque');
  await abrir(page);
  await usar(page, 'foice');
  const cdp = await page.context().newCDPSession(page);
  const meio = { x: viewport!.width / 2, y: viewport!.height / 2 };
  const antes = await ondeEsta(page, 3, 3);
  // Os dois chegam juntos. Um depois do outro depende do relógio, e está em `mundo-mao.test.ts`.
  const dedos = (d: number) => [{ x: meio.x + d, y: meio.y + d }, { x: meio.x + 80 + d, y: meio.y + d }];
  await tocar(cdp, 'touchStart', dedos(0));
  for (const d of [10, 20, 30]) await tocar(cdp, 'touchMove', dedos(d));
  await tocar(cdp, 'touchMove', dedos(30));
  await descansar(page);
  await tocar(cdp, 'touchEnd', []);
  await page.waitForTimeout(200);
  expect(await limpos(page)).toBe(0);
  const depois = await ondeEsta(page, 3, 3);
  expect(depois.x - antes.x).toBeCloseTo(30, 0);
  expect(depois.y - antes.y).toBeCloseTo(30, 0);
});

test('a um milhão de lotes, o toque acerta o quadrado que está debaixo do dedo', async ({ page, hasTouch }) => {
  await abrir(page, 'teste&lote=1000000,-1000000');
  await page.evaluate(() => {
    window.herdeiros.mundo.aoTocar((toque) => Object.assign(window, { toque }));
  });
  const { x, y } = await ondeEsta(page, 12_000_006, -11_999_994);
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const toque = await page.evaluate(() => (window as unknown as { toque: unknown }).toque);
  expect(toque).toMatchObject({ quadrado: { x: 12_000_006, y: -11_999_994 }, lote: { x: 1_000_000, y: -1_000_000 } });
});

test('25 lotes comprados e plantados: poucos desenhos por quadro', async ({ page, viewport }, info) => {
  await abrir(page, 'teste&fps');
  await montarFazenda(page, 5, 'milho');
  await page.mouse.move(viewport!.width / 2, viewport!.height / 2);
  // A fazenda inteira na tela, com o mato em volta.
  await page.evaluate(() => window.herdeiros.mundo.verDeLonge());
  await doisQuadros(page);
  await page.locator('#medidor').click();
  await usar(page, 'cesto');
  // São sempre os mesmos lotes: poucos quadros já dão a conta, e a placa simulada demora em cada um.
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, i % 2 ? 40 : -40);
    await doisQuadros(page);
  }
  await page.waitForTimeout(600);
  const texto = (await page.locator('#medidor').textContent())!;
  const desenhos = Number(/desenhos\/quadro (\d+)/.exec(texto)![1]);
  console.log(`${info.project.name}: ${texto.replaceAll('\n', ' | ')}`);
  await info.attach('25 lotes', { body: await page.screenshot(), contentType: 'image/png' });
  expect(await page.evaluate(() => window.herdeiros.mundo.lotesDesenhados)).toBeGreaterThan(5);
  expect(desenhos).toBeGreaterThan(0);
  expect(desenhos).toBeLessThanOrEqual(100);
});

test('parado e longe de casa, a tela não é redesenhada', async ({ page }) => {
  await page.addInitScript(() => {
    // Conta os quadros em que houve desenho.
    const conta = { quadros: 0 };
    Object.assign(window, { conta });
    let desenhou = false;
    const { drawElements } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (!desenhou) {
        desenhou = true;
        conta.quadros++;
        requestAnimationFrame(() => (desenhou = false));
      }
      return drawElements.apply(this, args);
    };
  });
  const quadros = () => page.evaluate(() => (window as unknown as { conta: { quadros: number } }).conta.quadros);
  const durante = async (ms: number) => {
    const antes = await quadros();
    await page.waitForTimeout(ms);
    return (await quadros()) - antes;
  };
  /** Fixa as nuvens e espera sair o desenho que isso pede: sem placa de vídeo, um quadro pode demorar. */
  const porNuvens = async (onde: 'naTela' | 'fora') => {
    await page.evaluate((o) => window.herdeiros.mundo.porNuvens(o), onde);
    await doisQuadros(page);
  };
  await abrir(page, 'teste&lote=500,500');
  expect(await quadros()).toBeGreaterThan(0);

  // Sem nuvem à vista, para. Antes, 6 s depois de aberto, o jogo copia uma vez só o mato da vista de longe: espera passar.
  await porNuvens('fora');
  await page.waitForFunction(() => performance.now() > 6200);
  await expect.poll(() => durante(700), { timeout: 20_000 }).toBe(0);
  expect(await durante(1500)).toBe(0);

  // Com nuvem à vista, redesenha pouco (no máximo 2 por segundo)...
  await porNuvens('naTela');
  await page.mouse.move(10, 200);
  await page.waitForTimeout(300);
  const comNuvem = await durante(2000);
  expect(comNuvem).toBeGreaterThan(0);
  expect(comNuvem).toBeLessThanOrEqual(5);

  // ...e, sem toque há mais de 10 s, para de vez.
  await page.waitForTimeout(8500);
  expect(await durante(1500)).toBe(0);
});

test('comprar um lote tira a placa e a cerca, e abre os vizinhos', async ({ page }, info) => {
  await abrirInteira(page);
  await montarFazenda(page, 1, null);
  const desenhadosAntes = await page.evaluate(() => window.herdeiros.mundo.lotesDesenhados);
  const eventos = await page.evaluate(() =>
    window.herdeiros.jogo.executar({ tipo: 'comprarLote', em: Date.now(), lote: { x: 0, y: 1 } }),
  );
  expect(eventos.map((e) => e.tipo)).toEqual(['comprouLote']);
  await doisQuadros(page);
  expect(await page.evaluate(() => window.herdeiros.mundo.lotesDesenhados)).toBe(desenhadosAntes);
  await info.attach('lote comprado', { body: await page.screenshot(), contentType: 'image/png' });
});

test('com menos movimento pedido, trabalha igual e nada se mexe sozinho', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await usar(page, 'foice');
  await gesto(page, hasTouch, [await ondeEsta(page, 4, 4), await ondeEsta(page, 7, 4)]);
  expect(await limpos(page)).toBe(4);
  await page.addStyleTag({ content: '#tela { display: none !important }' }); // o recado some sozinho
  await page.waitForTimeout(500);
  const uma = await page.screenshot();
  await page.waitForTimeout(500);
  expect((await page.screenshot()).equals(uma)).toBe(true);
});

test.describe('sem as folhas de figuras', () => {
  test.use({ reclamacaoEsperada: /Failed to load resource|figuras/ });
  for (const [qual, arquivo] of [['uma folha', '**/folha-2.webp*'], ['nada', '**/figuras/**']] as const) {
    test(`baixando ${qual === 'nada' ? 'nada' : 'só parte'}, o jogo abre em formas lisas, avisa e funciona`, async ({ page, hasTouch }, info) => {
      await page.route(arquivo, (rota) => rota.abort());
      await abrir(page);
      await expect(page.locator('#recado')).toContainText('Os desenhos não baixaram');
      await usar(page, 'foice');
      await gesto(page, hasTouch, [await ondeEsta(page, 4, 4), await ondeEsta(page, 6, 4)]);
      expect(await limpos(page)).toBeGreaterThanOrEqual(3); // a foice pega 2 x 2
      await info.attach('formas lisas', { body: await page.screenshot(), contentType: 'image/png' });
    });
  }
});

test('arrastando para fora da terra e voltando, o trabalho continua sem soltar', async ({ page, hasTouch }) => {
  await abrir(page);
  await usar(page, 'foice');
  // Do quarto dele, atravessa a cerca para o quarto ainda não comprado e volta três fileiras abaixo.
  const caminho = [await ondeEsta(page, 3, 1), await ondeEsta(page, 8, 1), await ondeEsta(page, 8, 4), await ondeEsta(page, 3, 4)];
  await gesto(page, hasTouch, caminho);
  const chao = await page.evaluate(() => [1, 4].map((y) => window.herdeiros.jogo.estado.lotes['0,0']!.quadrados[y * 12 + 3]!.chao));
  expect(chao).toEqual(['limpo', 'limpo']);
});
