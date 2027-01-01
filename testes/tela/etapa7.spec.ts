import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Estado, IdObra } from '../../src/contratos';
import { paraCodigo } from '../../src/salvar/codigo';
import { abrir, arrastar, comProgresso, doisQuadros, expect, naFazenda, naLoja, ondeEsta, test } from './apoio';

/** A fazenda grande, já com seis fábricas, doze áreas e dinheiro, na versão antes da Etapa 7. */
const BRUTO = JSON.parse(readFileSync('testes/progressos/v12-exemplo.json', 'utf8')) as { salvoEm: number };

async function fazenda(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(BRUTO.salvoEm);
  await abrir(page);
  await page.evaluate((c) => window.herdeiros.salvamento.importar(c), await paraCodigo(BRUTO as never));
  await abrir(page);
  const resumo = page.getByRole('button', { name: 'Que bom' });
  if (await resumo.isVisible()) await resumo.click();
}

const estado = (page: Page): Promise<Estado> => page.evaluate(() => window.herdeiros.jogo.estado);
const obras = async (page: Page) => (await estado(page)).natureza?.obras ?? [];

const foto = async (page: Page, nome: string) => {
  await doisQuadros(page);
  const pasta = process.env['FOTOS'] ?? 'test-results/etapa7';
  await page.screenshot({ path: `${pasta}/${test.info().project.name}-${nome}.png` });
};

/** Todo botão à vista tem tamanho de dedo, cabe no painel e não fica em cima de outro; o painel cabe na tela. */
async function cabeNaTela(page: Page): Promise<void> {
  const ruins = await page.evaluate(() => {
    const painel = document.querySelector('#painel')!;
    const p = painel.getBoundingClientRect();
    const achados: string[] = [];
    if (p.left < -1 || p.right > innerWidth + 1 || p.top < -1 || p.bottom > innerHeight + 1) achados.push(`painel fora da tela ${p.top} ${p.bottom}`);
    const rolagem = painel.querySelector('.rolagem')!.getBoundingClientRect();
    for (const e of painel.querySelectorAll('.rolagem *')) {
      const r = e.getBoundingClientRect();
      if (!r.width || e.closest('svg')) continue;
      if (r.right > p.right + 1 || r.left < p.left - 1) achados.push(`fora: ${e.className} ${e.textContent?.slice(0, 30)}`);
      if (e.scrollWidth > e.clientWidth + 1 && e.tagName === 'BUTTON') achados.push(`cortado: ${e.textContent?.slice(0, 30)}`);
    }
    const botoes = [...painel.querySelectorAll('button')].filter((b) => b.getClientRects().length);
    for (const b of botoes) {
      const r = b.getBoundingClientRect();
      if (r.height < 43.5) achados.push(`baixo: ${b.textContent?.slice(0, 30)} ${r.height}`);
    }
    // Só os que estão inteiros dentro da lista que rola: o resto está escondido atrás do título.
    const aVista = botoes.filter((b) => {
      const r = b.getBoundingClientRect();
      return !b.closest('.rolagem') || (r.top >= rolagem.top - 1 && r.bottom <= rolagem.bottom + 1);
    });
    aVista.forEach((a, i) => {
      const x = a.getBoundingClientRect();
      for (const b of aVista.slice(i + 1)) {
        const y = b.getBoundingClientRect();
        if (x.left < y.right - 2 && y.left < x.right - 2 && x.top < y.bottom - 2 && y.top < x.bottom - 2) achados.push(`em cima: ${a.textContent?.slice(0, 20)} / ${b.textContent?.slice(0, 20)}`);
      }
    });
    return achados;
  });
  expect(ruins).toEqual([]);
}

/** Um canto em que a obra cabe e aproveita tudo. */
const achar = (page: Page, obra: IdObra, { pular = 0 } = {}) =>
  page.evaluate(
    ([obra, pular]) => {
      const { jogo, regras } = window.herdeiros;
      let falta = pular as number;
      for (let y = -6; y < 30; y++) {
        for (let x = -30; x < 30; x++) {
          const p = regras.previaDaObra(jogo.estado, obra as IdObra, { x, y });
          if (!p.pode) continue;
          if (p.aproveita === 1 && falta-- <= 0) return { x, y };
        }
      }
      throw new Error(`não há lugar para ${obra as string}`);
    },
    [obra, pular] as const,
  );

