// Cenas montadas a partir das folhas prontas (public/figuras), do mesmo jeito que o jogo vai montar.
(function (g) {
  const { tela } = g.MVP, { rng, TW, TH } = g.CENA; const VISTAS = {};
  const carrega = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  let pronto = null; const folhas = () => pronto ||= (async () => { const base = '../../public/figuras/', indice = await (await fetch(base + 'indice.json')).json(); return { indice, im: await Promise.all(indice.folhas.map(f => carrega(base + f.arquivo))) }; })();
  const mundo = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];

  /** Desenha uma lista de { nome, x, y, quadro, seq, dir } em quadrados. camada 'terra' vai antes de tudo; 'mao', depois. */
  async function monta({ w, h, dpr, zoom, centro, itens, fundo, ms }) {
    const { indice, im } = await folhas(); const c = tela(w * dpr, h * dpr), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height);
    const [cx, cy] = mundo(...centro), z = zoom * dpr; const X0 = c.width / 2 - cx * z, Y0 = c.height / 2 - cy * z;
    const doItem = i => { const f = indice.figuras[i.nome]; if (!f) return null; const s0 = f.modo === 'movel' ? f.sequencias[i.seq || 'parada'] : f; const vez = s0.msPorQuadro && ms !== undefined ? Math.floor((ms + (i.v || 0) * 1700) / s0.msPorQuadro) : null; const q = f.modo === 'movel' ? f.sequencias[i.seq || 'parada'].direcoes[i.dir || 'SE'] : f.quadros; return { q: q[(vez ?? i.quadro ?? Math.floor((i.v || 0) * q.length)) % q.length], im: im[f.folha], esc: TW / indice.folhas[f.folha].pixelsPorQuadrado }; };
    const poe = (ctx, r, i, img, esc) => { const [mx, my] = mundo(i.x, i.y), e = esc * z * (i.k || 1); ctx.drawImage(img, r.x, r.y, r.largura, r.altura, X0 + mx * z - r.apoio.x * e, Y0 + my * z - r.apoio.y * e, r.largura * e, r.altura * e); };
    const noChao = i => i.nome.startsWith('terra/') && i.nome !== 'terra/mato'; const terra = itens.filter(noChao).sort((a, b) => a.x + a.y - b.x - b.y), resto = itens.filter(i => !noChao(i)).sort((a, b) => (a.z ?? a.x + a.y) - (b.z ?? b.x + b.y));
    for (const i of terra) { const d = doItem(i); if (d) poe(x, d.q, i, d.im, d.esc); }
    const s = tela(c.width, c.height), sx = s.getContext('2d'); sx.imageSmoothingQuality = 'high'; for (const i of resto) { const d = doItem(i); if (d?.q.sombra) poe(sx, d.q.sombra, i, d.im, d.esc); }
    x.globalAlpha = .27; x.globalCompositeOperation = 'multiply'; x.drawImage(s, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (const i of resto) { const d = doItem(i); if (d) poe(x, d.q, i, d.im, d.esc); }
    return c;
  }
  // só as terras, para procurar costura
  VISTAS['ver-costura'] = async () => { const r = rng(5), itens = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 14; x++) itens.push({ nome: 'terra/' + (x < 4 ? 'seco' : x < 8 ? 'limpo' : y < 5 ? 'preparado' : 'molhado'), x: x + .5, y: y + .5, v: r() }); return monta({ w: 760, h: 520, dpr: 2, zoom: .5, centro: [7, 5], itens, fundo: '#e6e8cc' }); };

  // ---------- o lote inteiro e a sede ----------
  const TRALHAS = ['lata', 'pneu', 'tabua', 'telha', 'garrafa', 'balde', 'caixote', 'bota', 'arame', 'tijolo', 'panela', 'jornal', 'toco', 'pedra', 'roda'];
  function cena(depois, mao) {
    const r = rng(depois ? 31 : 12), l = []; const add = (nome, x, y, o = {}) => l.push({ nome, x, y, v: r(), quadro: undefined, ...o });
    const chaoEm = (x, y) => { const sede = x >= 0 && x < 12 && y >= -12 && y < 0, meu = x >= 0 && x < 12 && y >= 0 && y < 12;
      if (sede && (y === -7 || y === -6) && x < 7 || (!sede && x < 0 && (y === -7 || y === -6))) return 'estradaX'; if (sede) return 'limpo'; if (!meu || !depois) return 'mato';
      const c = canteiro(x, y); return c ? (c.molhado ? 'molhado' : 'preparado') : 'limpo'; };
    // horta: quatro canteiros com caminho de grama entre eles
    function canteiro(x, y) { const A = [[1, 1, 4, 5, 'milho', 3], [6, 1, 5, 4, 'cenoura', 3], [1, 7, 4, 4, 'alface', 3], [6, 6, 5, 2, 'milho', 2], [6, 9, 2, 2, 'cenoura', 1], [8, 9, 3, 1, 'alface', 1], [8, 10, 3, 1, 'alface', 2]]; for (const [a, b, w, h, cultura, fase] of A) if (x >= a && x < a + w && y >= b && y < b + h) return { cultura, fase, molhado: (a === 6 && b > 5) || (cultura === 'cenoura' && x < 9) }; return null; }
    for (let y = -34; y < 42; y++) for (let x = -32; x < 44; x++) { if (Math.abs(x - y - 4) > 21 || Math.abs(x + y - 9) > 62) continue; const t = chaoEm(x, y); const calma = .5 + .3 * Math.sin(x * .8 + 1.3 + Math.sin(y * .5)) + .3 * Math.cos(y * .75 + x * .3); add('terra/' + (t === 'mato' ? 'seco' : t), x + .5, y + .5); const denso = calma * 1.05 + r() * .4 - .32; if (t === 'mato' && denso > 0) add('terra/mato', x + .5, y + .5, { v: Math.min(.999, denso) }); const meu = x >= 0 && x < 12 && y >= 0 && y < 12, sede = x >= 0 && x < 12 && y >= -12 && y < 0;
      if (t === 'mato' && !(x < 0 && y > -9 && y < -4)) { if (r() < (calma > .62 ? .55 : .06)) add('tralha/' + TRALHAS[Math.floor(r() * 15)], x + .5, y + .5); }
      if (meu && depois) { const c = canteiro(x, y); if (c) add(`planta/${c.cultura}/${c.fase}`, x + .5, y + .5, { quadro: Math.floor(r() * 4) }); } }
    const cerca = (x0, y0, x1, y1, velha, pula = () => false) => { for (let x = x0; x < x1; x++) for (const y of [y0, y1]) if (!pula('x', x, y)) add(`cenario/cerca${velha ? '' : 'Nova'}X`, x + .5, y); for (let y = y0; y < y1; y++) for (const x of [x0, x1]) if (!pula('y', x, y)) add(`cenario/cerca${velha ? '' : 'Nova'}Y`, x, y + .5); };
    cerca(0, 0, 12, 12, !depois, (e, x, y) => e === 'x' && y === 0); cerca(0, -12, 12, 0, false, (e, x, y) => e === 'y' && x === 0 && (y === -7 || y === -6) || (e === 'x' && y === 0 && x > 4 && x < 7));
    add('cenario/porteira', 0, -6); const casa = [4, -9.4]; add('cenario/casinha', ...casa); add('cenario/fumaca', ...casa, { z: 99, quadro: 5 }); add('movel/caminhonete', 5, -5.2, { dir: 'SO' });
    for (const [x, y, d, s, q] of [[2.2, -3, 'SE', 'andando', 1], [3.6, -2, 'SO', 'ciscando', 1], [7.7, -2.6, 'NO', 'parada', 0]]) add('movel/galinha', x, y, { dir: d, seq: s, quadro: q });
    if (depois) for (const [x, y, d, s, q] of [[5.5, 5.6, 'SO', 'ciscando', 2], [5.4, 8.4, 'SE', 'andando', 2], [9.4, 8.5, 'SE', 'parada', 0]]) add('movel/galinha', x, y, { dir: d, seq: s, quadro: q });
    if (!depois) { add('cenario/placa', 6, 13.4); } if (mao) add('mao/' + mao[0], mao[1], mao[2], { z: 100 }); return l;
  }
  const CEL = { w: 390, h: 844, dpr: 3, fundo: '#eee5cf' }; const INTEIRO = { ...CEL, zoom: .236, centro: [6.7, 3.9] };
  VISTAS['cena-antes'] = () => monta({ ...INTEIRO, itens: cena(false, ['pano', 5.5, 8.5]) }); VISTAS['cena-depois'] = () => monta({ ...INTEIRO, itens: cena(true, ['cesto', 8.5, 3.5]) });
  VISTAS['perto-antes'] = () => monta({ ...CEL, zoom: .5, centro: [6, 6.5], itens: cena(false, ['pano', 6, 7]) }); VISTAS['perto-depois'] = () => monta({ ...CEL, zoom: .5, centro: [6, 6.5], itens: cena(true, ['regador', 6.6, 8.6]) });
  // na mesma escala da prova aprovada (arte/prova/saida), para pôr lado a lado
  VISTAS['escala-da-prova'] = () => monta({ w: 1080, h: 860, dpr: 1, zoom: 1.12, centro: [4.4, -1.6], fundo: '#eee5cf', itens: cena(true, null) });
  // prova de movimento: 24 quadros de 100 ms
  VISTAS['movimento'] = async () => { const l = []; for (let i = 0; i < 24; i++) { const itens = cena(true, null).map(q => q.seq === 'andando' ? { ...q, x: q.x + (i / 24) * .8 } : q); l.push(await monta({ w: 390, h: 420, dpr: 1.6, zoom: .5, centro: [5.4, 6.2], fundo: '#eee5cf', itens, ms: i * 100 })); } return l; };

  // ---------- todas as figuras num painel ----------
  VISTAS['todas-as-figuras'] = async () => {
    const { indice, im } = await folhas(), L = 1080, c = tela(L, 6000), x = c.getContext('2d'); x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, L, 6000); x.imageSmoothingQuality = 'high'; let y = 20; const TX = '#4a342a', letra = (t, X, Y, n, neg, al = 'center') => { x.font = `${neg ? '700 ' : ''}${n}px "Trebuchet MS", sans-serif`; x.textAlign = al; x.fillStyle = TX; x.fillText(t, X, Y); };
    const por = (nome, q, X, Y, k) => { const f = indice.figuras[nome], r = im[f.folha], z = k / 2; if (q.sombra) { x.save(); x.globalAlpha = .27; x.globalCompositeOperation = 'multiply'; x.drawImage(r, q.sombra.x, q.sombra.y, q.sombra.largura, q.sombra.altura, X - q.sombra.apoio.x * z, Y - q.sombra.apoio.y * z, q.sombra.largura * z, q.sombra.altura * z); x.restore(); } x.drawImage(r, q.x, q.y, q.largura, q.altura, X - q.apoio.x * z, Y - q.apoio.y * z, q.largura * z, q.altura * z); };
    const quadrosDe = (nome, dir, seq) => { const f = indice.figuras[nome]; return f.modo === 'movel' ? f.sequencias[seq || 'parada'].direcoes[dir] : f.quadros; };
    const titulo = t => { letra(t, 24, y + 36, 34, true, 'left'); y += 54; };
    const fila = (n, alt, fundo, l) => { const w = (L - 40 - (n - 1) * 10) / n; l.forEach((q, i) => { const X = 20 + (i % n) * (w + 10), Y = y + Math.floor(i / n) * (alt + 10); x.fillStyle = q.fundo || fundo; x.beginPath(); x.roundRect(X, Y, w, alt, 14); x.fill(); x.save(); x.clip(); q.f(X + w / 2, Y, w); x.restore(); if (q.nome) letra(q.nome, X + w / 2, Y + alt - 12, 21); }); y += Math.ceil(l.length / n) * (alt + 10) + 8; };
    // cabe na caixa: escala pela maior medida, sem passar de kmax
    const cabe = (nome, qs, kmax, larg, alt) => (X, Y) => { const n = qs.length; qs.forEach((q, i) => { const cx = X + (i - (n - 1) / 2) * larg / n, k = Math.min(kmax, (larg / n - 8) / (q.largura / 2), (alt - 50) / (q.altura / 2)); por(nome, q, cx - (q.largura / 2 - q.apoio.x) * k / 2, Y + 12 + (alt - 50) / 2 + (q.apoio.y - q.altura / 2) * k / 2, k); }); };
    const chapado = (terra, X, Y, k, r) => { for (let s = 0; s < 14; s++) for (let a = 0; a < 9; a++) { const b = s - a; if (b < 0 || b > 8) continue; const [mx, my] = mundo(a, b), l = quadrosDe('terra/' + terra); por('terra/' + terra, l[Math.floor(r() * l.length)], X + mx * k, Y + (my - 128) * k, k); } };
    titulo('Terras'); { const r = rng(8); fila(4, 230, '#eee5cf', [['mato', 'mato'], ['limpo', 'limpo'], ['preparado', 'preparada'], ['molhado', 'molhada']].map(([t, n]) => ({ f: (X, Y) => { chapado(t === 'mato' ? 'seco' : t, X, Y + 20, .62, r); if (t === 'mato') chapado('mato', X, Y + 20, .62, r); x.fillStyle = 'rgba(251,243,226,.85)'; x.fillRect(X - 200, Y + 194, 400, 40); }, nome: n }))); }
    titulo('Culturas: semente, broto, crescendo, pronta'); { const r = rng(3); fila(4, 210, C0, ['alface', 'cenoura', 'milho'].flatMap(p => [0, 1, 2, 3].map(f => ({ f: (X, Y) => { chapado(f === 0 ? 'preparado' : 'molhado', X, Y - 60, 1, r); por(`planta/${p}/${f}`, quadrosDe(`planta/${p}/${f}`)[0], X, Y + [122, 122, 138, p === 'milho' ? 168 : 138][f], 1.1); } })))); }
    titulo('Tralhas'); fila(5, 176, '#eee5cf', TRALHAS.map(n => { const qs = quadrosDe('tralha/' + n); return { nome: { tabua: 'tábua' }[n] || n, f: cabe('tralha/' + n, qs, 1.05, 196, 176) }; }));
    titulo('A luva em cada ferramenta'); fila(3, 330, '#dfe3c4', [['livre', 'livre'], ['pano', 'pano'], ['enxada', 'enxada'], ['semente', 'semente'], ['regador', 'regador'], ['cesto', 'cesto']].map(([n, r]) => ({ nome: r, f: cabe('mao/' + n, quadrosDe('mao/' + n), 1.35, 336, 330) })));
    titulo('Cenário'); fila(4, 190, '#dfe3c4', [['cercaNovaX', 'cerca nova'], ['cercaNovaY', 'cerca nova'], ['cercaX', 'cerca velha'], ['cercaY', 'cerca velha']].map(([n, r]) => ({ nome: r, f: cabe('cenario/' + n, quadrosDe('cenario/' + n), 1.1, 240, 190) }))); fila(3, 360, '#dfe3c4', [['porteira', 'porteira'], ['placa', 'placa'], ['casinha', 'casinha']].map(([n, r]) => ({ nome: r, f: cabe('cenario/' + n, quadrosDe('cenario/' + n), 1.25, 336, 360) }))); fila(1, 220, '#cfdcc0', [{ nome: 'fumaça, 8 quadros', f: (X, Y) => quadrosDe('cenario/fumaca').forEach((q, i) => por('cenario/fumaca', q, X + (i - 3.7) * 124 + 60, Y + 172 + 268 * 1.4, 1.4)) }]);
    titulo('Galinha e caminhonete, 4 direções'); const D = ['SE', 'SO', 'NO', 'NE']; fila(1, 440, '#dfe3c4', [{ f: (X, Y) => ['parada', 'andando', 'ciscando'].forEach((s, j) => D.forEach((d, i) => { const qs = [...new Map(quadrosDe('movel/galinha', d, s).map(q => [q.x + ',' + q.y, q])).values()]; qs.forEach((q, k) => por('movel/galinha', q, X - 520 + 42 + i * 260 + k * (s === 'andando' ? 57 : 74), Y + 120 + j * 140, .9)); })) }]); fila(2, 350, '#dfe3c4', D.map(d => ({ f: cabe('movel/caminhonete', quadrosDe('movel/caminhonete', d), 1.2, 510, 350) })));
    const s = tela(L, Math.ceil(y + 10)); s.getContext('2d').drawImage(c, 0, 0); return s;
  }; const C0 = '#9c7556';
  g.CENA_MVP = { VISTAS, monta, mundo };
})(window);
