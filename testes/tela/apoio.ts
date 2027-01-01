import { expect, test as base, type CDPSession, type Page } from '@playwright/test';
import type { Jogo, Mundo, Ponto, Regras, Salvamento } from '../../src/contratos';
import { deCodigo, paraCodigo } from '../../src/salvar/codigo';

declare global {
  interface Window {
    /** Só existe com `?teste` no endereço. */
    herdeiros: { jogo: Jogo; regras: Regras; mundo: Mundo; salvamento: Salvamento };
  }
}

/** Todo teste falha se a página reclamar de alguma coisa no console. */
export const test = base.extend<{ semErros: void; reclamacaoEsperada: RegExp | null; comNovidades: boolean; comTutorial: boolean }>({
  reclamacaoEsperada: [null, { option: true }],
  comNovidades: [false, { option: true }],
  comTutorial: [false, { option: true }],
  semErros: [
    async ({ page, reclamacaoEsperada, comNovidades, comTutorial }, use) => {
      // Idem para as novidades da Etapa 2, que só o teste delas quer ver.
      if (!comNovidades) await page.addInitScript(() => localStorage.setItem('herdeiros.novidades', 'quadro,paiol,licenca,semente-nova,preco,contratar,funcao,area,bicho-licenca,bicho-por,bicho-racao,bicho-recolher,bicho-adubo,longe,estrada,trator,motorista,pomar,carreta,curral,fabrica,marca,ajudante-fabrica,agua-irrigador,energia,mapa'));
      // As lições também: só o teste delas quer ver o convite.
      if (!comNovidades) await page.addInitScript(() => localStorage.setItem('herdeiros.licoes', 'pausa,areas,equipe,ajudantes,estrada,trator,pomar,carreta,fabrica,marca,agua,rotacao,metas'));
      // O tutorial tem os seus testes nas regras. Aqui todos já passaram por ele.
      if (!comTutorial) await page.addInitScript(() => localStorage.setItem('herdeiros.tutorial', 'feito'));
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

/** Troca o que está guardado e reabre: o único jeito de pôr moedas sem jogar por horas. */
export async function comProgresso(page: Page, mais: object): Promise<void> {
  const codigo = await page.evaluate(() => window.herdeiros.salvamento.exportar());
  const dados = (await deCodigo(codigo)) as { cabecalho: object };
  const novo = await paraCodigo({ ...dados, cabecalho: { ...dados.cabecalho, ...mais } });
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), novo);
  await abrir(page);
}

/** A fazenda de quem já abriu os quatro quartos e tem a casa maior: lote inteiro e milho. */
export async function abrirInteira(page: Page): Promise<void> {
  await abrir(page);
  await comProgresso(page, { quartos: [true, true, true, true], casa: 3 });
}

/** A Loja aberta num assunto. Na fazenda pequena vem tudo numa lista só, e não há o que escolher. */
export async function naLoja(page: Page, assunto: string): Promise<void> {
  if (await page.locator('#painel').isVisible()) await page.locator('#painel .fechar').click();
  await page.locator('#melhorar').click();
  const linha = page.locator(`#painel .abrir-assunto[data-aba="${assunto}"]`);
  if (await linha.count()) await linha.click();
}

/** "Minha fazenda" numa das abas; com uma só, ela já abre nela. */
export async function naFazenda(page: Page, parte: 'gente' | 'areas' | 'pedidos' | 'cuidar' | 'totais'): Promise<void> {
  if (await page.locator('#painel').isVisible()) await page.locator('#painel .fechar').click();
  await page.locator('#fazenda').click();
  const aba = page.locator(`#painel [data-parte="${parte}"]`);
  if (await aba.count()) await aba.click();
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

/** Parte dos pontos que mudou, comparando duas fotos, a segunda deslocada para a direita. */
export function diferenca(page: Page, a: Buffer, b: Buffer, pxDeTela = 0): Promise<number> {
  return page.evaluate(
    async ([a, b, pxDeTela]) => {
      const abrirImagem = async (base64: string) => {
        const imagem = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
        const tela = new OffscreenCanvas(imagem.width, imagem.height).getContext('2d')!;
        tela.drawImage(imagem, 0, 0);
        return tela.getImageData(0, 0, imagem.width, imagem.height);
      };
      const [antes, depois] = [await abrirImagem(a), await abrirImagem(b)];
      const desloca = pxDeTela * window.devicePixelRatio;
      let mudou = 0;
      let total = 0;
      for (let y = 0; y < antes.height; y++) {
        for (let x = 0; x + desloca < antes.width; x++) {
          const i = (y * antes.width + x) * 4;
          const j = i + desloca * 4;
          total++;
          if ([0, 1, 2].some((c) => Math.abs(antes.data[i + c]! - depois.data[j + c]!) > 24)) mudou++;
        }
      }
      return mudou / total;
    },
    [a.toString('base64'), b.toString('base64'), pxDeTela] as const,
  );
}
