// node fotografar.mjs 1 2 4   -> salva saida/v1-antes.png, saida/v1-depois.png ...
// node fotografar.mjs montagem -> saida/COMPARACAO.png e saida/versao-N-celular.png
// node fotografar.mjs figuras  -> saida/figuras/*.webp, soltas e transparentes
// node fotografar.mjs poses   -> saida/v4-poses.png
// Precisa do Playwright: usa o do projeto ou o caminho em PLAYWRIGHT.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)); const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(aqui, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
await new Promise(ok => srv.on('listening', ok)); const url = `http://127.0.0.1:${srv.address().port}/pagina.html`;
const b = await chromium.launch({ channel: process.env.NAVEGADOR || 'chrome', args: ['--ignore-gpu-blocklist'] }); const args = process.argv.slice(2), k = +(process.env.K || 1), est = process.env.E ? [process.env.E] : ['antes', 'depois'];
// uma aba por foto, todas ao mesmo tempo
if (args[0] === 'poses') { const p = await b.newPage(); p.on('pageerror', x => console.log('ERRO', x.message)); await p.goto(url); const d = await p.evaluate(() => CENA4.poses(2).toDataURL('image/png')); fs.writeFileSync(path.join(aqui, 'saida', 'v4-poses.png'), Buffer.from(d.split(',')[1], 'base64')); } else if (args[0] === 'montagem') { await Promise.all(['', '1', '2', '4'].map(async v => { const p = await b.newPage({ viewport: { width: 1080, height: 1200 } }); await p.goto(url.replace('pagina', 'montagem') + (v && '?v=' + v)); await p.evaluate(() => window.pronto); await p.screenshot({ path: path.join(aqui, 'saida', v ? `versao-${v}-celular.png` : 'COMPARACAO.png'), fullPage: true }); })); } else if (args[0] === 'figuras') {
  // figuras soltas com fundo transparente, na escala de celular (2x), para medir arquivo e tempo de desenho
  const p = await b.newPage(); await p.goto(url); fs.mkdirSync(path.join(aqui, 'saida/figuras'), { recursive: true }); const l = await p.evaluate(() => { const T = { alface: [80, 70], cenoura: [90, 90], milho: [130, 170], lata: [70, 70], pneu: [110, 90], cachorro: [120, 110], casa: [470, 420], caminhonete: [420, 330] }, r = []; MOD3D.zera(); FOTO.foto([FOTO.figura('lata', {}, .1)], { W: 9, H: 9, ox: 4, oy: 4, k: 1 });
    for (const [n, [w, h]] of Object.entries(T)) for (const v of [1, 2]) { const g = n === 'casa' || n === 'caminhonete', ox = w * (n === 'casa' ? .42 : g ? .36 : .5), oy = h * (n === 'casa' ? .5 : g ? .42 : .8), k = 2; const t0 = performance.now(); let c; const o = { i: 1, velha: false, z: 0, k: 1 };
      if (v == 2) c = FOTO.foto([FOTO.figura(n, o, 0, 0)], { W: w * k, H: h * k, ox, oy, k }); else { c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); x.translate(ox, oy); if (n === 'casa') x.translate(...CENA.P(-CENA.CASA.x, -CENA.CASA.y)); FIG1.F[n](new Traco(x, 7), 0, 0, o); } c.getContext('2d').getImageData(0, 0, 1, 1); const ms = performance.now() - t0; r.push([n, v, c.toDataURL('image/webp', .9), Math.round(ms)]); } return r; });
  for (const [n, v, d, ms] of l) { const q = Buffer.from(d.split(',')[1], 'base64'); fs.writeFileSync(path.join(aqui, 'saida/figuras', `${n}-v${v}.webp`), q); console.log(n, 'v' + v, (q.length / 1024).toFixed(1) + ' KB', ms + ' ms'); }
} else
await Promise.all((args.length ? args : ['1', '2', '4']).flatMap(v => est.map(async e => { const p = await b.newPage(); p.on('pageerror', x => console.log('ERRO', v, e, x.message)); await p.goto(url); const t = Date.now();
  const d = await p.evaluate(([v, e, k]) => desenha(v, e, k).toDataURL('image/png'), [v, e, k]); const f = path.join(aqui, process.env.SAIDA || 'saida', `v${v}-${e}.png`); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(path.basename(f), Date.now() - t, 'ms'); await p.close(); })));
await b.close(); srv.close();