/** Leva o mapa até o quadrado e toca no meio dele; `meio: 0.5` é o meio de uma obra 2 x 2. */
async function tocarNoQuadrado(page: Page, x: number, y: number, meio = 0): Promise<void> {
  await page.evaluate(([x, y]) => window.herdeiros.mundo.irAteQuadrado({ x: x!, y: y! }), [x, y]);
  await doisQuadros(page);
  const p = await ondeEsta(page, x + meio, y + meio);
  await page.mouse.click(p.x, p.y);
}

/** Põe sem passar pela tela, para os testes que não são sobre comprar. */
const por = (page: Page, obra: IdObra, canto: { x: number; y: number }) =>
  page.evaluate(
    ([obra, canto]) => {
      const { jogo } = window.herdeiros;
      jogo.executar({ tipo: 'porObra', em: Date.now(), obra: obra as IdObra, canto: canto as { x: number; y: number } });
    },
    [obra, canto] as const,
  );

test('o salário se diz com todas as letras e a caixa não alarga a barra', async ({ page }) => {
  await fazenda(page);
  await expect(page.locator('#gasto')).toHaveText(/^salário [\d.]+\/min$/);
  const barra = await page.locator('#barra').evaluate((b) => b.scrollWidth - b.clientWidth);
  expect(barra).toBeLessThanOrEqual(0);
  await foto(page, '0-topo');
});

test('comprar poço e irrigador pelo caminho todo', async ({ page }) => {
  await fazenda(page);
  await naLoja(page, 'natureza');
  await expect(page.locator('#painel')).toContainText('de água por minuto');
  await expect(page.locator('#painel')).toContainText('Molha 25 canteiros');
  // Sem poço, a energia ainda não aparece.
  await expect(page.locator('#painel')).not.toContainText('Placa de sol');
  await cabeNaTela(page);
  await foto(page, '1-loja');

  const antes = (await estado(page)).moedas;
  const canto = await achar(page, 'poco');
  await page.locator('#painel [data-foco="Comprar poço"]').click();
  await tocarNoQuadrado(page, canto.x, canto.y);
  await expect(page.locator('#colocando')).toContainText('Aproveita 100%');
  expect(await obras(page)).toHaveLength(0); // só paga ao confirmar
  await foto(page, '2-previa-poco');
  await page.locator('#por-aqui').click();
  expect(await obras(page)).toHaveLength(1);
  expect((await estado(page)).moedas).toBeLessThan(antes);
  await expect(page.locator('#recado')).toContainText('Poço no lugar');

  const outro = await achar(page, 'irrigador');
  await naLoja(page, 'natureza');
  await cabeNaTela(page);
  await foto(page, '3-loja-com-energia');
  await page.locator('#painel [data-foco="Comprar irrigador"]').click();
  await tocarNoQuadrado(page, outro.x, outro.y);
  await expect(page.locator('#colocando')).toContainText('Molha 25 canteiros');
  await foto(page, '4-previa-irrigador');
  await page.locator('#por-aqui').click();
  expect((await obras(page)).map((o) => o.tipo)).toEqual(['poco', 'irrigador']);

  // Outro ao lado: o cartão diz quantos já eram molhados.
  await naLoja(page, 'natureza');
  await page.locator('#painel [data-foco="Comprar irrigador"]').click();
  await tocarNoQuadrado(page, outro.x + 1, outro.y);
  await expect(page.locator('#colocando')).toContainText('já molhados');
  await page.locator('#cancelar-lugar').click();
  await page.locator('#desfazer').click();
  expect(await obras(page)).toHaveLength(1);
});

test('tocar na obra abre o painel: melhorar, mudar de lugar e vender', async ({ page }) => {
  await fazenda(page);
  const canto = await achar(page, 'poco');
  await por(page, 'poco', canto);
  await tocarNoQuadrado(page, canto.x, canto.y, 0.5);
  await expect(page.locator('#painel h2')).toHaveText('Poço · nível 1');
  await expect(page.locator('#faz-a-obra')).toContainText('Enche 30 de água por minuto');
  await expect(page.locator('#aproveita')).toContainText('100%');
  await expect(page.locator('#estoque-da-obra')).toContainText('Água:');
  await expect(page.locator('#painel')).toContainText('Nível 2: 45 por minuto');
  await cabeNaTela(page);
  await foto(page, '5-painel-poco');

  await page.locator('#painel .preco').click();
  await expect(page.locator('#painel h2')).toHaveText('Poço · nível 2');

  const moedas = (await estado(page)).moedas;
  const novo = await achar(page, 'poco', { pular: 3 });
  await page.locator('#mudar-obra').click();
  await expect(page.locator('#colocando')).toContainText('Mudar é de graça');
  await tocarNoQuadrado(page, novo.x, novo.y);
  await page.locator('#por-aqui').click();
  expect((await obras(page))[0]).toMatchObject(novo);
  expect((await estado(page)).moedas).toBeGreaterThanOrEqual(moedas);
  await expect(page.locator('#recado')).toContainText('Mudado de lugar');

  await tocarNoQuadrado(page, novo.x, novo.y, 0.5);
  await expect(page.locator('#vender-obra')).toContainText('volta 12.000');
  const antes = (await estado(page)).moedas;
  await page.locator('#vender-obra').click();
  expect(await obras(page)).toHaveLength(0);
  expect((await estado(page)).moedas).toBe(antes + 12_000);
  await page.locator('#desfazer').click();
  expect(await obras(page)).toHaveLength(1);
});

