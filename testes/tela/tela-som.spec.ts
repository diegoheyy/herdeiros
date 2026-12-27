import type { Page } from '@playwright/test';
import { build } from 'vite';
import { abrir, expect, test } from './apoio';

declare global {
  interface Window {
    contextos: AudioContext[];
    SOM: typeof import('../../src/som/receitas');
  }
}

/**
 * Guarda cada contexto de som criado, para o teste ver se está tocando. Sem saída (`none`), porque a
 * máquina do teste pode não ter placa de som: o relógio do som anda do mesmo jeito.
 */
async function espiar(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.contextos = [];
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor(opcoes?: AudioContextOptions) {
        super({ ...opcoes, sinkId: { type: 'none' } } as AudioContextOptions);
        window.contextos.push(this);
      }
    };
  });
}
const situacoes = (page: Page) => page.evaluate(() => window.contextos.map((c) => c.state));

test('só toca depois do primeiro toque, obedece o menu e para com o jogo escondido', async ({ page }) => {
  await espiar(page);
  await abrir(page, 'teste');
  expect(await situacoes(page)).toEqual(['suspended']); // pronto, para o primeiro toque não travar
  await page.locator('[data-ferramenta=foice]').click();
  await expect.poll(() => situacoes(page)).toEqual(['running']);

  const esconder = (escondido: boolean) =>
    page.evaluate((e) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (e ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    }, escondido);
  await esconder(true);
  await expect.poll(() => situacoes(page)).toEqual(['suspended']);
  await esconder(false);
  await expect.poll(() => situacoes(page)).toEqual(['running']);

  await page.locator('#abrir-menu').click();
  await page.locator('#som').click();
  await expect(page.locator('#som')).toHaveAttribute('aria-checked', 'false');
  await expect.poll(() => situacoes(page)).toEqual(['suspended']);

  // Desligado continua desligado na próxima vez, e nem chega a criar o som.
  await abrir(page, 'teste');
  await page.locator('[data-ferramenta=foice]').click();
  await page.waitForTimeout(200);
  expect(await situacoes(page)).toEqual([]);
  await page.locator('#abrir-menu').click();
  await page.locator('#som').click();
  await expect.poll(() => situacoes(page)).toEqual(['running']);
});

test('cada receita soa, não estoura e termina', async ({ page }, info) => {
  test.skip(info.project.name !== 'computador-1920x1080', 'o som não muda com a tela: uma vez basta');
  const saida = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry: 'src/som/receitas.ts', formats: ['iife'], name: 'SOM' } },
  });
  const [pacote] = saida as unknown as { output: { code: string }[] }[];
  await page.goto('./');
  await page.addScriptTag({ content: pacote!.output[0]!.code });
  const medidas = await page.evaluate(async () => {
    const { RECEITAS, mesa } = window.SOM;
    const medir = async (tocar: (ctx: OfflineAudioContext, saida: AudioNode) => void) => {
      const ctx = new OfflineAudioContext(1, 44100 * 4.5, 44100);
      tocar(ctx, mesa(ctx, ctx.destination).efeitos);
      const canal = (await ctx.startRendering()).getChannelData(0);
      let pico = 0;
      let fim = 0;
      canal.forEach((v, i) => {
        pico = Math.max(pico, Math.abs(v));
        if (Math.abs(v) > 0.002) fim = i / 44100;
      });
      return { pico, fim };
    };
    const lista: Record<string, { pico: number; fim: number }> = {};
    for (const nome of Object.keys(RECEITAS) as (keyof typeof RECEITAS)[]) lista[nome] = await medir((ctx, s) => RECEITAS[nome](ctx, s, 0.01, 4));
    // O pior caso: um arrasto rápido, com tudo junto.
    lista['arrasto'] = await medir((ctx, s) => {
      for (let i = 0; i < 30; i++) RECEITAS.colher(ctx, s, 0.01 + i * 0.045, i);
      RECEITAS.moeda(ctx, s, 0.5, 6);
      RECEITAS.compra(ctx, s, 0.6);
    });
    return lista;
  });
  console.log(Object.entries(medidas).map(([n, m]) => `${n}: pico ${m.pico.toFixed(2)}, ${m.fim.toFixed(2)} s`).join('\n'));
  for (const [nome, { pico, fim }] of Object.entries(medidas)) {
    expect(pico, `${nome} se ouve`).toBeGreaterThan(0.04);
    expect(pico, `${nome} não estoura`).toBeLessThan(0.98);
    // A caminhonete sai, some na distância, volta e desliga: os dois sons dela são mais longos.
    expect(fim, `${nome} termina`).toBeLessThan(nome === 'motor' || nome === 'chegada' ? 4 : 2.4);
  }
});
