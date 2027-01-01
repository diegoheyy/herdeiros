// Junta os quadros prontos em folhas e escreve o índice do contrato (src/contratos/figuras.ts).
(function (g) {
  const { LISTA, K, tela, quadro } = g.MVP; const LADO = 2048, FOLGA = 4;
  /** Largura das folhas de um grupo pequeno: menos memória na placa. As outras são de `LADO`. */
  const LARGURA = { natureza: 1024 };
  /** Encaixe por retângulos livres: cada peça vai onde sobra menos. */
  class Encaixe {
    constructor(w, h) { this.livres = [{ x: 0, y: 0, w, h }]; this.fundo = 0; }
    melhor(w, h) { let m = null; for (const f of this.livres) if (w <= f.w && h <= f.h) { const n = Math.min(f.w - w, f.h - h), n2 = Math.max(f.w - w, f.h - h); if (!m || n < m.n || (n === m.n && n2 < m.n2)) m = { x: f.x, y: f.y, w, h, n, n2 }; } return m; }
    poe(q) { const s = []; for (const f of this.livres) { if (q.x >= f.x + f.w || q.x + q.w <= f.x || q.y >= f.y + f.h || q.y + q.h <= f.y) { s.push(f); continue; }
        if (q.x > f.x) s.push({ x: f.x, y: f.y, w: q.x - f.x, h: f.h }); if (q.x + q.w < f.x + f.w) s.push({ x: q.x + q.w, y: f.y, w: f.x + f.w - q.x - q.w, h: f.h });
        if (q.y > f.y) s.push({ x: f.x, y: f.y, w: f.w, h: q.y - f.y }); if (q.y + q.h < f.y + f.h) s.push({ x: f.x, y: q.y + q.h, w: f.w, h: f.y + f.h - q.y - q.h }); }
      this.livres = s.filter((a, i) => !s.some((b, j) => i !== j && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.w !== b.w || a.h !== b.h || a.x !== b.x || a.y !== b.y))); this.fundo = Math.max(this.fundo, q.y + q.h); }
  }
  const marca = im => { const d = new Uint32Array(im.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, im.width, im.height).data.buffer); let h = 2166136261; for (let i = 0; i < d.length; i += 1) h = Math.imul(h ^ d[i], 16777619); return im.width + 'x' + im.height + ':' + h; };
  // `depois`: folha à parte, que o jogo pode baixar com ele já aberto, e menor, porque o que está nela só aparece em movimento
  const MENOR = .625; const encolhe = ({ im, apoio, ...r }) => { const w = Math.ceil(im.width * MENOR), h = Math.ceil(im.height * MENOR), c = tela(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, im.width * MENOR, im.height * MENOR); return { ...r, im: c, apoio: { x: apoio.x * MENOR, y: apoio.y * MENOR }, ...(r.sombra ? { sombra: encolhe(r.sombra) } : {}), ...(r.sobre ? { sobre: r.sobre.map(encolhe) } : {}) }; };
  const arr = v => Math.round(v * 100) / 100;

  /** Percorre todos os quadros de uma figura, inclusive os das móveis. */
  function quadrosDe(nome) { const f = LISTA[nome]; return f.quadros.map((q, i) => { const r = quadro(nome, q.igual ?? i); return f.depois && (!f.grupo || f.grupo === 'giro' || f.grupo === 'campo' || f.grupo === 'fabricas' || f.grupo === 'natureza') ? encolhe(r) : r; }); }

  function monta(nomes = Object.keys(LISTA)) {
    // peças iguais (sombra repetida, ida e volta do balanço) entram uma vez só
    const pecas = new Map(), usos = []; const registra = (im, folhaDe) => { const m = folhaDe + marca(im); if (!pecas.has(m)) pecas.set(m, { im, dono: folhaDe }); return m; };
    for (const nome of nomes) { const qs = quadrosDe(nome).map(q => ({ q, a: registra(q.im, ''), b: q.sombra && registra(q.sombra.im, ''), s: (q.sobre || []).map(r => registra(r.im, '')) })); usos.push({ nome, qs }); }
    // a folha é da figura inteira: primeiro as maiores
    const custo = u => { const v = new Set(); let s = 0, m = 0; for (const { a, b, s: sobre } of u.qs) for (const k of [a, b, ...sobre]) if (k && !v.has(k)) { v.add(k); const im = pecas.get(k).im; s += im.width * im.height; m = Math.max(m, im.width, im.height); } return [m, s]; };
    // o que é `novo` (a figura toda, ou só alguns quadros dela) entra depois: assim os recortes que já existiam não saem do lugar.
    // quadro novo de figura antiga vai na frente, porque só serve a folha dela
    const vez = usos.flatMap(u => { const eNovo = (_, i) => LISTA[u.nome].novo || LISTA[u.nome].quadros[i].novo; return [{ u, novo: false, qs: u.qs.filter((q, i) => !eNovo(q, i)) }, { u, novo: true, qs: u.qs.filter(eNovo) }]; }).filter(v => v.qs.length);
    vez.forEach(v => { [v.lado, v.area] = custo(v); }); const GRUPOS = ['sede', 'giro', 'descanso', 'campo', 'fabricas', 'natureza']; const inicio = {}; const ordem = v => LISTA[v.u.nome].grupo ? 6 + GRUPOS.indexOf(LISTA[v.u.nome].grupo) : LISTA[v.u.nome].bichos ? 5 : LISTA[v.u.nome].gente ? 4 : LISTA[v.u.nome].depois ? 3 : !v.novo ? 0 : LISTA[v.u.nome].novo ? 2 : 1; vez.sort((a, b) => ordem(a) - ordem(b) || (ordem(a) >= 3 ? b.area - a.area : 0) || b.lado - a.lado || b.area - a.area);
    const folhas = [];
    // figura que ganhou quadro demais para a folha dela (`muda`): devolve o lugar e entra de novo, inteira, onde couber
    let deDepois = -1, daGente = -1, dosBichos = -1; const soltas = new Set(); for (const { u, qs, novo } of vez) {
      if (LISTA[u.nome].depois && deDepois < 0) deDepois = folhas.length;
      // a gente tem folha só dela: o jogo a baixa quando há ajudante
      if (LISTA[u.nome].gente && daGente < 0) daGente = folhas.length;
      // e os bichos também: só quem tem bicho baixa
      if (LISTA[u.nome].bichos && dosBichos < 0) dosBichos = folhas.length;
      if (novo && LISTA[u.nome].muda) { if (soltas.has(u)) continue; soltas.add(u); const f = folhas[u.folha]; for (const k of new Set(u.qs.flatMap(({ a, b }) => [a, b]))) if (f.onde.has(k)) { f.enc.livres.push(f.onde.get(k)); f.onde.delete(k); } u.folha = undefined; qs.splice(0, qs.length, ...u.qs); }
      const grupo = LISTA[u.nome].grupo; if (grupo) inicio[grupo] ??= folhas.length;
      const chaves = [...new Set(qs.flatMap(({ a, b, s }) => b ? [a, b, ...s] : [a, ...s]))].sort((a, b) => pecas.get(b).im.height - pecas.get(a).im.height);
      for (let i = u.folha ?? (grupo ? inicio[grupo] : LISTA[u.nome].bichos ? dosBichos : LISTA[u.nome].gente ? daGente : LISTA[u.nome].depois ? deDepois : 0); ; i++) { if (u.folha !== undefined && i !== u.folha) throw new Error('os quadros novos não couberam na folha de ' + u.nome);
        const largo = LARGURA[grupo] ?? LADO;
        if (!folhas[i]) folhas[i] = { largo, enc: new Encaixe(largo, LADO), onde: new Map() };
        const f = folhas[i], enc = new Encaixe(f.largo, LADO); enc.livres = f.enc.livres; enc.fundo = f.enc.fundo; const novo = new Map(); let ok = true;
        for (const k of chaves) { if (f.onde.has(k)) continue; const im = pecas.get(k).im, m = enc.melhor(im.width + FOLGA, im.height + FOLGA); if (!m) { ok = false; break; } enc.poe(m); novo.set(k, m); }
        if (ok) { f.enc = enc; for (const [k, m] of novo) f.onde.set(k, m); u.folha = i; break; } if (i > 16) throw new Error('não coube: ' + u.nome);
      }
    }
    const telas = folhas.map(f => { const h = Math.min(LADO, Math.ceil(f.enc.fundo / 64) * 64), c = tela(f.largo, h), x = c.getContext('2d'); for (const [k, m] of f.onde) x.drawImage(pecas.get(k).im, m.x + FOLGA / 2, m.y + FOLGA / 2); return c; });
    const indice = { formato: 1, folhas: telas.map((c, i) => { const grupo = Object.keys(inicio).reverse().find(n => i >= inicio[n]); const F = { arquivo: `folha-${i + 1}.webp`, largura: c.width, altura: c.height }; if (grupo) return { ...F, pixelsPorQuadrado: 128 * K * (grupo === 'giro' || grupo === 'campo' || grupo === 'fabricas' || grupo === 'natureza' ? MENOR : 1), depois: true, grupo: grupo === 'descanso' || grupo === 'campo' || grupo === 'fabricas' || grupo === 'natureza' ? grupo : 'sede' }; return { ...F, ...(deDepois >= 0 && i >= deDepois ? { pixelsPorQuadrado: 128 * K * MENOR, depois: true, ...(dosBichos >= 0 && i >= dosBichos ? { bichos: true } : daGente >= 0 && i >= daGente ? { gente: true } : {}) } : { pixelsPorQuadrado: 128 * K }) }; }), figuras: {} };
    for (const u of usos.slice().sort((a, b) => nomes.indexOf(a.nome) - nomes.indexOf(b.nome))) {
      const { onde } = folhas[u.folha], f = LISTA[u.nome]; const rec = (k, ap) => { const m = onde.get(k), im = pecas.get(k).im; return { x: m.x + FOLGA / 2, y: m.y + FOLGA / 2, largura: im.width, altura: im.height, apoio: { x: arr(ap.x), y: arr(ap.y) } }; };
      const qs = u.qs.map(({ q, a, b, s }) => ({ ...rec(a, q.apoio), ...(b ? { sombra: rec(b, q.sombra.apoio) } : {}), ...(s.length ? { sobre: s.map((k, i) => rec(k, q.sobre[i].apoio)) } : {}) }));
      if (f.modo === 'movel') { const sequencias = {}; for (const [n, s] of Object.entries(f.sequencias)) { const { dir, ...resto } = s; sequencias[n] = { ...resto, direcoes: Object.fromEntries(Object.entries(dir).map(([d, l]) => [d, l.map(i => qs[i])])) }; } indice.figuras[u.nome] = { modo: 'movel', folha: u.folha, sequencias }; }
      else indice.figuras[u.nome] = { modo: f.modo, folha: u.folha, ...(f.ms ? { msPorQuadro: f.ms } : {}), quadros: qs };
    }
    return { telas, indice, uso: folhas.map((f, i) => { let s = 0; for (const m of f.onde.values()) s += m.w * m.h; return s / (f.largo * LADO); }) };
  }

  /** Mostruário para conferir: figuras lado a lado, com a sombra, sobre o chão. */
  function mostra(nomes, { k = 1, fundo = C => C, larg = 1500, cor = '#dfe0bf', cruz = false } = {}) {
    const itens = nomes.flatMap(n => { const v = new Set(); return LISTA[n].quadros.map((q, i) => ({ n, i, q })).filter(({ q }) => q.igual === undefined).map(({ n, i }) => ({ n, i, q: quadro(n, i) })); }); const m = 14; let x = m, y = m, alto = 0; const pos = [];
    for (const it of itens) { const { q } = it, s = q.sombra; const e = s ? Math.max(q.apoio.x, s.apoio.x) : q.apoio.x, d = Math.max(q.im.width - q.apoio.x, s ? s.im.width - s.apoio.x : 0), c = s ? Math.max(q.apoio.y, s.apoio.y) : q.apoio.y, b = Math.max(q.im.height - q.apoio.y, s ? s.im.height - s.apoio.y : 0); const w = (e + d) * k / K, h = (c + b) * k / K; if (x + w > larg - m) { x = m; y += alto + m; alto = 0; } pos.push([it, x + e * k / K, y, c, h]); x += w + m; alto = Math.max(alto, h); }
    const c = tela(larg, Math.ceil(y + alto + m)), g2 = c.getContext('2d'); g2.fillStyle = cor; g2.fillRect(0, 0, c.width, c.height); g2.imageSmoothingQuality = 'high'; const z = k / K;
    for (const [{ q }, X, Y, cy] of pos) { const Y0 = Y + cy * z; if (q.sombra) { g2.globalAlpha = .27; g2.globalCompositeOperation = 'multiply'; g2.drawImage(q.sombra.im, X - q.sombra.apoio.x * z, Y0 - q.sombra.apoio.y * z, q.sombra.im.width * z, q.sombra.im.height * z); g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over'; } g2.drawImage(q.im, X - q.apoio.x * z, Y0 - q.apoio.y * z, q.im.width * z, q.im.height * z); for (const r of q.sobre || []) g2.drawImage(r.im, X - r.apoio.x * z, Y0 - r.apoio.y * z, r.im.width * z, r.im.height * z); if (cruz) { g2.fillStyle = '#e0218a'; g2.fillRect(X - 3, Y0 - .5, 7, 1); g2.fillRect(X - .5, Y0 - 3, 1, 7); } }
    return c;
  }
  g.FOLHAS = { monta, mostra };
})(window);
