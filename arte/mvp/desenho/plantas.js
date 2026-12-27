// Três culturas em quatro fases. A regra para ler de longe: a cada fase aparece menos terra, e só a
// fase 3 tem a cor da colheita grande (coração claro da alface, laranja da cenoura, amarelo do milho).
(function (g) {
  const { P, COR: C, rng } = g.CENA; const { sombra, luz, varia, elipse, curva, mistura } = g.T; const { LISTA, chapa, bolha, sombras, sOval, em } = g.MVP; const PI = Math.PI;
  const COVAS = [[-.23, -.23], [.23, -.23], [-.23, .23], [.23, .23]];
  // ---------- fase 0: montinho com semente ----------
  function montinho(t, x, y, k = 1) { const [X, Y] = P(x, y), r = t.r; t.forma([[X - 14 * k, Y + 2], [X - 9 * k, Y - 5 * k], [X, Y - 8 * k], [X + 9 * k, Y - 5 * k], [X + 14 * k, Y + 2], [X + 6 * k, Y + 6 * k], [X - 7 * k, Y + 6 * k]], { cor: '#b38c69', curva: true, w: 1.5, traco: '#6b4c3a', trem: .3, sombra: [[[X + 3, Y - 12], [X + 18, Y - 6], [X + 18, Y + 9], [X - 5, Y + 9], [X + 5, Y - 1]]] }); return [X, Y]; }
  const SEMENTE = {
    alface: (t, X, Y) => { for (const [a, b, q] of [[-4, -3, .5], [3, -4, -.4], [0, 0, .1]]) t.forma(elipse(X + a, Y + b, 3.1, 1.5, q), { cor: '#f1e8cf', r: 0, w: 1, trem: .1 }); },
    cenoura: (t, X, Y) => { for (const [a, b, q] of [[-4, -2, .9], [1, -5, .2], [4, -1, -.7]]) t.forma(elipse(X + a, Y + b, 2.7, 1.8, q), { cor: C.cenoura, r: 0, w: 1, trem: .1 }); },
    milho: (t, X, Y) => { for (const [a, b, q] of [[-4, -2.5, .3], [4, -3, -.3]]) t.forma([[X + a - 3.4, Y + b - 3], [X + a + 3.4, Y + b - 3], [X + a + 2.4, Y + b + 1.6], [X + a, Y + b + 3.6], [X + a - 2.4, Y + b + 1.6]], { cor: C.milho, r: 1.6, w: 1.2, trem: .1 }); },
  };
  // ---------- alface ----------
  const crespa = (cx, cy, rx, ry, n, rot, amp = .11) => { const s = []; for (let i = 0; i < n * 6; i++) { const a = i / (n * 6) * 2 * PI, q = 1 + amp * Math.sin(a * n), px = Math.cos(a) * rx * q, py = Math.sin(a) * ry * q; s.push([cx + px * Math.cos(rot) - py * Math.sin(rot), cy + px * Math.sin(rot) + py * Math.cos(rot)]); } return s; };
  function alface(t, x, y, k, pronta) {
    const [X, Y0] = P(x, y), Y = Y0 - 6 * k, r = t.r; const cor = varia(pronta ? '#b5cd84' : '#93b06c', r, 5), meio = pronta ? '#d6e5a2' : '#abc480';
    const fl = (a, dist, tam, c, w = 1.4) => { const cx = X + Math.cos(a) * dist * k, cy = Y + Math.sin(a) * dist * .58 * k - tam * .1 * k; t.forma(crespa(cx, cy, tam * k, tam * .66 * k, 7, a * .3), { cor: c, r: 0, w, trem: .3, sombra: [crespa(cx + tam * .35 * k, cy + tam * .42 * k, tam * .95 * k, tam * .5 * k, 6, a)], curvaS: false }); t.linha([[X + (cx - X) * .25, Y + (cy - Y) * .25], [cx + (cx - X) * .35, cy + (cy - Y) * .35]], { w: 1.3, cor: pronta ? '#f2f5cd' : '#c9d9a0' }); };
    for (const a of [-1.57, -2.5, -.65]) fl(a, 14, 14, sombra(cor, .4)); for (const a of [PI, 0, 2.45, .7]) fl(a, 15, 14.5, cor); fl(1.57, 13, 15, luz(cor, .15));
    if (!pronta) { for (const a of [-2, -.6, 1.2, 2.6]) fl(a, 6, 8.5, meio, 1.1); return; }
    // o miolo fechado e claro só existe na alface pronta
    for (const a of [-2, -.9, .3, 2.5, 1.5]) fl(a, 7, 10, meio, 1.2);
    const b = [X, Y - 5 * k]; t.forma(crespa(b[0], b[1], 10.5 * k, 8.6 * k, 6, .2, .06), { cor: '#f1f4c4', r: 0, w: 1.6, trem: .2, sombra: [elipse(b[0] + 7 * k, b[1] + 5 * k, 8 * k, 6 * k)], corS: '#d3dd9c' });
    t.linha([[b[0] - 6 * k, b[1] + 3 * k], [b[0] - 3 * k, b[1] - 4 * k], [b[0] + 3 * k, b[1] - 5 * k]], { curva: true, w: 1.2, cor: '#93a863' }); t.linha([[b[0] - 1 * k, b[1] + 5 * k], [b[0] + 2 * k, b[1]], [b[0] + 6 * k, b[1] - 1 * k]], { curva: true, w: 1.2, cor: '#93a863' });
  }
  function brotoAlface(t, x, y) { const [X, Y] = P(x, y); t.linha([[X, Y + 2], [X, Y - 6]], { w: 2.4, cor: '#7f9a5c' }); for (const [a, c] of [[PI + .5, '#b3cb86'], [-.5, '#a3bd76'], [-PI / 2 - .1, '#c6d99a']]) { const cx = X + Math.cos(a) * 8, cy = Y - 7 + Math.sin(a) * 6; t.forma(crespa(cx, cy, 7.6, 5.6, 4, a, .05), { cor: c, r: 0, w: 1.4, trem: .2 }); t.linha([[X, Y - 6], [cx, cy]], { w: 1, cor: '#eef2c8' }); } }
  // ---------- cenoura ----------
  function rama(t, X, Y, k, claro, abre = 24) { const r = t.r; [-.95, .95, -.55, .6, -.2, .25].forEach((u, i) => { const H = (44 - Math.abs(u) * 12 + r() * 6) * k, ex = X + u * abre * k, ey = Y - H + Math.abs(u) * (abre - 14) * k, c = curva([[X, Y], [X + u * 9 * k, Y - H * .5], [ex, ey]], false, 8); const cor = varia(i < 2 ? '#86a266' : i < 4 ? '#9db872' : claro, r, 6), n = c.length, esq = [], dir = [];
      for (let j = 2; j < n; j++) { const s = j / (n - 1), a = c[Math.max(0, j - 1)], b = c[Math.min(n - 1, j + 1)], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / dl, ny = (b[0] - a[0]) / dl, lar = (j % 2 ? 9.5 : 4.5) * k * Math.sin(PI * Math.min(1, s * .8 + .18)) + 1; esq.push([c[j][0] + nx * lar, c[j][1] + ny * lar - (j % 2 ? 2 : 0)]); dir.unshift([c[j][0] - nx * lar, c[j][1] - ny * lar - (j % 2 ? 2 : 0)]); }
      t.linha(c.slice(0, 5), { w: 2 }); t.forma([...esq, [ex, ey - 4 * k], ...dir], { cor, curva: true, w: 1.2, trem: .2 }); t.linha(c.slice(3), { w: 1, cor: sombra(cor, 1.4) }); }); }
  function cenoura(t, x, y, k) { const [X, Y] = P(x, y), a = 13.5 * k, h = 21 * k;
    // o ombro da cenoura salta da terra: é a mancha laranja que se vê de longe
    rama(t, X, Y - h + 3, .56 * k, '#c4d592', 34);
    t.forma([[X - a * .82, Y + 3], [X - a, Y - h * .55], [X - a * .55, Y - h], [X, Y - h * 1.04], [X + a * .55, Y - h], [X + a, Y - h * .55], [X + a * .82, Y + 3], [X, Y + 6 * k]], { cor: '#ea9148', curva: true, w: 2.1, trem: .4, sombra: [[[X + a * .35, Y - h * 1.3], [X + a * 1.6, Y - h], [X + a * 1.5, Y + 9], [X + a * .1, Y + 9]]], corS: '#c8743f' });
    t.linha([[X - a * .62, Y - h * .62], [X - a * .6, Y - h * .25]], { w: 2.8, cor: '#f8c78c', trem: .2 }); for (const [u, v, l] of [[-.2, .3, .5], [.25, .58, .45], [-.55, .06, .4]]) t.linha([[X + a * u, Y - h * v], [X + a * (u + l), Y - h * v + 1]], { w: 1.2, cor: '#b0622f', trem: .2 });
    for (const s of [-1, 0, 1]) t.linha([[X + s * 3 * k, Y - h + 1], [X + s * 4.5 * k, Y - h - 7 * k]], { w: 2.6, cor: '#7f9a5c' });
  }
  function terrinha(t, x, y, k = 1) { const [X, Y] = P(x, y); t.forma([[X - 15 * k, Y + 5], [X - 9 * k, Y - 1], [X, Y + 2], [X + 9 * k, Y - 1], [X + 15 * k, Y + 5], [X + 7 * k, Y + 9 * k], [X - 7 * k, Y + 9 * k]], { cor: '#b38c69', curva: true, w: 1.3, traco: '#6b4c3a', trem: .3 }); }
  function brotoCenoura(t, x, y) { const [X, Y] = P(x, y); for (const u of [-.9, 0, .9]) { const ex = X + u * 9, ey = Y - 19 + Math.abs(u) * 5; t.linha([[X, Y + 1], [X + u * 4, Y - 9], [ex, ey]], { curva: true, w: 2.3, cor: '#7f9a5c' }); for (const [q, l] of [[.55, 5], [.78, 5], [1, 6]]) for (const s of [-1, 1]) { const px = X + u * 9 * q * q, py = Y + (ey - Y) * q; t.folha(px, py, -PI / 2 + s * .9 + u * .3, l, 1.9, '#a8c27a', { w: 1, nervura: false }); } } }
  // ---------- milho ----------
  function pe(t, x, y, o) { const { H, k, s, pronta } = o, [X, Y] = P(x, y), r = t.r, v = q => varia(luz(q, .18), r, 7); const fol = (h, a, len, cor, cai) => t.folha(X, Y - H * h, a, len * k, 7.5 * k, v(cor), { k: Math.cos(a) > 0 ? .28 : -.28, cai, w: 1.4 });
    fol(.28, -PI / 2 - s * .85, 46, C.folhaEsc, .25); fol(.55, -PI / 2 + s * .8, 46, C.folhaEsc, .3);
    t.forma([[X - 3.8 * k, Y], [X - 2.7 * k, Y - H], [X + 2.7 * k, Y - H], [X + 4 * k, Y]], { cor: '#b4c07c', r: 1, w: 1.8 }); for (const h of [.3, .52, .74]) t.linha([[X - 3 * k, Y - H * h], [X + 3 * k, Y - H * h]], { w: 1.1 });
    if (pronta) for (const u of [-.55, 0, .55, -.28, .3]) t.folha(X, Y - H + 2, -PI / 2 + u, 22 * k, 3, '#e8cc84', { k: u * .5, w: 1.3, nervura: false }); else for (const u of [-.4, .4, 0]) t.folha(X, Y - H + 3, -PI / 2 + u, 26 * k, 5 * k, v(C.folhaClara), { k: u * .6, w: 1.3 });
    if (pronta) { espiga(t, X - s * 8 * k, Y - H * .4, -s * .34, 1.05 * k); }
    fol(.2, -PI / 2 + s * .95, 44, C.folha, .3); fol(.42, -PI / 2 - s * .75, 48, C.folhaClara, .32); fol(.74, -PI / 2 - s * .5, 38, C.folha, .25); fol(.8, -PI / 2 + s * .6, 36, C.folhaClara, .25);
    if (pronta) espiga(t, X + s * 9 * k, Y - H * .6, s * .3, 1.2 * k);
  }
  function espiga(t, x, y, rot, k) { em(t, x, y, rot, () => { t.forma([[-8.5 * k, 6 * k], [-9 * k, -8 * k], [-6 * k, -20 * k], [0, -26 * k], [6 * k, -20 * k], [9 * k, -8 * k], [8.5 * k, 6 * k], [0, 11 * k]], { cor: '#f4c74f', curva: true, w: 2, trem: .3, dentro: () => { t.mancha([[4 * k, -30 * k], [14 * k, -26 * k], [14 * k, 14 * k], [3 * k, 14 * k]], '#d59f41', chapa); for (let i = -5; i <= 2; i++) t.linha([[-10 * k, i * 4.6 * k], [0, i * 4.6 * k + 1.6], [10 * k, i * 4.6 * k]], { w: 1, cor: '#b98434', trem: .1 }); for (const q of [-3.4, 3]) t.linha([[q * k, 10 * k], [q * k * .8, -24 * k]], { w: 1, cor: '#b98434', trem: .1 }); t.linha([[-5.6 * k, -13 * k], [-6 * k, -3 * k]], { w: 2.6, cor: '#fdeaa8', trem: .1 }); } });
      t.folha(-1, 13 * k, -PI / 2 - .62, 25 * k, 6 * k, '#a5ba72', { k: .35, w: 1.5 }); t.folha(1, 13 * k, -PI / 2 + .62, 24 * k, 6 * k, '#c2d28e', { k: -.35, w: 1.5 }); }); }
  function brotoMilho(t, x, y) { const [X, Y] = P(x, y); for (const [u, l, c] of [[-.75, 21, '#8fa968'], [.7, 20, '#a3ba76'], [-.05, 28, '#bccd8a']]) t.folha(X, Y + 1, -PI / 2 + u, l, 4.6, c, { k: u * .7, w: 1.4 }); }

  // ---------- lista ----------
  // balanço: meio, direita, meio, esquerda (o meio não se repete na folha)
  const area = [300, 330, 150, 250];
  function planta(nome, fase, d, s, altura, amp) { const semente = 11 + fase * 5; LISTA[`planta/${nome}/${fase}`] = amp ? { modo: 'animada', ms: 420, area, s, quadros: [{ d, semente }, { d, semente, vento: amp, altura }, { d, semente, igual: 0 }, { d, semente, vento: -amp, altura }] } : { modo: 'parada', area, s, quadros: [{ d, semente }] }; }
  const oval = (l, rx, ry, dx = 5) => sombras(...l.map(([x, y]) => { const p = P(x, y); return elipse(p[0] + dx, p[1] + 2, rx, ry); }));
  const emTodas = f => t => COVAS.forEach(([x, y]) => f(t, x, y));
  for (const n of ['alface', 'cenoura', 'milho']) planta(n, 0, emTodas((t, x, y) => { const [X, Y] = montinho(t, x, y); SEMENTE[n](t, X, Y); }), null);
  planta('alface', 1, emTodas(brotoAlface), oval(COVAS, 9, 4), 16, 1);
  planta('alface', 2, emTodas((t, x, y) => alface(t, x, y, .74, false)), oval(COVAS, 21, 11), 24, 1);
  planta('alface', 3, emTodas((t, x, y) => alface(t, x, y, 1.1, true)), oval(COVAS, 32, 16), 40, 1.4);
  planta('cenoura', 1, emTodas(brotoCenoura), oval(COVAS, 9, 4), 20, 1.4);
  planta('cenoura', 2, emTodas((t, x, y) => { const p = P(x, y); rama(t, p[0], p[1] + 2, .74, '#bfd08c', 34); }), oval(COVAS, 16, 7), 40, 2);
  // duas cenouras grandes ao longo da leira: assim nenhuma fica atrás da outra e o laranja aparece até no meio da horta
  const DUAS = [[-.25, .02], [.25, .02]];
  planta('cenoura', 3, t => DUAS.forEach(([x, y]) => { cenoura(t, x, y, 1.32); terrinha(t, x, y, 1.32); }), oval(DUAS, 25, 9, 10), 64, 2.2);
  planta('milho', 1, emTodas(brotoMilho), oval(COVAS, 9, 4), 28, 1.8);
  const TRES = [[-.2, -.2, 1], [.24, -.12, 1], [-.06, .26, -1]];
  planta('milho', 2, t => TRES.forEach(([x, y, s]) => pe(t, x, y, { H: 62, k: .72, s, pronta: false })), sombras(...TRES.map(([x, y]) => sOval(x + .12, y - .06, 22, 8))), 84, 2.6);
  planta('milho', 3, t => TRES.forEach(([x, y, s]) => pe(t, x, y, { H: 112, k: 1, s, pronta: true })), sombras(...TRES.map(([x, y]) => sOval(x + .2, y - .1, 34, 11))), 134, 3.4);
})(window);
