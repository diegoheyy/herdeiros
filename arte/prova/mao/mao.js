// A mão do jogador. Silhueta única (palma + dedos com encaixe suave), uma sombra só, quase sem linha interna.
// Coordenadas em px do lote, y para baixo. No punho, o cabo passa pela vertical x = 0.
(function (g) {
  const { COR: C } = g.CENA; const { sombra, luz, elipse, curva } = g.T; const PI = Math.PI;
  // ---------- forma: cápsulas somadas com encaixe suave, contorno tirado por marcha de quadrados ----------
  const cap = (p, [x0, y0, x1, y1, r0, r1 = r0]) => { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / l)); return Math.hypot(p[0] - x0 - dx * t, p[1] - y0 - dy * t) - (r0 + (r1 - r0) * t); };
  const suave = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  function silhueta(corpo, dedos, k = 12) { // dedos entre si não se fundem: ficam as covinhas
    const f = p => { let a = 1e9, b = 1e9; for (const c of corpo) a = suave(a, cap(p, c), 14); for (const c of dedos) b = suave(b, cap(p, c), 1.5); return suave(a, b, k); };
    const todos = [...corpo, ...dedos], x0 = Math.min(...todos.map(c => Math.min(c[0], c[2]) - 45)), y0 = Math.min(...todos.map(c => Math.min(c[1], c[3]) - 45)), x1 = Math.max(...todos.map(c => Math.max(c[0], c[2]) + 45)), y1 = Math.max(...todos.map(c => Math.max(c[1], c[3]) + 45)); const s = 1.5, nx = Math.ceil((x1 - x0) / s), ny = Math.ceil((y1 - y0) / s);
    const v = new Float32Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f([x0 + i * s, y0 + j * s]);
    const at = (i, j) => v[j * (nx + 1) + i], liga = new Map(), pos = new Map(); const e = (i, j, h) => { const q = `${i},${j},${h}`; if (!pos.has(q)) { const a = at(i, j), b = h ? at(i + 1, j) : at(i, j + 1), t = a / (a - b); pos.set(q, h ? [x0 + (i + t) * s, y0 + j * s] : [x0 + i * s, y0 + (j + t) * s]); } return q; };
    const une = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { if (!liga.has(p)) liga.set(p, []); liga.get(p).push(q); } };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = [at(i, j) < 0, at(i + 1, j) < 0, at(i + 1, j + 1) < 0, at(i, j + 1) < 0], l = []; if (c[0] !== c[1]) l.push(e(i, j, 1)); if (c[1] !== c[2]) l.push(e(i + 1, j, 0)); if (c[2] !== c[3]) l.push(e(i, j + 1, 1)); if (c[3] !== c[0]) l.push(e(i, j, 0)); for (let m = 0; m + 1 < l.length; m += 2) une(l[m], l[m + 1]); }
    let melhor = []; const visto = new Set(); for (const ini of liga.keys()) { if (visto.has(ini)) continue; const cam = []; let a = ini, ant = null; while (a && !visto.has(a)) { visto.add(a); cam.push(pos.get(a)); const n = liga.get(a).filter(q => q !== ant && !visto.has(q)); ant = a; a = n[0]; } if (cam.length > melhor.length) melhor = cam; } return melhor.filter((_, i) => i % 2 === 0);
  }

  // ---------- as quatro versões ----------
  const VER = {
    A: { nome: 'Simples', nota: 'sem manga, 3 dedos', n: 3, pele: '#fbcab5', som: '#efab95', gordo: 1 },
    B: { nome: 'Com manga', nota: '4 dedos, punho dobrado', n: 4, pele: '#fbcab5', som: '#efab95', gordo: 1, manga: 1 },
    C: { nome: 'Luva de jardim', nota: 'luva creme, punho azul', n: 3, pele: '#f6e7c6', som: '#d9c3a0', gordo: 1.04, luva: 1 },
    D: { nome: 'Bebê', nota: 'mais redonda, dedinhos curtos', n: 4, pele: '#fdd0bd', som: '#f3b09c', gordo: 1.1, bebe: 1 }
  };
  const roda = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  // risco entre dois dedos: nasce exatamente na covinha e entra pouco na mão
  function covinha([ax, ay, ar], [bx, by, br], alvo, len) { const d = Math.hypot(bx - ax, by - ay), a = (ar * ar - br * br + d * d) / 2 / d, h = Math.sqrt(Math.max(0, ar * ar - a * a)), ux = (bx - ax) / d, uy = (by - ay) / d; const c = [1, -1].map(q => [ax + ux * a - uy * h * q, ay + uy * a + ux * h * q]).sort((p, q) => Math.hypot(q[0] - alvo[0], q[1] - alvo[1]) - Math.hypot(p[0] - alvo[0], p[1] - alvo[1]))[0]; const l = Math.hypot(alvo[0] - c[0], alvo[1] - c[1]), e = q => [c[0] + (alvo[0] - c[0]) / l * q, c[1] + (alvo[1] - c[1]) / l * q]; return [e(1), e(len)]; }
  // forma de cada pose: corpo, dedos, polegar (linha por cima), riscos e direção do braço
  function pose(v, nome) {
    const b = v.bebe, braco = v.manga || v.luva;
    if (nome === 'aponta') { // de costas, indicador para cima; depois o conjunto gira
      const ind = b ? [-13, -14, -15, -43, 13, 12.5] : [-13, -18, -17, -62, 12.5, 11]; const curl = v.n === 3 ? [[7, -27, 13.5], [28, -15, 13]] : b ? [[5, -27, 11.5], [22, -21, 11.5], [35, -7, 10.5]] : [[4, -29, 11], [20, -23, 11.2], [33, -9, 10.5]];
      const pol = b ? [-20, 10, -37, 2, 12, 11.5] : [-18, 10, -39, 1, 12, 9.8]; const corpo = [b ? [0, 5, 8, 7, 31] : [-3, 5, 9, 7, 27.5]]; if (braco) corpo.push([6, 20, 9, 46, 18]);
      const riscos = curl.slice(1).map((c, i) => covinha(curl[i], c, [4, 4], 10)); return { corpo, dedos: [ind, ...curl.map(([x, y, r]) => [x * .6, y * .4, x, y, r]), pol], riscos, polegar: null, braco: [[6, 20], [9.5, 52]] };
    }
    // punho fechado no cabo: palma à direita, dedos dobrando para a esquerda, polegar por cima
    const ys = v.n === 3 ? [[-7, 13, -21], [14, 13.2, -23], [33, 11, -16]] : b ? [[-8, 10.5, -14], [7, 10.8, -17], [22, 10.5, -16], [35, 9, -10]] : [[-10, 10.3, -19], [5, 10.8, -23], [20, 10.5, -21], [33, 9, -14]];
    const dedos = ys.map(([y, r, x]) => [8, 12 + (y - 12) * .8, x, y, r]); const corpo = [b ? [17, 7, 19, 12, 31] : [14, 6, 18, 13, 26.5]]; if (braco) corpo.push([24, -4, 47, -25, 18]);
    const pol = b ? [20, -14, -2, -28, 13, 12.5] : [20, -14, -8, -29, 13, 11]; const riscos = ys.slice(1).map((q, i) => covinha([ys[i][2], ys[i][0], ys[i][1]], [q[2], q[0], q[1]], [30, 12], b ? 7 : 9));
    return { corpo, dedos: [...dedos, pol], riscos, polegar: pol, braco: [[27, -7], [55, -31]] };
  }
  const W = 2.5;
  function carne(t, v, p, o = {}) { // preenche, sombreia de uma vez e contorna
    const s = silhueta(p.corpo, p.dedos), c = t.c; const q = t.treme(s, true, .35); t.caminho(q); c.fillStyle = v.som; c.fill(); c.save(); t.caminho(q); c.clip(); c.translate(-6.5, -7); t.caminho(q); c.fillStyle = v.pele; c.fill(); c.restore();
    c.save(); t.caminho(q); c.clip();
    if (v.luva) for (const [x, y] of p.polegar ? [[8, 2], [26, -6], [22, 12], [38, 6], [8, 22], [27, 30]] : [[-12, 2], [4, -8], [20, 0], [4, 12], [22, 17], [-10, 20], [8, 30]]) t.mancha(elipse(x, y, 3.6, 3.6), '#a9c3b0', { curva: false, r: 0 });
    c.restore();
    t.risca(q, W, C.traco, true); for (const r of p.riscos) t.linha(r, { w: 1.7, trem: .1 });
    if (p.polegar) { // só a ponta e a borda de baixo do polegar: é o que o faz ser lido como polegar
      const [x0, y0, x1, y1, r0, r1] = p.polegar, a = Math.atan2(y1 - y0, x1 - x0), arc = []; for (let i = 0; i <= 12; i++) { const an = a - PI * .5 + (i / 12) * PI * .5; arc.push([x1 + Math.cos(an) * r1, y1 + Math.sin(an) * r1]); } const n = [Math.cos(a - PI / 2), Math.sin(a - PI / 2)]; const ini = [x1 + (x0 - x1) * .72 + n[0] * r0 * .95, y1 + (y0 - y1) * .72 + n[1] * r0 * .95]; c.save(); t.caminho(q); c.clip(); t.linha([ini, ...arc], { w: 2, trem: .15 }); c.restore(); }
    if (v.manga || v.luva) punho(t, v, p.braco); if (v.bebe) for (const [x, y] of p.polegar ? [[8, 5], [10, 19]] : [[6, -9], [20, -5]]) t.linha([[x - 2.5, y - 1], [x, y + 1.5], [x + 3, y]], { curva: true, w: 1.6, cor: '#d98d78', trem: .1 });
  }
  // a manga abraça o pulso: a boca é curva e o pulso sai de dentro dela
  function punho(t, v, [a, b]) { const an = Math.atan2(b[1] - a[1], b[0] - a[0]); const c = t.c; c.save(); c.translate(...a); c.rotate(an); const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cm = v.luva ? '#9bb9c2' : '#9bb9c2', cp = v.luva ? '#7c9fab' : '#fbf3e0'; const som = q => sombra(q, .9);
    const faixa = (x, w, h0, h1, cor, bojo = 6) => { const lado = (cx, h, a0, a1) => { const q = []; for (let i = 0; i <= 10; i++) { const m = a0 + (a1 - a0) * i / 10; q.push([cx + Math.cos(m) * bojo, Math.sin(m) * h]); } return q; }; const pts = [...lado(x + 2, h0, -PI / 2, -PI * 1.5), ...lado(x + w, h1, PI / 2, -PI / 2)]; const baixo = Math.sin(an) > 0 ? -1 : 1; t.forma(pts, { cor, r: 4, w: W, trem: .3, curvaS: false, sombra: [[[x - 12, baixo * h0 * .4], [x + w + 14, baixo * h1 * .4], [x + w + 14, baixo * 40], [x - 12, baixo * 40]]], corS: som(cor) }); };
    if (v.manga) { faixa(L * .62, 26, 23, 21, cm, 7); for (const x of [L * .62 + 13, L * .62 + 22]) t.linha([[x - 3, -21], [x + 5, 0], [x - 3, 21]], { curva: true, w: 2.6, cor: '#c3d6da' }); faixa(L * .34, 13, 25, 25.5, cp, 7); }
    else { faixa(L * .42, 22, 22, 25, cm, 7); for (const x of [L * .42 + 7, L * .42 + 14]) t.linha([[x - 6, -20], [x - 1, 0], [x - 6, 20]], { curva: true, w: 1.6, cor: '#6f95a3' }); }
    c.restore(); }

  // ---------- objetos ----------
  // regador com alça atrás: x = 0 é onde a mão segura
  function regador(t) { const z = '#a9c0c6', e = '#84a0a9'; const bx = -84;
    const bico = [[bx - 26, 24], [bx - 74, -20], [bx - 82, -13], [bx - 28, 44]]; t.forma(bico, { cor: sombra(z, .55), r: 4, w: W }); t.forma([[bx - 72, -35], [bx - 94, -18], [bx - 89, -4], [bx - 65, -22]], { cor: luz(z, .45), r: 5, w: W });
    // alça: C grande, passa por dentro do punho
    const al = [[bx + 22, -14], [bx + 38, -42], [-22, -52], [-2, -38], [2, -8], [0, 26], [-16, 48], [bx + 30, 36]]; { const q = t.prep(al, { curva: true, trem: .3 }, false), c = t.c; c.lineCap = c.lineJoin = 'round'; for (const [w, cor] of [[12.4, C.traco], [7.6, z]]) { c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = w; c.strokeStyle = cor; c.stroke(); } }
    t.forma([...elipse(bx, 40, 37, 14, 0, 0, PI, 16), ...elipse(bx, -14, 31, 12, 0, PI, 2 * PI, 16)], { cor: z, r: 0, w: W, curvaS: false, sombra: [[[bx + 12, -40], [bx + 60, -40], [bx + 60, 70], [bx + 16, 70]]] }); t.linha(elipse(bx, 27, 36, 13.5, 0, .12, PI - .12, 14), { w: 1.7, cor: e }); t.forma(elipse(bx, -14, 31, 12), { cor: '#cfe0e2', r: 0, w: 2 }); t.forma(elipse(bx, -12, 25, 8.5), { cor: '#8fb6c4', r: 0, w: 1.4 }); t.linha([[bx - 24, 4], [bx - 25, 20]], { w: 4, cor: '#d8e6e6' }); }
  function gotas(t, X, Y, q) { for (const [a, b, l] of q) t.forma([[X + a, Y + b - l], [X + a + 4.2, Y + b + l * .2], [X + a, Y + b + l * .55], [X + a - 4.2, Y + b + l * .2]], { cor: '#a9cfdb', curva: true, w: 1.4, traco: '#5f8794' }); }
  function matoTras(t) { for (const [u, h] of [[-.85, 62], [.8, 60], [-.5, 76], [.5, 74], [-.18, 86], [.18, 82]]) t.folha(u * 3, -18, -PI / 2 + u * .75, h, 6.5, u < 0 ? '#b3bd7d' : '#94a868', { k: u * .55, nervura: false, w: 1.7 }); }
  function raiz(t) { for (const u of [-1, -.4, .3, .95]) t.linha([[u * 7, 52], [u * 13, 64], [u * 17 - 3, 76 - Math.abs(u) * 6]], { curva: true, w: 2, cor: '#8a6a4e' }); t.uniao([elipse(-8, 50, 11, 9), elipse(8, 51, 11, 9), elipse(0, 57, 11, 8)], { cor: '#a98463', w: 2, r: 0 }); for (const [a, b, s] of [[-22, 70, 3.4], [16, 76, 3], [27, 62, 3.6], [-4, 86, 2.8]]) t.forma(elipse(a, b, s, s * .85), { cor: '#a98463', r: 0, w: 1.3 }); }

  // ---------- desenho final: k = escala, X, Y = centro do punho ou ponta do dedo ----------
  function desenha(t, ver, nome, X, Y, k = 1) { const v = VER[ver], p = pose(v, nome), c = t.c; c.save(); c.translate(X, Y); c.scale(k, k);
    if (nome === 'aponta') { c.rotate(-.55); c.translate(16, 58); carne(t, v, p); }
    if (nome === 'rega') { c.rotate(-.2); regador(t); carne(t, v, p); c.rotate(.2); gotas(t, -167, 11, [[0, 0, 12], [-13, 14, 12], [11, 22, 11], [-4, 36, 12], [-20, 44, 10], [12, 50, 10], [-10, 64, 10]]); }
    if (nome === 'arranca') { c.rotate(.1); t.linha([[-1, -30], [0, 52]], { w: 17 }); t.linha([[-1, -30], [0, 52]], { w: 12, cor: '#a5b272' }); t.linha([[2, -30], [2, 50]], { w: 1.5, cor: '#7f925a' }); matoTras(t); raiz(t); carne(t, v, p); for (const [a, b, d, e] of [[-46, 30, -56, 36], [-49, 8, -61, 8], [-44, -14, -54, -21]]) t.linha([[a, b], [d, e]], { w: 2.2 }); }
    c.restore(); }
  g.MAO = { VER, desenha };
})(window);
