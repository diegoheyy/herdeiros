// Base das figuras do MVP. Reaproveita o traço, a paleta e a vista da prova (arte/prova/comum).
//
// LISTA[nome] = { modo, ms, quadros: [{ d, s, foto, igual }] }
//   d(t)   desenha com o traço, com o apoio no ponto (0, 0)
//   s(ts)  desenha a sombra do chão, também com o apoio em (0, 0)
//   foto() devolve { im, ox, oy } de um modelo 3D, no lugar de d
//   igual  repete outro quadro da mesma lista (ida e volta do balanço)
//   base   usa a imagem de outro quadro, `sobe` px mais alta, com os recortes de sobre() desenhados por cima
(function (g) {
  const { P, SOMBRA, COR: C, rng, ZH } = g.CENA; const { sombra, luz, mistura, elipse, casco } = g.T; const PI = Math.PI;
  const LISTA = {};
  const K = 2;                                                  // exportação em 2x: quadrado de 256 x 128
  const COR_SOMBRA = '#6d5a78';
  const chapa = { curva: false, r: 0 };                         // mancha sem arredondar

  // ---------- blocos ----------
  const circ = (x, y, r, z = 0, n = 26) => { const s = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; s.push(P(x + r * Math.cos(a), y + r * Math.sin(a), z)); } return s; };
  const sCaixa = (x, y, dx, dy, h, z = 0) => { const b = [[x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy]]; return casco([...b.map(q => P(q[0] + z * SOMBRA[0], q[1] + z * SOMBRA[1])), ...b.map(q => P(q[0] + (z + h) * SOMBRA[0], q[1] + (z + h) * SOMBRA[1]))]); };
  const sCil = (x, y, r, h) => casco([...circ(x, y, r), ...circ(x + h * SOMBRA[0], y + h * SOMBRA[1], r)]);
  const sOval = (x, y, rx, ry) => { const p = P(x, y); return elipse(p[0], p[1], rx, ry); };
  // sombra feita de várias formas numa camada só
  const sombras = (...formas) => ts => { for (const f of formas) ts.mancha(f, COR_SOMBRA, chapa); };

  /** Caixa isométrica com três tons, reflexo e beirada. */
  function caixa(t, x, y, z, dx, dy, dz, cor, o = {}) {
    const topo = [P(x, y, z + dz), P(x + dx, y, z + dz), P(x + dx, y + dy, z + dz), P(x, y + dy, z + dz)];
    const esq = [P(x, y + dy, z + dz), P(x + dx, y + dy, z + dz), P(x + dx, y + dy, z), P(x, y + dy, z)];
    const dir = [P(x + dx, y + dy, z + dz), P(x + dx, y, z + dz), P(x + dx, y, z), P(x + dx, y + dy, z)];
    const w0 = { w: 0, r: 0, trem: 0 };
    t.forma(esq, { cor: o.esq || mistura(cor, sombra(cor), .28), ...w0 }); t.forma(dir, { cor: o.dir || sombra(cor), ...w0 }); t.forma(topo, { cor: o.topo || luz(cor, .3), ...w0 });
    if (o.dentro) { const c = t.c; c.save(); t.caminho([topo[0], topo[1], dir[2], dir[3], esq[3], topo[3]]); c.clip(); o.dentro({ topo, esq, dir }); c.restore(); }
    const wi = o.wi ?? t.w; t.linha([topo[3], topo[2], topo[1]], { w: wi, trem: .5 }); t.linha([topo[2], esq[2]], { w: wi, trem: .5 });
    t.forma([topo[0], topo[1], dir[2], dir[3], esq[3], topo[3]], { w: o.w ?? t.W, r: o.r ?? 2.5 });
  }

  /** Cilindro ou balde em pé. rb = raio de baixo, rc = de cima, em px. o.dentro(c) pinta por dentro do contorno. */
  function tubo(t, cx, base, rb, rc, h, cor, o = {}) {
    const a = o.a ?? .5, ct = base - h; const lado = [...elipse(cx, base, rb, rb * a, 0, 0, PI, 16), ...elipse(cx, ct, rc, rc * a, 0, PI, 2 * PI, 16)];
    t.forma(lado, { cor, r: 0, w: o.w ?? t.W, trem: .5, dentro: () => { o.dentro && o.dentro(); t.c.save(); t.c.globalCompositeOperation = 'multiply'; t.mancha([[cx + rc * .3, ct - rc], [cx + rc * 2, ct - rc], [cx + rc * 2, base + rb], [cx + rb * .35, base + rb]], '#ccc6d8', chapa); t.c.restore(); if (o.reflexo !== false) t.linha([[cx - rc * .68, ct + h * .2], [cx - rb * .68, base - h * .12]], { w: o.wr ?? 3.4, cor: luz(cor, .7), trem: .2 }); } });
    if (o.topo) t.forma(elipse(cx, ct, rc, rc * a), { cor: o.topo, r: 0, w: 1.9, trem: .3 });
    if (o.oco) t.forma(elipse(cx, ct + .5, rc * .82, rc * a * .8), { cor: o.oco, r: 0, w: 1.3, trem: .3, sombra: [elipse(cx - rc * .35, ct - rc * a * .3, rc * .8, rc * a * .85)] });
    return { cx, ct, base };
  }
  /** Faixa que dá a volta num tubo (rótulo, aro). de e ate: 0 embaixo, 1 em cima. */
  const faixa = (cx, base, rb, rc, h, de, ate, a = .5) => { const e = k => { const r = rb + (rc - rb) * k; return elipse(cx, base - h * k, r + 1, r * a, 0, 0, PI, 14); }; return [...e(de), ...e(ate).reverse()]; };
  /** Desenha com outro centro, giro e escala, sem engrossar o traço. */
  function em(t, x, y, giro, f, k = 1) { const c = t.c, W = t.W, w = t.w; c.save(); c.translate(x, y); c.rotate(giro); if (k !== 1) { c.scale(k, k); t.W = W / k; t.w = w / k; } f(); t.W = W; t.w = w; c.restore(); }
  /** Bolha irregular, para mancha e torrão. */
  const bolha = (r, x, y, rx, ry, n = 9, amp = .22) => { const s = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = 1 + (r() - .5) * 2 * amp; s.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return s; };
  const capim = (t, x, y, k, cor, n = 3) => { for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : (i / (n - 1) - .5) * 2; t.folha(x + u * 4 * k, y, -PI / 2 + u * .6, (20 + t.r() * 7 - Math.abs(u) * 4) * k, 2.6 * k, g.T.varia(cor, t.r, 9), { k: u * .5, w: 1.1, nervura: false }); } };

  // ---------- quadro pronto ----------
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** Corta as sobras transparentes. Devolve { im, x, y } com o canto em relação à tela original, ou null. */
  function apara(c) {
    const { width: w, height: h } = c, d = new Uint32Array(c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data.buffer);
    let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x] >>> 24 > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    if (x1 < 0) return null; const s = tela(x1 - x0 + 1, y1 - y0 + 1); s.getContext('2d', { willReadFrequently: true }).drawImage(c, -x0, -y0);
    return { im: s, x: x0, y: y0, encosta: x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1 };
  }
  function pinta(f, semente, [w, h, ox, oy]) { const c = tela(w * K, h * K), x = c.getContext('2d', { willReadFrequently: true }); x.scale(K, K); x.translate(ox, oy); f(new g.Traco(x, semente)); return { c, ox: ox * K, oy: oy * K }; }
  /** Entorta a figura pronta como o vento: a base fica parada e a ponta anda `dx` px. */
  function vento(c, base, altura, dx) { const s = tela(c.width, c.height), x = s.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; for (let y = 0; y < c.height; y++) { const a = Math.max(0, (base - y) / altura); x.drawImage(c, 0, y, c.width, 1, dx * a ** 1.6, y, c.width, 1); } return s; }

  const espera = {};
  /** Um quadro da LISTA vira { im, apoio, sombra }. */
  function quadro(nome, i) {
    const chave = nome + i; if (espera[chave]) return espera[chave]; const f = LISTA[nome], q = f.quadros[i], area = q.area || f.area || [360, 360, 180, 260]; if (q.base !== undefined) { const b = quadro(nome, q.base), alto = p => ({ x: p.x, y: p.y + q.sobe * K }); return (espera[chave] = { im: b.im, apoio: alto(b.apoio), sombra: b.sombra, sobre: q.sobre().map(s => ({ im: s.im, apoio: alto(s.apoio) })) }); } const semente = q.semente ?? f.semente ?? 7;
    let b; if (q.foto) { const r = q.foto(); b = { c: r.im, ox: r.ox, oy: r.oy }; } else b = pinta(q.d, semente, area);
    if (q.vento) b.c = vento(b.c, b.oy, q.altura * K, q.vento * K);
    const a = apara(b.c); if (a.encosta) console.error(nome, i, 'encosta na borda da área de desenho');
    const s = q.s || f.s; let so = null; if (s) { const p = pinta(s, 3, q.area || f.area || [360, 360, 180, 260]); if (f.soSombraVisivel) { const x = p.c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(b.c, 0, 0); } const as = apara(p.c); if (as) so = { im: as.im, apoio: { x: p.ox - as.x, y: p.oy - as.y } }; }
    return (espera[chave] = { im: a.im, apoio: { x: b.ox - a.x, y: b.oy - a.y }, sombra: so });
  }
  g.MVP = { LISTA, K, COR_SOMBRA, chapa, circ, sCaixa, sCil, sOval, sombras, caixa, tubo, faixa, em, bolha, capim, tela, apara, pinta, quadro };
})(window);
