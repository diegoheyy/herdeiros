// As culturas em quatro fases. A regra para ler de longe: a cada fase aparece menos terra, e só a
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
  // ================= culturas com licença (Etapa 2) =================
  // Cada uma se reconhece pela silhueta antes da cor: tomate na estaca, batata saindo da terra, feijão na
  // cabana de varas, morango rasteiro, abóbora grande, trigo em touceira e cana mais alta que o milho.
  const gomo = (t, x, y, rx, ry, cor, o = {}) => t.forma(elipse(x, y, rx, ry, o.rot || 0), { cor, r: 0, w: o.w ?? 1.8, trem: .2, sombra: [elipse(x + rx * .55, y + ry * .45, rx * .85, ry * .85)], corS: sombra(cor, .9) });
  const brilho = (t, x, y, k = 1) => t.mancha(elipse(x, y, 2.4 * k, 1.8 * k, -.6), '#fff6e4', chapa);
  const vara = (t, a, b, w = 5.4) => { t.linha([a, b], { w, trem: .2 }); t.linha([a, b], { w: w - 3, cor: C.madeira, trem: .2 }); };
  const folhas = (t, X, Y, n, len, lar, cores, abre = 1.5) => { for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : (i / (n - 1) - .5) * 2; t.folha(X + u * 3, Y - Math.abs(u) * 2, -PI / 2 + u * abre, len * (1 - Math.abs(u) * .15) + t.r() * 3, lar, varia(cores[i % cores.length], t.r, 7), { k: u * .35, w: 1.3 }); } };
  const broto = (cor, claro, largura = 5.2) => (t, x, y) => { const [X, Y] = P(x, y); t.linha([[X, Y + 2], [X, Y - 8]], { w: 2.4, cor: '#7f9a5c' }); t.folha(X, Y - 6, -PI / 2 - 1, 12, largura, cor, { w: 1.3, nervura: false }); t.folha(X, Y - 6, -PI / 2 + 1, 12, largura, claro, { w: 1.3, nervura: false }); t.folha(X, Y - 7, -PI / 2, 9, largura * .7, claro, { w: 1.2, nervura: false }); };

  // ---------- tomate: três pés na estaca ----------
  function tomateiro(t, x, y, fase) { const [X, Y] = P(x, y), H = fase === 3 ? 78 : 54; vara(t, [X + 2, Y], [X + 2, Y - H - 12]);
    const tufo = (h, rx, cor) => t.uniao([elipse(X - rx * .5, Y - h, rx * .65, rx * .55), elipse(X + rx * .5, Y - h - 3, rx * .65, rx * .55), elipse(X, Y - h - rx * .4, rx * .7, rx * .6)], { cor: varia(cor, t.r, 6), r: 0, w: 1.9 });
    tufo(H * .28, 17, '#6f8a57'); tufo(H * .55, 16, '#86a266'); tufo(H * .82, 12, '#9db872');
    for (const [a, h, u] of [[-14, .3, -2.2], [15, .5, -.8], [-10, .75, -2.4]]) t.folha(X + a * .5, Y - H * h, u, 15, 4.6, '#92a968', { w: 1.2 });
    if (fase === 2) { for (const [a, h] of [[-7, .5], [8, .76], [3, .3]]) t.forma(elipse(X + a, Y - H * h, 3.4, 3.4), { cor: C.milho, r: 0, w: 1.2 }); return; }
    for (const [a, h, k] of [[-11, .28, 1.1], [9, .2, 1], [11, .55, 1.05], [-8, .66, .95], [2, .46, .9]]) { const cx = X + a, cy = Y - H * h; gomo(t, cx, cy, 8.4 * k, 7.8 * k, '#d9584a'); brilho(t, cx - 3 * k, cy - 3 * k, k); for (const q of [-2.4, -1.57, -.7]) t.linha([[cx, cy - 6.5 * k], [cx + Math.cos(q) * 5 * k, cy - 6.5 * k + Math.sin(q) * 3 * k]], { w: 1.8, cor: '#6f8a47' }); } }
  // ---------- batata: pé escuro num camalhão, batatas aparecendo ----------
  function batata(t, x, y, fase) { const [X, Y] = P(x, y), k = fase === 3 ? 1.1 : .85;
    t.forma([[X - 25 * k, Y + 5], [X - 16 * k, Y - 7 * k], [X, Y - 11 * k], [X + 16 * k, Y - 7 * k], [X + 25 * k, Y + 5], [X + 10 * k, Y + 11 * k], [X - 12 * k, Y + 11 * k]], { cor: '#b38c69', curva: true, w: 1.6, traco: '#6b4c3a', sombra: [[[X + 6, Y - 20], [X + 34, Y - 6], [X + 34, Y + 16], [X - 4, Y + 16]]] });
    const topo = fase === 3 ? ['#a8ae62', '#c0b96c', '#8f9c57'] : ['#6f8a57', '#86a266', '#5f7a4b']; for (const [a, b] of [[-11, -15], [11, -16], [0, -26]]) folhas(t, X + a * k, Y + b * k * .7, 4, 18 * k, 7.5 * k, topo, 1.6);
    if (fase === 2) return; for (const [a, b] of [[-6, -34], [9, -27]]) { for (let i = 0; i < 5; i++) { const q = i / 5 * 2 * PI; t.forma(elipse(X + a + Math.cos(q) * 3.6, Y + b + Math.sin(q) * 3.2, 2.8, 2.6), { cor: '#fbf5e8', r: 0, w: 1 }); } t.forma(elipse(X + a, Y + b, 1.8, 1.8), { cor: C.milho, r: 0, w: .8 }); }
    for (const [a, b, rx, ry, q] of [[-15, 4, 12, 9, -.3], [13, 6, 11, 8.5, .35], [0, 10, 9, 7, .1]]) { gomo(t, X + a, Y + b, rx, ry, '#dcb47a', { rot: q }); for (const [u, v] of [[-.35, -.1], [.2, .3], [.4, -.35]]) t.mancha(elipse(X + a + rx * u, Y + b + ry * v, 1.4, 1.1), '#a47c4c', chapa); brilho(t, X + a - rx * .45, Y + b - ry * .45); } }
  // ---------- feijão: cabana de três varas ----------
  function feijao(t, x, y, fase) { const [X, Y] = P(x, y), H = fase === 3 ? 96 : 66, topo = [X, Y - H]; for (const a of [-20, 20, 4]) vara(t, [X + a, Y + (a === 4 ? 9 : 2)], [topo[0] - a * .18, topo[1] - 9]);
    const alto = fase === 3 ? 9 : 6; for (let i = 0; i < alto; i++) { const h = (i + .6) / (alto + .6), a = ((i % 2) * 2 - 1) * 15 * (1 - h) + (i % 3 - 1) * 3, cx = X + a, cy = Y - H * h; for (const u of [-1, .15, 1.1]) t.folha(cx, cy, -PI / 2 + u * 1.5, 13 - h * 3, 6.2 - h * 1.5, varia(['#86a266', '#9db872', '#b8c981'][i % 3], t.r, 6), { w: 1.2, nervura: false }); }
    if (fase === 2) { for (const [a, h] of [[-8, .4], [9, .62]]) t.forma(elipse(X + a, Y - H * h, 3.2, 3), { cor: '#fbf5e8', r: 0, w: 1.1 }); return; }
    for (const [a, h, u] of [[-14, .42, .2], [-7, .36, -.15], [12, .5, -.25], [17, .28, -.1], [-3, .68, .1], [7, .74, -.2]]) { const cx = X + a, cy = Y - H * h; t.forma([[cx - 3, cy], [cx + 3, cy], [cx + 3.6 + u * 14, cy + 17], [cx + u * 22, cy + 26], [cx - 3.4 + u * 12, cy + 15]], { cor: '#e2b878', curva: true, w: 1.6, trem: .2 }); for (const q of [6, 13, 19]) t.mancha(elipse(cx + u * q, cy + q, 1.8, 2.2), '#b4553f', chapa); } }
  // ---------- morango: moita rasteira com fruta em volta ----------
  function morango(t, x, y, fase) { const [X, Y] = P(x, y), k = fase === 3 ? 1.05 : .82; const trio = (a, b, c) => { for (const [u, v] of [[-6, 1], [6, 1], [0, -6]]) t.forma(elipse(X + (a + u) * k, Y + (b + v) * k, 7 * k, 5.6 * k, u * .08), { cor: varia(c, t.r, 6), r: 0, w: 1.4 }); t.linha([[X + a * k, Y + b * k], [X + a * k * .2, Y]], { w: 1.6, cor: '#7f9a5c' }); t.linha([[X + a * k, Y + (b - 2) * k], [X + a * k, Y + (b - 9) * k]], { w: 1, cor: '#4f6a3f' }); };
    trio(-10, -18, '#6f8a57'); trio(12, -17, '#6f8a57'); trio(0, -23, '#86a266'); trio(-17, -7, '#86a266'); trio(17, -7, '#9db872'); trio(1, -9, '#9db872');
    if (fase === 2) { for (const [a, b] of [[-8, -12], [10, -4], [2, -20]]) { for (let i = 0; i < 5; i++) { const q = i / 5 * 2 * PI; t.forma(elipse(X + a + Math.cos(q) * 3, Y + b + Math.sin(q) * 2.8, 2.4, 2.2), { cor: '#fbf5e8', r: 0, w: .9 }); } t.forma(elipse(X + a, Y + b, 1.5, 1.5), { cor: C.milho, r: 0, w: .7 }); } return; }
    for (const [a, b, q] of [[-19, 2, .35], [-5, 6, -.1], [12, 4, -.3], [22, -5, -.45], [-12, -13, .15]]) em(t, X + a, Y + b, q, () => { t.forma([[-7.5, -4], [0, -7], [7.5, -4], [5, 4], [0, 10], [-5, 4]], { cor: '#d6453f', curva: true, w: 1.8, trem: .2, sombra: [[[2, -9], [11, -9], [11, 12], [-1, 12]]], corS: '#ae342f' }); for (const [u, v] of [[-3, -1], [1, 3], [3, -2], [-1, 6]]) t.mancha(elipse(u, v, 1, 1.2), '#f8d98a', chapa); for (const u of [-1, 0, 1]) t.folha(u * 1.5, -5.5, -PI / 2 + u * 1.3, 6.5, 2.4, '#7f9a5c', { w: 1, nervura: false }); }); }
  // ---------- abóbora ----------
  function folhaRedonda(t, x, y, r, cor) { t.forma(crespa(x, y, r, r * .66, 5, .3, .14), { cor: varia(cor, t.r, 6), r: 0, w: 1.6, trem: .3 }); for (const q of [-2.5, -1.57, -.6, .5, 2.6]) t.linha([[x, y], [x + Math.cos(q) * r * .7, y + Math.sin(q) * r * .46]], { w: 1.1, cor: '#c9d9a0' }); }
  function aboboreira(t, x, y, fase) { const [X, Y] = P(x, y), k = fase === 3 ? 1 : .8; for (const [a, b, r, c] of [[-22, -22, 17, '#6f8a57'], [20, -25, 18, '#86a266'], [-2, -33, 15, '#6f8a57'], [-28, -4, 15, '#9db872'], [27, -6, 14, '#86a266']]) { t.linha([[X, Y - 4], [X + a * k, Y + b * k]], { w: 2.6, cor: '#7f9a5c' }); folhaRedonda(t, X + a * k, Y + b * k, r * k, c); }
    if (fase === 2) { folhaRedonda(t, X, Y - 10, 16, '#9db872'); for (const [a, b] of [[-12, -4], [14, -14]]) t.forma([[X + a - 6, Y + b - 6], [X + a, Y + b - 2], [X + a + 6, Y + b - 6], [X + a + 4, Y + b + 3], [X + a - 4, Y + b + 3]], { cor: C.milho, r: 1.5, w: 1.3 }); return; }
    const cy = Y - 12, cor = '#eda23d'; t.forma(elipse(X, cy, 30, 22), { cor, r: 0, w: 2.4, trem: .3, sombra: [[[X + 12, cy - 30], [X + 40, cy - 20], [X + 40, cy + 30], [X - 4, cy + 30], [X + 16, cy + 8]]], corS: '#c97f2c' });
    for (const u of [-.62, -.25, .2, .58]) t.linha([[X + u * 16, cy - 20 + Math.abs(u) * 6], [X + u * 34, cy - 1], [X + u * 17, cy + 20 - Math.abs(u) * 5]], { curva: true, w: 1.4, cor: '#b86f24' }); t.linha([[X - 17, cy - 9], [X - 19, cy + 3]], { w: 3.4, cor: '#fbd28a' });
    vara(t, [X, cy - 19], [X + 5, cy - 31], 7); t.folha(X + 4, cy - 22, -.35, 20, 7, '#9db872', { w: 1.4 }); }
  // ---------- trigo: touceiras ----------
  function touceira(t, x, y, fase) { const [X, Y] = P(x, y), H = fase === 3 ? 68 : 46, haste = fase === 3 ? '#d0a94f' : '#86a266';
    for (let i = 0; i < 7; i++) { const u = (i / 6 - .5) * 2 + (t.r() - .5) * .2, h = H * (1 - Math.abs(u) * .22 + t.r() * .08), ex = X + u * 17, ey = Y - h; t.linha([[X + u * 4, Y], [X + u * 8, Y - h * .55], [ex, ey]], { curva: true, w: 3.6 }); t.linha([[X + u * 4, Y], [X + u * 8, Y - h * .55], [ex, ey]], { curva: true, w: 1.6, cor: haste });
      if (fase === 3) em(t, ex, ey, u * .55, () => { t.forma([[-4.6, 2], [-5, -8], [0, -18], [5, -8], [4.6, 2], [0, 6]], { cor: i % 2 ? '#efc65f' : '#e3b24c', curva: true, w: 1.5, trem: .2 }); for (const v of [-9, -4, 1]) t.linha([[-4, v - 2], [0, v + 1], [4, v - 2]], { w: 1, cor: '#a9772c' }); for (const q of [-4, 0, 4]) t.linha([[q * .4, -15], [q * 1.6, -26]], { w: 1.1, cor: '#b98a38' }); }); }
    for (const u of [-1, -.4, .5, 1]) t.folha(X + u * 3, Y - 2, -PI / 2 + u * .75, H * .55, 3.4, fase === 3 ? '#c9b262' : '#9db872', { k: u * .4, w: 1.2, nervura: false }); }
  // ---------- cana: colmos com gomos, mais altos que o milho ----------
  function canavial(t, x, y, fase) { const [X, Y] = P(x, y), H = fase === 3 ? 132 : 72;
    for (const [dx, k, inc] of [[-9, .86, -8], [8, .92, 9], [-1, 1, 1]]) { const h = H * k, base = [X + dx, Y + (dx === -1 ? 5 : 0)], topo = [X + dx + inc, Y - h], meio = q => [base[0] + (topo[0] - base[0]) * q, base[1] + (topo[1] - base[1]) * q];
      if (fase === 3) { t.linha([base, topo], { w: 11.5, trem: .2 }); t.linha([base, topo], { w: 7.6, cor: dx === -1 ? '#c3b458' : '#a9a552', trem: .2 }); for (const q of [.17, .34, .51, .68, .85]) { const [a, b] = meio(q); t.linha([[a - 5, b + 1], [a + 5, b - 1]], { w: 4, cor: '#8a5670' }); t.linha([[a - 5, b + 3.5], [a + 5, b + 1.5]], { w: 1.2 }); } }
      else t.linha([base, topo], { w: 4, cor: '#92a968' });
      for (const [u, l, c] of [[-1.25, 46, '#86a266'], [1.2, 48, '#9db872'], [-.45, 38, '#b8c981'], [.5, 36, '#b8c981']]) t.folha(topo[0], topo[1] + 6, -PI / 2 + u, l * (fase === 3 ? k : .8), 4.4, varia(c, t.r, 7), { k: u * .34, cai: Math.abs(u) * .22, w: 1.3 }); }
    if (fase === 2) folhas(t, X, Y, 5, 40, 4.6, ['#86a266', '#9db872'], 1); }

  SEMENTE.tomate = (t, X, Y) => { for (const [a, b] of [[-5, -2], [1, -5], [4, 0], [-1, 1]]) t.forma(elipse(X + a, Y + b, 2.4, 2), { cor: '#f4dc8c', r: 0, w: 1 }); };
  SEMENTE.batata = (t, X, Y) => { gomo(t, X, Y - 4, 7.5, 6, '#dcb47a', { w: 1.4 }); t.linha([[X - 1, Y - 9], [X - 2, Y - 14]], { w: 2.4, cor: '#b8c981' }); };
  SEMENTE.feijao = (t, X, Y) => { for (const [a, b, q] of [[-5, -2, .5], [3, -5, -.6], [3, 1, .2]]) { t.forma(elipse(X + a, Y + b, 3.6, 2.4, q), { cor: '#b4553f', r: 0, w: 1.1 }); t.mancha(elipse(X + a - 1, Y + b - .5, 1, .6, q), '#f3d9bd', chapa); } };
  SEMENTE.morango = (t, X, Y) => { for (const u of [-1, 0, 1]) t.folha(X, Y - 3, -PI / 2 + u * 1.1, 10, 4.4, u ? '#86a266' : '#b8c981', { w: 1.2, nervura: false }); t.forma(elipse(X + 5, Y + 1, 2.6, 2.6), { cor: '#d6453f', r: 0, w: 1 }); };
  SEMENTE.abobora = (t, X, Y) => { for (const [a, b, q] of [[-5, -2, .6], [4, -4, -.5]]) { t.forma(elipse(X + a, Y + b, 5, 3.4, q), { cor: '#f6ecca', r: 0, w: 1.3 }); t.linha(elipse(X + a, Y + b, 3, 1.8, q, 0, PI * 2, 10), { w: .8, cor: '#c9b98a' }); } };
  SEMENTE.trigo = (t, X, Y) => { for (const [a, b, q] of [[-7, -1, .7], [-3, -5, -.3], [2, -2, .9], [5, -5, -.8], [6, 1, .2], [-1, 2, -.6]]) t.forma(elipse(X + a, Y + b, 2.8, 1.5, q), { cor: '#efc65f', r: 0, w: .9 }); };
  SEMENTE.cana = (t, X, Y) => { vara(t, [X - 11, Y + 1], [X + 11, Y - 7], 9); t.linha([[X - 11, Y + 1], [X + 11, Y - 7]], { w: 5, cor: '#c3b458' }); for (const q of [-4, 4]) t.linha([[X + q - 1, Y - 3 - q * .36 - 4], [X + q + 1, Y - 3 - q * .36 + 4]], { w: 2.2, cor: '#8a5670' }); };

  const LICENCA = ['tomate', 'batata', 'feijao', 'morango', 'abobora', 'trigo', 'cana'];
  for (const n of LICENCA) { planta(n, 0, emTodas((t, x, y) => { const [X, Y] = montinho(t, x, y); SEMENTE[n](t, X, Y); }), null); LISTA[`planta/${n}/0`].novo = true; }
  const nova = (nome, fase, d, s, altura, amp) => { planta(nome, fase, d, s, altura, amp); LISTA[`planta/${nome}/${fase}`].novo = true; };
  const DOIS = [[-.22, .2], [.22, -.2]];
  for (const f of [2, 3]) { const k = f === 3 ? 1 : .75, anda = f === 3 ? 1 : 0;
    nova('tomate', f, t => TRES.forEach(([x, y]) => tomateiro(t, x, y, f)), sombras(...TRES.map(([x, y]) => sOval(x + .12, y - .06, 24 * k, 10 * k))), 100, anda * 1.6);
    nova('batata', f, emTodas((t, x, y) => batata(t, x, y, f)), oval(COVAS, 26 * k, 12 * k), 40, anda * 1);
    nova('feijao', f, t => TRES.forEach(([x, y]) => feijao(t, x, y, f)), sombras(...TRES.map(([x, y]) => sOval(x + .14, y - .07, 26 * k, 10 * k))), 112, anda * 1.6);
    nova('morango', f, emTodas((t, x, y) => morango(t, x, y, f)), oval(COVAS, 28 * k, 13 * k), 34, anda * .8);
    nova('abobora', f, t => DOIS.forEach(([x, y]) => aboboreira(t, x, y, f)), oval(DOIS, 44 * k, 20 * k), 60, anda * .8);
    nova('trigo', f, emTodas((t, x, y) => touceira(t, x, y, f)), oval(COVAS, 20 * k, 9 * k, 9), f === 3 ? 90 : 50, anda * 3);
    nova('cana', f, t => TRES.forEach(([x, y]) => canavial(t, x, y, f)), sombras(...TRES.map(([x, y]) => sOval(x + .2, y - .1, 34 * k, 11 * k))), 170, anda * 3.6); }
  nova('tomate', 1, emTodas(broto('#86a266', '#a8c27a')), oval(COVAS, 9, 4), 16, 0);
  nova('batata', 1, emTodas(broto('#6f8a57', '#86a266', 6.4)), oval(COVAS, 9, 4), 16, 0);
  nova('feijao', 1, emTodas((t, x, y) => { const [X, Y] = P(x, y); vara(t, [X + 5, Y], [X + 5, Y - 30], 4.6); broto('#9db872', '#c6d99a', 6)(t, x, y); }), oval(COVAS, 9, 4), 30, 0);
  nova('morango', 1, emTodas(broto('#86a266', '#9db872', 7)), oval(COVAS, 9, 4), 16, 0);
  nova('abobora', 1, emTodas((t, x, y) => { const [X, Y] = P(x, y); folhaRedonda(t, X - 8, Y - 6, 10, '#86a266'); folhaRedonda(t, X + 8, Y - 9, 11, '#9db872'); }), oval(COVAS, 16, 7), 20, 0);
  nova('trigo', 1, emTodas((t, x, y) => { const [X, Y] = P(x, y); folhas(t, X, Y + 1, 6, 20, 2.6, ['#9db872', '#b8c981'], .9); }), oval(COVAS, 9, 4), 22, 0);
  nova('cana', 1, emTodas((t, x, y) => { const [X, Y] = P(x, y); vara(t, [X - 8, Y + 4], [X + 9, Y - 2], 7); folhas(t, X, Y - 3, 3, 30, 4, ['#9db872', '#b8c981'], .7); }), oval(COVAS, 10, 5), 34, 0);
})(window);
