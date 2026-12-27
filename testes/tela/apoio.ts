import { expect, test as base, type CDPSession, type Page } from '@playwright/test';
import type { Jogo, Mundo, Ponto, Regras, Salvamento } from '../../src/contratos';

declare global {
  interface Window {
    /** Só existe com `?teste` no endereço. */
    herdeiros: { jogo: Jogo; regras: Regras; mundo: Mundo; salvamento: Salvamento };
  }
}

/** Todo teste falha se a página reclamar de alguma coisa no console. */
export const test = base.extend<{ semErros: void; reclamacaoEsperada: RegExp | null }>({
  reclamacaoEsperada: [null, { option: true }],
  semErros: [
    async ({ page, reclamacaoEsperada }, use) => {
      const erros: string[] = [];
      page.on('pageerror', (erro) => erros.push(erro.message));
      page.on('console', (m) => {
        if (reclamacaoEsperada?.test(m.text())) return;
        // O aviso é da placa de vídeo simulada do teste, não do jogo.
        if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) erros.push(m.text());
      });
      await use();
      expect(erros).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function abrir(page: Page, busca = 'teste'): Promise<void> {
  await page.goto(`./?${busca}`);
  await page.waitForFunction(() => window.herdeiros?.mundo.lotesDesenhados > 0);
}

/** Espera o desenho acompanhar a câmera. */
export async function doisQuadros(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
}

export const ondeEsta = (page: Page, x: number, y: number): Promise<Ponto> =>
  page.evaluate(([x, y]) => window.herdeiros.mundo.pontoNaTela({ x: x!, y: y! }), [x, y]);

/** Dedo parado por mais que `DESLIZE.descanso`: o mapa fica onde foi deixado, sem deslizar. */
export const descansar = (page: Page): Promise<void> => page.waitForTimeout(120);

/** Arrasta com o dedo no celular e com o mouse no computador, passando pelos pontos do meio, e descansa antes de soltar. */
export async function arrastar(page: Page, comDedo: boolean, de: Ponto, ate: Ponto, passos = 10): Promise<void> {
  const ponto = (i: number) => ({ x: de.x + ((ate.x - de.x) * i) / passos, y: de.y + ((ate.y - de.y) * i) / passos });
  if (!comDedo) {
    await page.mouse.move(de.x, de.y);
    await page.mouse.down();
    await page.mouse.move(ate.x, ate.y, { steps: passos });
    await descansar(page);
    await page.mouse.up();
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  await tocar(cdp, 'touchStart', [ponto(0)]);
  for (let i = 1; i <= passos; i++) await tocar(cdp, 'touchMove', [ponto(i)]);
  await descansar(page);
  await tocar(cdp, 'touchEnd', []);
}

export async function tocar(cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', pontos: Ponto[]): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pontos.map((p, id) => ({ ...p, id })) });
}