test('placa perto de árvore diz quanto aproveita, antes e depois de posta', async ({ page }) => {
  await fazenda(page);
  await por(page, 'poco', await achar(page, 'poco'));
  // Na fazenda dele as árvores são cercadas de rua: planta-se uma no meio da terra e a placa vai ao lado.
  const canto = await page.evaluate(() => {
    const { jogo, regras } = window.herdeiros;
    for (let y = -6; y < 30; y++) {
      for (let x = -30; x < 30; x++) {
        const arvore = { x: x + 1, y };
        if (!regras.podeArvore(jogo.estado, arvore) || !regras.previaDaObra(jogo.estado, 'placa', { x, y }).pode) continue;
        jogo.executar({ tipo: 'plantarArvore', em: Date.now(), arvore: 'laranja', quadrado: arvore });
        if (regras.previaDaObra(jogo.estado, 'placa', { x, y }).pode) return { x, y };
      }
    }
    throw new Error('não há lugar para a árvore');
  });
  await naLoja(page, 'natureza');
  await page.locator('#painel [data-foco="Comprar placa de sol"]').click();
  await tocarNoQuadrado(page, canto.x, canto.y);
  await expect(page.locator('#colocando')).toContainText(/Aproveita \d\d%: perto de árvore/);
  await foto(page, '6-previa-placa');
  await page.locator('#por-aqui').click();
  await tocarNoQuadrado(page, canto.x, canto.y);
  await expect(page.locator('#aproveita')).toContainText(/Aproveita \d\d%: perto de árvore/);
  await cabeNaTela(page);
  await foto(page, '7-painel-placa');
});

test('os três mapas, com o botão do pior ponto', async ({ page }) => {
  await fazenda(page);
  await naFazenda(page, 'areas');
  await expect(page.locator('#painel .mapa')).toHaveText(['Áreas', 'Água', 'Solo']);
  await cabeNaTela(page);
  await foto(page, '8-areas');

  await page.locator('[data-mapa="agua"]').click();
  await expect(page.locator('#legenda')).toContainText('irrigado');
  await expect(page.locator('#pior')).toHaveText('Falta um poço para ter água.');
  await cabeNaTela(page);
  await foto(page, '9-mapa-agua');
  await page.locator('#resolver-mapa').click();
  await expect(page.locator('#colocando')).toContainText('poço');
  await page.locator('#cancelar-lugar').click();

  await por(page, 'poco', await achar(page, 'poco'));
  await naFazenda(page, 'areas');
  await page.locator('[data-mapa="agua"]').click();
  await expect(page.locator('#pior')).toContainText('fora do alcance');
  await expect(page.locator('#resolver-mapa')).toHaveText('Pôr irrigador aqui');
  await page.locator('#resolver-mapa').click();
  // Já no canto sugerido, com a prévia.
  await expect(page.locator('#colocando')).toContainText('Molha');
  await expect(page.locator('#por-aqui')).toBeEnabled();
  await foto(page, '10-sugerido');
  await page.locator('#por-aqui').click();
  expect((await obras(page)).map((o) => o.tipo)).toContain('irrigador');

  await naFazenda(page, 'areas');
  await page.locator('[data-mapa="energia"]').click();
  await expect(page.locator('#legenda')).toContainText('aproveita');
  await expect(page.locator('#resolver-mapa')).toHaveText('Pôr placa de sol');
  await cabeNaTela(page);
  await foto(page, '11-mapa-energia');

  await page.locator('[data-mapa="solo"]').click();
  await expect(page.locator('#resolver-mapa')).toHaveText('Ligar rotação');
  await cabeNaTela(page);
  await foto(page, '12-mapa-solo');
  await page.locator('#resolver-mapa').click();
  await expect(page.locator('#painel')).toContainText('Alternar quais?');

  // O sinal no mapa faz o mesmo que o botão.
  await naFazenda(page, 'areas');
  await page.locator('[data-mapa="solo"]').click();
  await doisQuadros(page);
  const ondeEstaOSinal = (centrar: boolean) =>
    page.evaluate((centrar) => {
      const { jogo, regras, mundo } = window.herdeiros;
      const { x, y } = regras.mapaColorido(jogo.estado, 'solo').pior!.onde;
      if (centrar) mundo.irAteQuadrado({ x: x + 2, y: y + 2 });
      const p = mundo.pontoNaTela({ x: x + 2.5, y: y + 2.5 });
      const { zoom } = mundo.camera;
      const em = { x: p.x, y: p.y - 34 * Math.min(11, Math.max(1.3, 0.65 / zoom)) * zoom };
      return { ...em, livre: document.elementFromPoint(em.x, em.y)?.tagName === 'CANVAS' };
    }, centrar);
  let sinal = await ondeEstaOSinal(true);
  await doisQuadros(page);
  // Deitado, a folha cobre o meio da tela: o dedo leva o sinal para o lado do mapa.
  if (!sinal.livre) {
    await arrastar(page, true, { x: 330, y: 250 }, { x: 330 - (sinal.x - 150), y: 250 });
    await doisQuadros(page);
    sinal = await ondeEstaOSinal(false);
  }
  expect(sinal.livre).toBe(true);
  await page.mouse.click(sinal.x, sinal.y);
  await expect(page.locator('#painel')).toContainText('Alternar quais?');
});

