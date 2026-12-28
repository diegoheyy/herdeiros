// npm run figuras                     -> public/figuras/ (folhas em WebP e indice.json)
// node arte/mvp/gerar.mjs ver <parte> -> arte/mvp/saida/ver-<parte>.png, para olhar uma figura ou um grupo solto
// node arte/mvp/gerar.mjs cena        -> arte/mvp/saida/: a cena montada a partir das folhas prontas, como o jogo faz
// Usa o Chrome instalado (NAVEGADOR=chromium para o do Playwright).
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from '@playwright/test'; import { build } from 'vite';
const aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = path.join(aqui, '../..'), saida = path.join(aqui, 'saida'), destino = path.join(raiz, 'public/figuras');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const servidor = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(raiz)) return r.writeHead(403).end(); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPOS[path.extname(f)] || 'text/plain' }); r.end(d); }); });
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const navegador = await chromium.launch({ channel: process.env.NAVEGADOR || 'chrome', args: ['--ignore-gpu-blocklist', ...(process.env.SEM_GPU ? [] : ['--enable-gpu', '--use-angle=' + (process.platform === 'win32' ? 'd3d11' : 'default')])] });
const LIMITE = +(process.env.LIMITE || 300); setTimeout(() => { console.log(`passou de ${LIMITE} s: parei (LIMITE=300 dá mais tempo)`); process.exit(1); }, LIMITE * 1000).unref();
let erros = 0; const abre = async () => { const p = await navegador.newPage(); p.on('pageerror', e => { erros++; console.log('ERRO', e.message, (e.stack || '').split('\n')[1] || ''); }); p.on('console', m => { if (m.type() === 'error' && !m.location().url.includes('favicon')) { erros++; console.log('AVISO', m.text()); } }); await p.addInitScript(contrato); await p.goto(`http://127.0.0.1:${servidor.address().port}/arte/mvp/pagina.html`); return p; };
// As contas do contrato (cesto, manobra) entram na página como CONTRATO: a cena usa as mesmas do jogo.
const contrato = [await build({ configFile: false, publicDir: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: path.join(raiz, 'src/contratos/figuras.ts'), name: 'CONTRATO', formats: ['iife'] } } })].flat()[0].output[0].code + ';globalThis.CONTRATO = CONTRATO;';
const grava = (arq, url) => { const b = Buffer.from(url.split(',')[1], 'base64'); fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, b); return (b.length / 1024).toFixed(0) + ' KB'; };
const [modo = 'folhas', ...args] = process.argv.slice(2); const t0 = Date.now();
try {
  if (modo === 'ver') {
    const k = +(process.env.K || 2);
    await Promise.all(args.map(async parte => { const p = await abre(); const d = await p.evaluate(([parte, k, cruz]) => { const n = Object.keys(MVP.LISTA).filter(n => n.includes(parte)); return n.length ? FOLHAS.mostra(n, { k, cruz }).toDataURL() : null; }, [parte, k, !!process.env.CRUZ]); if (d) console.log(parte, grava(path.join(saida, `ver-${parte.replace(/\W/g, '-')}.png`), d)); else console.log('nada com', parte); }));
  } else if (modo === 'cena') {
    const nomes = args.length ? args : await (await abre()).evaluate(() => Object.keys(CENA_MVP.VISTAS));
    await Promise.all(nomes.map(async n => { const p = await abre(); const l = [await p.evaluate(async n => { const r = await CENA_MVP.VISTAS[n](); return Array.isArray(r) ? r.map(c => c.toDataURL('image/jpeg', .9)) : r.toDataURL('image/jpeg', .92); }, n)].flat(); l.forEach((u, i) => { const t = grava(path.join(saida, l.length > 1 ? `${n}-${String(i).padStart(2, '0')}.jpg` : `${n}.jpg`), u); if (!i) console.log(n, t, l.length > 1 ? `x ${l.length}` : ''); }); }));
  } else {
    const p = await abre(); const r = await p.evaluate(([q, menor, movimento, gente, bichos, grupo]) => { const { telas, indice, uso } = FOLHAS.monta(); return { indice, uso, imgs: telas.map((c, i) => c.toDataURL('image/webp', indice.folhas[i].grupo ? grupo : indice.folhas[i].bichos ? bichos : indice.folhas[i].gente ? gente : indice.folhas[i].depois ? movimento : i >= 3 ? menor : q)) }; }, [+(process.env.QUALIDADE || .82), +(process.env.QUALIDADE || .77), +(process.env.QUALIDADE || .66), +(process.env.QUALIDADE || .58), +(process.env.QUALIDADE || .62), +(process.env.QUALIDADE || .6)]); // a quarta é só das figuras novas; a de `depois`, só do que se vê em movimento
    if (erros) throw new Error('figura com erro: folhas não gravadas');
    fs.mkdirSync(destino, { recursive: true }); for (const f of fs.readdirSync(destino)) if (/^folha-\d+\.webp$/.test(f)) fs.rmSync(path.join(destino, f));
    r.imgs.forEach((u, i) => { const f = r.indice.folhas[i]; console.log(f.arquivo, `${f.largura} x ${f.altura}`, grava(path.join(destino, f.arquivo), u), `ocupada ${(r.uso[i] * 100).toFixed(0)}%`); });
    fs.writeFileSync(path.join(destino, 'indice.json'), JSON.stringify(r.indice) + '\n'); console.log(Object.keys(r.indice.figuras).length, 'figuras');
  }
} finally { await navegador.close(); servidor.close(); }
console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s'); if (erros) process.exitCode = 1;
