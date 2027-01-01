/**
 * PESO: abre uma fazenda salva no navegador, com o processador freado, e mede as travadas ao arrastar o mapa,
 * afastar e deixar andar sozinho. Serve para comparar antes e depois de uma etapa; não substitui o celular.
 *
 *   npx vite build --outDir dist-peso --minify false
 *   node robo/peso/medir.mjs dist-peso [progresso.json] [freio]
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const [pasta = 'dist', progresso = 'testes/progressos/v11-exemplo.json', freio = '6'] = process.argv.slice(2);
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const servidor = createServer((pedido, resposta) => {
  const caminho = new URL(pedido.url, 'http://x').pathname.replace('/herdeiros', '');
  const arquivo = join(pasta, caminho === '/' ? 'index.html' : caminho);
  if (!existsSync(arquivo) || statSync(arquivo).isDirectory()) return resposta.writeHead(404).end();
  resposta.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream' }).end(readFileSync(arquivo));
});
await new Promise((ok) => servidor.listen(0, ok));
const endereco = `http://localhost:${servidor.address().port}/herdeiros/?teste&fps`;

const bruto = JSON.parse(readFileSync(progresso, 'utf8'));
const codigo = 'HERDEIROS1.' + gzipSync(JSON.stringify(bruto)).toString('base64url');
const navegador = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pagina = await navegador.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
pagina.setDefaultTimeout(8000);
pagina.on('pageerror', (e) => console.error('ERRO NA PÁGINA:', e.stack));
pagina.on('console', (m) => m.type() === 'error' && console.error('CONSOLE:', m.text()));
await pagina.addInitScript(() => {
  localStorage.setItem('herdeiros.tutorial', 'feito');
  localStorage.setItem('herdeiros.licoes', 'pausa,areas,equipe,ajudantes,estrada,trator,pomar,carreta,fabrica,marca');
});
const pronto = () => pagina.waitForFunction(() => window.herdeiros?.mundo.lotesDesenhados > 0);
// O relógio começa na hora em que a fazenda foi salva, e anda.
await pagina.clock.install({ time: bruto.salvoEm });
await pagina.clock.resume();
await pagina.goto(endereco);
await pronto();
await pagina.evaluate((c) => window.herdeiros.salvamento.importar(c), codigo);
const cdp = await pagina.context().newCDPSession(pagina);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(freio) });
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 500 });

const resultado = [];
async function trecho(nome, fazer) {
  await cdp.send('Profiler.start');
  await pagina.evaluate(() => {
    const q = (window.__q = { tempos: [], vivo: true });
    let antes = null;
    const f = (t) => { if (antes !== null) q.tempos.push(t - antes); antes = t; if (q.vivo) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  await pagina.locator('#medidor').evaluate((m) => m.click());
  await fazer();
  const desenhos = Number(/quadro (\d+)/.exec((await pagina.locator('#medidor').textContent()) ?? '')?.[1] ?? 0);
  const tempos = await pagina.evaluate(() => { window.__q.vivo = false; return window.__q.tempos; });
  const { profile } = await cdp.send('Profiler.stop');
  tempos.sort((a, b) => b - a);
  const soma = tempos.reduce((a, b) => a + b, 0);
  resultado.push({ trecho: nome, fps: Math.round((tempos.length * 1000) / soma), pior: Math.round(tempos[0]), 'pior 1%': Math.round(tempos[Math.floor(tempos.length / 100)]), 'acima de 50 ms': tempos.filter((t) => t > 50).length, 'acima de 100 ms': tempos.filter((t) => t > 100).length, 'desenhos/quadro': desenhos });
  return profile;
}
/** Tempo total (com o que cada função chama), só do nosso código e das maiores. */
function pesadas(perfil, quantas = 22) {
  const nos = new Map(perfil.nodes.map((n) => [n.id, n]));
  const pai = new Map();
  for (const n of perfil.nodes) for (const f of n.children ?? []) pai.set(f, n.id);
  const proprio = new Map();
  perfil.samples.forEach((id, i) => proprio.set(id, (proprio.get(id) ?? 0) + (perfil.timeDeltas[i] ?? 0)));
  const total = new Map();
  for (const [id, us] of proprio) {
    const vistos = new Set();
    for (let n = id; n !== undefined; n = pai.get(n)) {
      const { functionName: nome, lineNumber } = nos.get(n).callFrame;
      const chave = `${nome || '(sem nome)'}:${lineNumber}`;
      if (!vistos.has(chave)) total.set(chave, (total.get(chave) ?? 0) + us);
      vistos.add(chave);
    }
  }
  return [...total].filter(([c]) => !/^\((root|program|idle)\)/.test(c)).sort((a, b) => b[1] - a[1]).slice(0, quantas).map(([c, us]) => `${(us / 1000).toFixed(0).padStart(6)} ms  ${c}`).join('\n');
}
async function arrastar(dx, dy, vezes) {
  for (let v = 0; v < vezes; v++) {
    const de = { x: 195 - dx / 2, y: 380 - dy / 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...de, id: 0 }] });
    for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: de.x + (dx * i) / 12, y: de.y + (dy * i) / 12, id: 0 }] }); await pagina.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await pagina.waitForTimeout(250);
  }
}
async function pinca(de, ate) {
  const p = (d) => [{ x: 195 - d, y: 380, id: 0 }, { x: 195 + d, y: 380, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p(de) });
  for (let i = 1; i <= 25; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: p(de + ((ate - de) * i) / 25) }); await pagina.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await pagina.waitForTimeout(300);
}
const perfis = {};
await pagina.goto(endereco);
await pronto();
const resumo = pagina.getByRole('button', { name: 'Que bom' });
if (await resumo.isVisible()) await resumo.click();
await pagina.waitForTimeout(3500);
perfis.parado = await trecho('parado', () => pagina.waitForTimeout(5000));
perfis.arrastar = await trecho('arrastar', async () => { await arrastar(0, -420, 2); await arrastar(260, 0, 2); await arrastar(0, 420, 2); await arrastar(-260, 0, 2); });
perfis.afastar = await trecho('afastar', async () => { await pinca(170, 30); await pinca(30, 170); });
perfis.longe = await trecho('longe, arrastando', async () => { await pinca(170, 60); await arrastar(0, -300, 2); await arrastar(0, 300, 2); });
console.table(resultado);
if (process.env.PERFIL) for (const nome of process.env.PERFIL.split(',')) console.log(`\n== ${nome}\n${perfis[nome] ? pesadas(perfis[nome]) : 'sem perfil'}`);
await navegador.close();
servidor.close();