test('rotação: ligar com 2 culturas, ver a força do solo e desligar', async ({ page }) => {
  await fazenda(page);
  await naFazenda(page, 'areas');
  await page.locator('[data-campo="setor-1"]').click();
  await expect(page.locator('#forca-do-solo')).toContainText('+0%');
  await page.locator('[data-campo="alternar"]').click();
  await expect(page.locator('#ligar-rotacao')).toBeDisabled();
  await page.locator('[data-rotacao="trigo"]').click();
  await page.locator('[data-rotacao="feijao"]').click();
  await expect(page.locator('#ordem')).toHaveText('Trigo → Feijão');
  await cabeNaTela(page);
  await foto(page, '13-rotacao-escolha');
  await page.locator('#ligar-rotacao').click();
  await expect(page.locator('#rotacao-ligada')).toHaveText('Alternando: Trigo → Feijão');
  await expect(page.locator('#aviso-rotacao')).toContainText('desliga a rotação');
  expect((await estado(page)).campo!.setores[0]!.rotacao).toEqual(['trigo', 'feijao']);
  await cabeNaTela(page);
  await foto(page, '14-rotacao-ligada');
  await page.locator('[data-campo="desligar-rotacao"]').click();
  expect((await estado(page)).campo!.setores[0]!.rotacao).toBeUndefined();
  await expect(page.locator('#aviso-rotacao')).toHaveCount(0);
});

test('metas: a aba, o sinal, receber uma e trocar outra', async ({ page }) => {
  await fazenda(page);
  // A primeira ação faz as metas nascerem.
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'passarTempo', em: Date.now() + 1000 }));
  const metas = (await estado(page)).metas!;
  expect(metas.ativas).toHaveLength(3);
  await expect(page.locator('#fazenda')).not.toHaveClass(/premio-esperando/);
  // Uma meta que já está cumprida, para não jogar por uma hora.
  await comProgresso(page, { metas: { ...metas, ativas: [{ numero: 0, tipo: 'lotes', alvo: 1, base: 0, moedas: 500 }, ...metas.ativas.slice(1)] } });
  const resumo = page.getByRole('button', { name: 'Que bom' });
  if (await resumo.isVisible()) await resumo.click();
  await expect(page.locator('#fazenda')).toHaveClass(/premio-esperando/);
  await foto(page, '15-sinal');

  await naFazenda(page, 'totais');
  await expect(page.locator('#painel [data-parte="totais"]')).toHaveText('Metas');
  await expect(page.locator('#painel .meta')).toHaveCount(3);
  await expect(page.locator('#painel [data-meta="0"]')).toContainText('Ter mais 1 lote');
  await expect(page.locator('#painel [data-total]').first()).toBeAttached();
  await cabeNaTela(page);
  await foto(page, '16-metas');

  const antes = (await estado(page)).moedas;
  await page.locator('[data-meta-receber="0"]').click();
  await expect(page.locator('#recado')).toContainText('Mais uma bandeirinha no quintal');
  await expect(page.locator('#bandeirinhas')).toContainText('1 bandeirinha');
  expect((await estado(page)).moedas).toBe(antes + 500);
  await expect(page.locator('#painel .meta')).toHaveCount(3);
  await foto(page, '17-recebida');

  const numero = (await estado(page)).metas!.ativas[1]!.numero;
  await page.locator(`[data-meta-trocar="${numero}"]`).click();
  expect((await estado(page)).metas!.ativas[1]!.numero).not.toBe(numero);
});

test('as lições de rotação e de metas, pelo menu', async ({ page }) => {
  await fazenda(page);
  await page.evaluate(() => window.herdeiros.jogo.executar({ tipo: 'passarTempo', em: Date.now() + 1000 }));
  const pelaLicao = async (nome: string) => {
    if (await page.locator('#painel').isVisible()) await page.locator('#painel .fechar').click();
    await page.locator('#abrir-menu').click();
    await page.getByRole('button', { name: 'Lições' }).click();
    await page.getByRole('button', { name: nome }).click();
  };
  await pelaLicao('Rotação');
  await page.locator('#fazenda').click();
  await page.locator('#painel [data-parte="areas"]').click();
  await page.locator('[data-campo="setor-1"]').click();
  await expect(page.locator('#licao')).toContainText('Alternar culturas');
  await page.locator('[data-campo="alternar"]').click();
  await page.locator('[data-rotacao="trigo"]').click();
  await page.locator('[data-rotacao="feijao"]').click();
  await page.locator('#ligar-rotacao').click();
  await expect(page.locator('#licao')).toContainText('Ligada!');
  await page.locator('#licao-seguir').click();

  await pelaLicao('Metas');
  await expect(page.locator('#licao')).toContainText('Toque em Minha fazenda');
  await page.locator('#fazenda').click();
  if (await page.locator('#painel [data-parte="totais"][aria-selected="false"]').count()) await page.locator('#painel [data-parte="totais"]').click();
  await expect(page.locator('#licao')).toContainText('três de cada vez');
});

test.describe('lições e novidades', () => {
  test.use({ comNovidades: true });

  test('a lição de água leva da Loja ao poço no chão', async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem('herdeiros.licoes') === null) localStorage.setItem('herdeiros.licoes', 'pausa,areas,equipe,ajudantes,estrada,trator,pomar,carreta,fabrica,marca,rotacao,metas');
      if (localStorage.getItem('herdeiros.novidades') === null) localStorage.setItem('herdeiros.novidades', 'quadro,paiol,licenca,semente-nova,preco,contratar,funcao,area,bicho-licenca,bicho-por,bicho-racao,bicho-recolher,bicho-adubo,motorista,ajudante-fabrica');
    });
    await fazenda(page);
    await expect(page.locator('#licao')).toContainText('Lição: Água e energia');
    await foto(page, '18-licao');
    await page.locator('#licao-seguir').click();
    await page.locator('#melhorar').click();
    await page.locator('#painel [data-aba="natureza"]').click();
    await expect(page.locator('#licao')).toContainText('Toque no preço');
    await page.locator('#painel [data-foco="Comprar poço"]').click();
    // O cartão da lição tapa o alto do mapa: o poço vai num lugar à vista, abaixo dele.
    const perto = await achar(page, 'poco');
    await page.evaluate((q) => window.herdeiros.mundo.irAteQuadrado(q), perto);
    await doisQuadros(page);
    const livre = await page.evaluate(() => {
      const { jogo, regras, mundo } = window.herdeiros;
      const [cx, cy] = [Math.round(mundo.camera.centro.x), Math.round(mundo.camera.centro.y)];
      for (let y = cy - 20; y < cy + 20; y++) {
        for (let x = cx - 20; x < cx + 20; x++) {
          const p = mundo.pontoNaTela({ x, y });
          if (p.y < innerHeight * 0.55 || p.y > innerHeight * 0.72 || p.x < 30 || p.x > innerWidth - 30) continue;
          if (document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS' && regras.previaDaObra(jogo.estado, 'poco', { x, y }).pode) return p;
        }
      }
      throw new Error('não há lugar à vista');
    });
    await page.mouse.click(livre.x, livre.y);
    await page.locator('#por-aqui').click();
    await expect(page.locator('#licao')).toContainText('irrigador');
    await foto(page, '19-licao-fim');
    await page.locator('#licao-seguir').click();
    await expect(page.locator('#novidade')).toContainText('Agora o irrigador');
    await foto(page, '20-novidade');
  });
});
