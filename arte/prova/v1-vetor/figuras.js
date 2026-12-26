// Versão 1: cada figura é uma função que desenha com o traço de caneta. (t = Traco, x,y = lugar no lote)
(function (g) {
  const { P, SOMBRA, COR: C, rng, ZH } = g.CENA; const { sombra, luz, varia, mistura, elipse, casco, curva } = g.T;
  const PI = Math.PI;
  const F = {}, S = {};      // F = desenho, S = sombra no chão
  const L = (x, y) => (dx, dy, dz = 0) => P(x + dx, y + dy, dz);
  // ---------- blocos de montar ----------
  const circ = (x, y, r, z = 0, n = 26) => { const s = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; s.push(P(x + r * Math.cos(a), y + r * Math.sin(a), z)); } return s; };
  function caixa(t, x, y, z, dx, dy, dz, cor, o = {}) {
    const topo = [P(x, y, z + dz), P(x + dx, y, z + dz), P(x + dx, y + dy, z + dz), P(x, y + dy, z + dz)];
    const esq = [P(x, y + dy, z + dz), P(x + dx, y + dy, z + dz), P(x + dx, y + dy, z), P(x, y + dy, z)];
    const dir = [P(x + dx, y + dy, z + dz), P(x + dx, y, z + dz), P(x + dx, y, z), P(x + dx, y + dy, z)];
    const w0 = { w: 0, r: 0, trem: 0 };
    t.forma(esq, { cor: o.esq || mistura(cor, sombra(cor), .28), ...w0 }); t.forma(dir, { cor: o.dir || sombra(cor), ...w0 }); t.forma(topo, { cor: o.topo || luz(cor, .3), ...w0 });
    o.dentro && o.dentro(topo, esq, dir);
    const wi = o.wi ?? t.w; t.linha([topo[3], topo[2], topo[1]], { w: wi, trem: .5 }); t.linha([topo[2], esq[2]], { w: wi, trem: .5 });
    t.forma([topo[0], topo[1], dir[2], dir[3], esq[3], topo[3]], { w: o.w ?? t.W, r: o.r ?? 2.5 });
  }
  const sCaixa = (x, y, dx, dy, h, z = 0) => { const b = [[x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy]]; return casco([...b.map(q => P(q[0] + z * SOMBRA[0], q[1] + z * SOMBRA[1])), ...b.map(q => P(q[0] + (z + h) * SOMBRA[0], q[1] + (z + h) * SOMBRA[1]))]); };
  const sCil = (x, y, r, h) => casco([...circ(x, y, r), ...circ(x + h * SOMBRA[0], y + h * SOMBRA[1], r)]);
  function cil(t, x, y, z, r, h, cor, o = {}) {
    const rx = r * 90.5, ry = rx / 2, [cx, cb] = P(x, y, z), ct = cb - h * ZH, r2 = (o.r2 ?? r) * 90.5, ry2 = r2 / 2;
    const corpo = [...elipse(cx, cb, rx, ry, 0, 0, PI, 16), ...elipse(cx, ct, r2, ry2, 0, PI, PI * 2, 16)];
    t.forma(corpo, { cor, r: 0, sombra: [[[cx + rx * .12, ct - ry2], [cx + rx * .25, cb + ry * 1.3], [cx + rx * 1.3, cb + ry], [cx + rx * 1.4, ct - ry2]]], curvaS: false, dentro: o.dentro && (() => o.dentro(cx, cb, ct, rx, ry)) });
    t.forma(elipse(cx, ct, r2, ry2), { cor: o.topo || luz(cor, .4), r: 0, w: t.w });
    if (o.oco) { t.forma(elipse(cx, ct, r2 * .82, ry2 * .8), { cor: o.oco, r: 0, w: 1.3, luz: [], sombra: [elipse(cx - r2 * .35, ct - ry2 * .25, r2 * .75, ry2 * .8)] }); }
    return { cx, cb, ct, rx, ry, r2, ry2 };
  }
  const pl = (ax, v) => ax === 'y' ? (a, z) => P(a, v, z) : (a, z) => P(v, a, z);   // plano da parede
  const ret = (p, a0, a1, z0, z1) => [p(a0, z1), p(a1, z1), p(a1, z0), p(a0, z0)];

  // ---------- mato ----------
  F.mato = (t, x, y, o) => { const [X, Y] = P(x, y), r = t.r, k = o.k, tp = o.tp;
    if (tp === 3) { // folha larga
      for (const a of [-2.7, -.45, -2.2, -.95, -1.57]) t.folha(X, Y, a + (r() - .5) * .3, 30 * k * (.8 + r() * .4), 8 * k, varia(r() < .4 ? '#a3ab6a' : C.folhaEsc, r), { k: (a < -1.57 ? -.35 : .35), w: 1.3 }); return; }
    const n = 8 + (r() * 5 | 0), base = tp === 0 ? '#d6c48c' : tp === 1 ? '#b9ba83' : '#a0ad77';
    const L = []; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 2; L.push([u, r()]); } L.sort((a, b) => Math.abs(a[0]) < Math.abs(b[0]) ? -1 : 1);
    for (const [u, q] of L) t.folha(X + u * 11 * k, Y + Math.abs(u) * -2 + 3 * q, -PI / 2 + u * .75, (48 - Math.abs(u) * 16) * k * (.75 + q * .5), 3.6 * k + 1, varia(base, r, 14), { k: u * .5, w: 1.15, nervura: false });
    if (tp === 1) for (let i = 0; i < 3; i++) { const a = X + (i - 1) * 13 * k, b = Y - (40 + r() * 20) * k; t.linha([[X, Y], [a - (i - 1) * 3, b + 12], [a, b]], { curva: true, w: 1.5 }); t.uniao([elipse(a, b - 4, 2.6 * k + .6, 8 * k + 1, (i - 1) * .35)], { cor: '#e6d29c', w: 1.1, r: 0 }); }
  };
  F.tufo = (t, x, y, o) => { const [X, Y] = P(x, y), k = o.k || 1; for (const u of [-.8, .8, -.35, .35]) t.linha([[X + u * 6 * k, Y], [X + u * 9 * k, Y - 7 * k], [X + u * 13 * k, Y - 12 * k + Math.abs(u) * 4]], { curva: true, w: 1.6, cor: o.cor || '#8f9a62' }); };
  F.pedra = (t, x, y, o) => { const [X, Y] = P(x, y), k = o.k || 1; t.forma([[X - 11 * k, Y + 1], [X - 7 * k, Y - 8 * k], [X + 3 * k, Y - 10 * k], [X + 11 * k, Y - 3 * k], [X + 9 * k, Y + 4 * k], [X - 5 * k, Y + 5 * k]], { cor: '#cfc7ba', curva: true, w: 1.8, sombra: [[[X + 1, Y - 6 * k], [X + 14 * k, Y - 8 * k], [X + 12 * k, Y + 8 * k], [X - 4, Y + 8 * k]]] }); };

  // ---------- cerca ----------
  // p(a) = ponto do chão ao longo do lado
  function tabuaPlano(t, a, b, z0, z1, cor, o = {}) { const A = P(a[0], a[1]), B = P(b[0], b[1]); const q = [[A[0], A[1] - (o.za ?? z1) * ZH], [B[0], B[1] - (o.zb ?? z1) * ZH], [B[0], B[1] - ((o.zb ?? z1) - (z1 - z0)) * ZH], [A[0], A[1] - ((o.za ?? z1) - (z1 - z0)) * ZH]]; t.forma(q, { cor, r: 1.5, w: o.w ?? 2 }); }
  function mourao(t, x, y, h, cor, o = {}) { const [X, Y] = P(x, y), w = o.w || 7, i = (o.inc || 0) * h * ZH; const H = h * ZH;
    t.forma([[X - w, Y], [X - w + i, Y - H + 2], [X + i, Y - H - 5], [X + w + i, Y - H + 2], [X + w, Y], [X, Y + 3.5]], { cor, r: 1.5, sombra: [[[X, Y + 6], [X + i, Y - H - 6], [X + w * 2 + i, Y - H - 5], [X + w * 2, Y + 6]]], curvaS: false }); }
  F.cercaTramo = (t, x, y, o) => { const { b, velha, k, frente } = o; const r = rng(k * 31 + 7); const a = [x, y];
    const cor = velha ? varia(C.madeiraVelha, r, 12) : (frente ? '#f1e2c4' : '#f6ead0'); const c2 = frente === 'x' ? sombra(cor, .75) : cor;
    if (velha) { const q = r(); 
      if (q > .22) tabuaPlano(t, a, b, .38, .5, c2, { za: .5 - (r() < .4 ? .3 : 0), zb: .5 - (r() < .45 ? .34 : 0) }); if (q < .75) tabuaPlano(t, a, b, .14, .26, c2, { za: .26 - (r() < .3 ? .16 : 0), zb: .26 + (r() - .5) * .16 }); }
    else { tabuaPlano(t, a, b, .4, .52, c2); tabuaPlano(t, a, b, .16, .28, c2); } };
  F.mourao = (t, x, y, o) => { const r = rng(o.k * 17 + 3); mourao(t, x, y, o.velha ? .5 + r() * .22 : .68, o.velha ? varia(C.madeiraVelha, r, 14) : '#f3e4c6', { inc: o.velha ? (r() - .5) * .75 : 0 }); };
  S.mourao = (x, y) => sCaixa(x - .04, y - .04, .08, .08, .62);
  F.porteira = (t, x, y, o) => { // folha aberta para fora, na linha y
    const cor = o.velha ? '#a8947c' : '#c99f73', w = 1.7, d = o.velha ? .34 : 0, Y = a => [x + a, y];
    const tb = (z0, z1) => tabuaPlano(t, Y(.08), Y(w), z0, z1, cor, { za: z1, zb: z1 - d, w: 2 });
    { const A = P(x + .1, y, .2), B = P(x + w, y, .74 - d); t.forma([[A[0], A[1] - 6], [B[0], B[1] - 5], [B[0], B[1] + 5], [A[0], A[1] + 5]], { cor: sombra(cor, .5), r: 1, w: 1.8 }); }
    tb(.12, .24); tb(.38, .5); tb(.66, .78); for (const a of [.1, w]) { const q = P(x + a, y, 0), dz = a > 1 ? d * ZH : 0; t.forma([[q[0] - 4.5, q[1] - .05 * ZH + dz], [q[0] + 4.5, q[1] - .05 * ZH + dz], [q[0] + 4.5, q[1] - .84 * ZH + dz], [q[0] - 4.5, q[1] - .84 * ZH + dz]], { cor: luz(cor, .2), r: 1.5, w: 2 }); } };
  F.mouraoPorteira = (t, x, y, o) => { mourao(t, x, y, 1.02, o.velha ? '#a18c75' : '#c79b6e', { w: 10, inc: o.velha ? .12 : 0 }); };
  S.mouraoPorteira = (x, y) => sCaixa(x - .07, y - .07, .14, .14, .95);

  // ---------- casa ----------
  S.casa = (x, y) => { const c = g.CENA.CASA; const b = sCaixa(c.x, c.y, c.w, c.d, c.h); const pt = []; for (const q of [[c.x, c.y + c.d / 2], [c.x + c.w + .2, c.y + c.d / 2]]) pt.push(P(q[0] + c.cume * SOMBRA[0], q[1] + c.cume * SOMBRA[1])); return casco([...b, ...pt]); };
  F.casa = (t, _x, _y, o) => {
    const v = o.velha, { x, y, w, d, h, cume } = g.CENA.CASA; const r = t.r, X1 = x + w, Y1 = y + d, ym = y + d / 2;
    const cor = v ? C.paredeSuja : C.parede; const fy = pl('y', Y1), fx = pl('x', X1); const barra = v ? '#a9b3ae' : C.azul;
    // parede da frente (y) e oitao (x)
    t.forma(ret(fy, x, X1, 0, h), { cor, r: 1, dentro: () => {
      t.mancha(ret(fy, x - .1, X1 + .1, h - .3, h + .1), sombra(cor), { curva: false, r: 0 });
      t.mancha(ret(fy, x - .1, X1 + .1, -.1, .3), barra, { curva: false, r: 0 }); t.linha([fy(x, .3), fy(X1, .3)], { w: 1.4 });
      if (v) { for (const [a, z, k] of [[x + .25, .5, 1], [x + 1.75, .42, 1.3], [X1 - .2, .75, 1]]) { const q = fy(a, z); t.mancha(elipse(q[0], q[1], 22 * k, 13 * k), '#c5b393'); } } } });
    const oit = [fx(Y1, 0), fx(Y1, h), fx(ym, cume - .12), fx(y, h), fx(y, 0)];
    t.forma(oit, { cor: sombra(cor), r: 1, dentro: () => { t.mancha(ret(fx, Y1 + .1, y - .1, -.1, .3), sombra(barra), { curva: false, r: 0 }); t.linha([fx(Y1, .3), fx(y, .3)], { w: 1.4 }); if (v) { const q = fx(ym + .5, .75); t.mancha(elipse(q[0], q[1], 24, 17), '#b09c8e'); } } });
    // tijolo aparente
    if (v) for (const [p, a, z, s, c] of [[fy, x + 1.62, .88, 1, '#c78467'], [fx, y + .4, .62, -1, '#ab6f60']]) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) t.forma(ret(p, a + s * (i * .15 + (j % 2) * .07), a + s * (i * .15 + (j % 2) * .07 + .135), z - j * .075, z - j * .075 + .062), { cor: varia(c, r, 10), r: 1.5, w: 1.3 });
    // porta
    const pa = x + 1.02, pb = pa + .58; const mold = v ? '#b5a68f' : '#fbf3e0';
    t.forma(ret(fy, pa - .08, pb + .08, 0, 1.08), { cor: mold, r: 1.5, w: 2 });
    t.forma(ret(fy, pa, pb, 0, 1.0), { cor: v ? '#6d5a52' : C.azulForte, r: 1, w: 1.8, dentro: () => { if (!v) { t.mancha(ret(fy, pa - .1, pb, .92, 1.1), sombra(C.azulForte), { curva: false, r: 0 }); } } });
    if (!v) { for (let i = 1; i < 4; i++) t.linha([fy(pa + i * .145, .98), fy(pa + i * .145, .03)], { w: 1.1, falha: .02 }); t.linha([fy(pa, .5), fy(pb, .5)], { w: 1.4 }); const q = fy(pb - .09, .46); t.forma(elipse(q[0], q[1], 3.4), { cor: C.milho, r: 0, w: 1.3 }); }
    else { t.forma([fy(pa + .06, .92), fy(pb - .02, .84), fy(pb + .1, -.03), fy(pa + .16, .02)], { cor: '#8b9ea3', r: 1.5, w: 2 }); for (const k of [.17, .33]) t.linha([fy(pa + .06 + k, .9 - k * .1), fy(pa + .14 + k, .02)], { w: 1.1 }); }
    // degrau
    caixa(t, pa - .1, Y1, 0, .78, .24, .09, v ? '#c2b7a5' : '#e3d8c4', { w: 2.2, wi: 1.3 });
    // janelas
    const janela = (p, a0, a1, z0, z1, sm, abre) => { const f = sm ? c => sombra(c) : c => c;
      if (!v) for (const s of [0, 1]) { const m = abre * (a1 - a0) / 2; const b0 = s ? a1 : a0 - m, b1 = s ? a1 + m : a0; t.forma(ret(p, b0, b1, z0, z1), { cor: f(C.azulForte), r: 1.5, w: 1.9 }); for (let i = 1; i < 6; i++) { const z = z0 + (z1 - z0) * i / 6; t.linha([p(b0 + m * .16, z), p(b1 - m * .16, z)], { w: 1 }); } }
      t.forma(ret(p, a0 - .04, a1 + .04, z0 - .04, z1 + .04), { cor: f(mold), r: 1, w: 1.9 }); t.forma(ret(p, a0 + .03, a1 - .03, z0 + .03, z1 - .03), { cor: v ? '#6f605a' : f('#dfe9dd'), r: 1, w: 1.4, luz: v ? [] : [[p(a0, z1), p(a0 + (a1 - a0) * .5, z1), p(a0, z0 + .1)]], corL: '#fdf1c4' });
      const m = (a0 + a1) / 2; if (!v) { t.linha([p(m, z0 + .03), p(m, z1 - .03)], { w: 2 }); t.linha([p(a0 + .03, (z0 + z1) / 2), p(a1 - .03, (z0 + z1) / 2)], { w: 2 }); }
      else { for (const [q0, q1] of [[z0 + .08, z1 - .12], [z1 - .1, z0 + .22]]) { const e = .05; t.forma([p(a0 - .12, q0 + e), p(a1 + .12, q1 + e), p(a1 + .12, q1 - e), p(a0 - .12, q0 - e)], { cor: f(varia('#bfa583', r)), r: 1, w: 1.9 }); for (const [a, z] of [[a0 - .06, q0 + (q1 - q0) * .04], [a1 + .06, q1 - (q1 - q0) * .04]]) { const n = p(a, z); t.mancha(elipse(n[0], n[1], 1.6), C.traco, { curva: false, r: 0 }); } } } };
    janela(fy, x + .33, x + .78, .56, 1.0, 0, .85); janela(fy, x + 2.06, x + 2.56, .56, 1.0, 0, .85); janela(fx, ym + .28, ym - .28, .62, 1.12, 1, -.0001);
    if (!v) { // jardineira
      for (const a of [2.0]) { t.forma(ret(fy, x + a, x + a + .62, .38, .52), { cor: C.madeira, r: 1.5, w: 1.9 }); for (let i = 0; i < 7; i++) { const q = fy(x + a + .05 + i * .087, .56 + (i % 2) * .05); t.uniao([elipse(q[0], q[1], 5.2, 4.8)], { cor: [C.folha, '#e39a86', C.folhaClara, C.branco, '#e39a86', C.folha, C.milho][i], w: 1.3, r: 0 }); } } }
    // respiro do oitao
    { const q = fx(ym, h + .38); t.forma(elipse(q[0], q[1], 9, 12, -.2), { cor: v ? '#6f605a' : sombra(C.azul), r: 0, w: 1.9 }); if (!v) t.linha([[q[0] - 8, q[1] + 2], [q[0] + 8, q[1] - 3]], { w: 1.4 }); }
    // telhado: agua da frente
    const be = .13, xe0 = x - .2, xe1 = X1 + .24, dz = (cume - h) / (d / 2) * be; const T = (a, s) => P(a, Y1 + be + (ym - Y1 - be) * s, h - dz + (cume - h + dz) * s + .06);
    // beira do oitao (tabeira) e fundo da outra agua
    const B = s => P(xe1, y - be + (ym - y + be) * s, h - dz + (cume - h + dz) * s + .06);
    t.forma([T(xe1, 1), B(0), [B(0)[0], B(0)[1] + 8], [T(xe1, 1)[0], T(xe1, 1)[1] + 10]], { cor: sombra(C.madeira), r: 1, w: 2.2 });
    t.forma([T(xe1, 1), T(xe1, 0), [T(xe1, 0)[0], T(xe1, 0)[1] + 9], [T(xe1, 1)[0], T(xe1, 1)[1] + 10]], { cor: sombra(C.madeiraClara), r: 1, w: 2.2 });
    const base = [T(xe0, 0), T(xe1, 0), T(xe1, 1), T(xe0, 1)]; t.forma(base, { cor: v ? '#6b544a' : C.telhaEsc, r: 1, w: t.W });
    if (v) for (let i = 0; i < 7; i++) t.forma([T(xe0, i / 7 + .03), T(xe1, i / 7 + .03), T(xe1, i / 7 + .065), T(xe0, i / 7 + .065)], { cor: '#a98d72', r: 0, w: 1.1 });
    const NR = 7, NC = 17, du = (xe1 - xe0) / NC; const falta = new Set(v ? ['1,4', '1,5', '2,4', '2,5', '2,6', '3,5', '3,6', '4,11', '4,12', '3,12', '5,11', '0,8', '0,14', '1,14', '6,3', '5,12', '0,1', '2,15'] : []);
    for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { if (falta.has(j + ',' + i)) continue; let s0 = j / NR - .035, s1 = (j + 1) / NR + .01, a0 = xe0 + i * du, a1 = a0 + du, sk = 0; if (v && r() < .16) { sk = (r() - .5) * .07; s0 -= r() * .06; }
      const c = varia(r() < .22 ? C.telhaClara : r() < .2 ? C.telhaEsc : C.telha, r, 7), cc = v ? mistura(c, '#a89a84', .38) : c; const m = (a0 + a1) / 2 + sk; const A = T(a0 + sk, s0 + .05), Bq = T(a1 + sk, s0 + .05), M = T(m, s0 - .012);
      const q = curva([A, M, Bq], false, 5); const bot = [...q]; const poly = [T(a0, s1), ...bot, T(a1, s1)];
      t.forma(poly, { cor: cc, r: 0, w: 1.35, trem: .35, sombra: [[T(a0 + du * .68, s1), T(a0 + du * .68, s0 - .05), T(a1 + .03, s0 - .05), T(a1 + .03, s1)]], curvaS: false }); }
    // cumeeira
    for (let i = 0; i < 12; i++) { const a0 = xe0 + i * (xe1 - xe0) / 12, a1 = a0 + (xe1 - xe0) / 12 + .03; if (v && (i === 3 || i === 8)) continue; const A = T(a0, 1), Bq = T(a1, 1); t.forma([[A[0], A[1] - 7], [Bq[0], Bq[1] - 7], [Bq[0], Bq[1] + 6], [A[0], A[1] + 6]], { cor: varia(v ? '#b98f78' : C.telhaClara, r, 6), r: 4, w: 1.8 }); }
    t.linha([T(xe0, 0), T(xe0, 1)], { w: t.W }); t.linha([T(xe1, 0), T(xe1, 1)], { w: 2.2 });
    // chamine
    { const cx = x + .55, cy = ym - .28, cz = cume - .28; caixa(t, cx, cy, cz, .3, .3, v ? .42 : .62, v ? '#c3ab94' : '#e2c4a4', { w: 2.3 }); if (!v) caixa(t, cx - .05, cy - .05, cz + .62, .4, .4, .1, '#cfa58a', { w: 2.3 }); }
    if (v) { // trepadeira na quina
      const q = [fy(X1 - .02, 0), fy(X1 - .1, .45), fy(X1 - .02, .9), fy(X1 - .25, 1.25)]; t.linha(q, { curva: true, w: 2.2, cor: '#6e6a45' }); const cs = curva(q, false, 6); cs.forEach((p, i) => { for (const s of [-1, 1]) t.folha(p[0], p[1], (s > 0 ? .3 : PI - .3) + r() * .5, 14 + r() * 7, 5.5, varia(C.folhaEsc, r, 12), { w: 1.4 }); });
    } else { const q = P(x + .7, ym - .13, cume + .55); t.uniao([elipse(q[0] + 4, q[1] - 12, 9, 8), elipse(q[0] + 16, q[1] - 28, 13, 11), elipse(q[0] + 30, q[1] - 47, 17, 13), elipse(q[0] + 46, q[1] - 44, 11, 9)], { cor: '#fdf6e6', w: 1.7, traco: '#b9a48f', r: 0 }); }
  };

  // ---------- arvore: ipe ----------
  S.arvore = (x, y, o) => o.velha ? sCil(x, y, .1, 1.6) : casco([...sCil(x, y, .12, 1.4), ...circ(x + 1.9 * SOMBRA[0], y + 1.9 * SOMBRA[1], .85)]);
  F.arvore = (t, x, y, o) => { const [X, Y] = P(x, y), v = o.velha, r = t.r; const cor = v ? '#a08d7b' : '#a98468';
    const tr = [[X - 13, Y + 3], [X - 8, Y - 14], [X - 8, Y - 70], [X - 32, Y - 108], [X - 58, Y - 128], [X - 54, Y - 134], [X - 28, Y - 119], [X - 5, Y - 95], [X - 6, Y - 150], [X + 1, Y - 151], [X + 6, Y - 100], [X + 28, Y - 126], [X + 50, Y - 134], [X + 52, Y - 128], [X + 30, Y - 112], [X + 9, Y - 72], [X + 9, Y - 14], [X + 15, Y + 4], [X, Y + 7]];
    t.forma(tr, { cor, r: 5, sombra: [[[X + 2, Y + 10], [X + 1, Y - 70], [X + 12, Y - 160], [X + 70, Y - 160], [X + 40, Y + 10]]], curvaS: false }); t.linha([[X - 3, Y - 8], [X - 3, Y - 45]], { w: 1.2, falha: .05 });
    if (v) { for (const q of [[[X - 50, Y - 130], [X - 66, Y - 150]], [[X - 40, Y - 122], [X - 44, Y - 150]], [[X - 2, Y - 150], [X - 14, Y - 175]], [[X - 1, Y - 148], [X + 12, Y - 172]], [[X + 46, Y - 131], [X + 66, Y - 146]], [[X + 36, Y - 124], [X + 38, Y - 150]], [[X - 58, Y - 142], [X - 74, Y - 140]]]) t.linha(q, { w: 3, trem: 1.6 }); for (const [a, b, g0] of [[-66, -150, -2], [-44, -150, -1.2], [12, -172, -.8], [66, -146, -.3], [38, -150, -1.8]]) t.folha(X + a, Y + b, g0, 14, 4.5, '#c49b62', { w: 1.4 }); return; }
    const bolas = [[-60, -150, 36, 30], [60, -148, 38, 30], [-32, -190, 40, 34], [30, -192, 42, 35], [0, -148, 44, 32], [-84, -128, 22, 18], [86, -126, 22, 18], [0, -218, 34, 26]];
    const fofa = (cx, cy, rx, ry, n) => { const s = []; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * 2 * PI, k = 1 + .075 * Math.abs(Math.sin(a * n / 2 + cx)) * 1.6 - .06; s.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return s; };
    t.uniao(bolas.map(b => fofa(X + b[0], Y + b[1], b[2], b[3], 9)), { cor: C.ipe, r: 0, dentro: () => {
      t.c.fillStyle = sombra(C.ipe, .85); for (const b of bolas) { t.mancha(fofa(X + b[0] + b[2] * .32, Y + b[1] + b[3] * .5, b[2] * .95, b[3] * .75, 7), sombra('#eebf5a', .75), { curva: false, r: 0 }); }
      for (const b of bolas) t.mancha(fofa(X + b[0] - b[2] * .22, Y + b[1] - b[3] * .28, b[2] * .72, b[3] * .62, 7), C.ipe, { curva: false, r: 0 });
      for (const b of bolas) t.mancha(fofa(X + b[0] - b[2] * .32, Y + b[1] - b[3] * .42, b[2] * .38, b[3] * .3, 5), C.ipeClaro, { curva: false, r: 0 });
      for (let i = 0; i < 46; i++) { const b = bolas[i % 8], a = r() * 7, k = r() * .8; const px = X + b[0] + Math.cos(a) * b[2] * k, py = Y + b[1] + Math.sin(a) * b[3] * k; t.linha([[px - 4, py], [px, py + 3], [px + 4, py]], { curva: true, w: 1.2, cor: '#b98a3f' }); } } });
    for (const b of [[-60, -150, 36, 30], [30, -192, 42, 35], [0, -148, 44, 32]]) t.linha(elipse(X + b[0], Y + b[1], b[2], b[3], 0, .5, 1.9, 10), { w: 1.4, cor: '#a4763a', falha: .04 });
  };

  // ---------- canteiros ----------
  S.canteiro = (x, y, o) => sCaixa(x, y, o.w, o.d, o.velha ? .08 : .2);
  F.canteiro = (t, x, y, o) => { const { w, d, velha: v } = o, r = t.r, h = v ? .1 : .2, e = .09;
    const mad = v ? C.madeiraVelha : '#d6b083';
    // madeira
    caixa(t, x, y, 0, w, d, h, mad, { topo: luz(mad, .25), wi: 1.5 });
    const terra = [P(x + e, y + e, h), P(x + w - e, y + e, h), P(x + w - e, y + d - e, h), P(x + e, y + d - e, h)];
    t.forma(terra, { cor: v ? C.terraSeca : C.terra, r: 1.5, w: 1.8, dentro: () => {
      t.mancha([P(x, y, h), P(x + w, y, h), P(x + w, y + e * 2.1, h), P(x, y + e * 2.1, h)], v ? sombra(C.terraSeca, .7) : C.terraEsc, { curva: false, r: 0 });
      if (!v) for (let i = 0; i < 2; i++) { const a = x + e + (w - 2 * e) * (i + .5) / 2; t.mancha([P(a - .17, y, h), P(a + .13, y, h), P(a + .13, y + d, h), P(a - .17, y + d, h)], '#ab8463', { curva: false, r: 0 }); }
      for (let i = 0; i < 44; i++) { const q = P(x + r() * w, y + r() * d, h); t.mancha(elipse(q[0], q[1], 2.6 + r() * 2, 1.6 + r()), v ? '#b89d76' : (r() < .5 ? C.terraEsc : '#bb9470'), { curva: false, r: 0, trem: 0 }); }
      if (v) for (let i = 0; i < 9; i++) { const a = x + .2 + r() * (w - .4), b = y + .2 + r() * (d - .4); t.linha([P(a, b, h), P(a + .12, b + .1, h), P(a + .1, b + .28, h), P(a + .25, b + .36, h)], { w: 1.2, cor: '#94795a' }); } } });
    // tabuas emendadas e pregos
    for (const k of [.36, .7]) t.linha([P(x + w, y + d * k, h), P(x + w, y + d * k, 0)], { w: 1.2 });
    if (v) { t.linha([P(x + .4, y + d, h), P(x + .46, y + d, 0)], { w: 1.4 }); } };
  // ---------- plantas ----------
  F.alface = (t, x, y, o) => { const z = o.z || 0, k = o.k || 1, [X, Y0] = P(x, y, z), Y = Y0 - 6 * k, r = t.r; const cor = varia('#b3cb86', r, 6);
    const crespa = (cx, cy, rx, ry, n, rot, amp = .11) => { const s = []; for (let i = 0; i < n * 6; i++) { const a = i / (n * 6) * 2 * PI, q = 1 + amp * Math.sin(a * n); const px = Math.cos(a) * rx * q, py = Math.sin(a) * ry * q; s.push([cx + px * Math.cos(rot) - py * Math.sin(rot), cy + px * Math.sin(rot) + py * Math.cos(rot)]); } return s; };
    const fl = (a, dist, tam, c, w = 1.3) => { const cx = X + Math.cos(a) * dist * k, cy = Y + Math.sin(a) * dist * .58 * k - tam * .1; const p = crespa(cx, cy, tam * k, tam * .66 * k, 7, a * .3); t.forma(p, { cor: c, r: 0, w, trem: .3, sombra: [crespa(cx + tam * .35 * k, cy + tam * .42 * k, tam * .95 * k, tam * .5 * k, 6, a)], curvaS: false }); t.linha([[X + (cx - X) * .25, Y + (cy - Y) * .25], [cx + (cx - X) * .35, cy + (cy - Y) * .35]], { w: 1.2, cor: '#eef2c8' }); };
    for (const a of [-1.57, -2.5, -.65]) fl(a, 14, 14, sombra(cor, .4)); for (const a of [PI, 0, 2.45, .7]) fl(a, 15, 14.5, cor); fl(1.57, 13, 15, luz(cor, .15));
    for (const a of [-2, -.9, .3, 2.5, 1.5]) fl(a, 6, 9.5, '#cfdf9f', 1.05); t.forma(crespa(X, Y - 3 * k, 6.5 * k, 5.2 * k, 5, 0), { cor: '#e2eab0', r: 0, w: 1.3 }); };
  F.cenoura = (t, x, y, o) => { const z = o.z || 0, k = o.k || 1, [X, Y] = P(x, y, z), r = t.r;
    t.forma([[X - 8 * k, Y + 2], [X - 7 * k, Y - 6 * k], [X, Y - 9 * k], [X + 7 * k, Y - 6 * k], [X + 8 * k, Y + 2], [X, Y + 5 * k]], { cor: C.cenoura, curva: true, w: 2, sombra: [[[X + 2, Y - 12], [X + 12, Y - 8], [X + 10, Y + 8], [X + 1, Y + 6]]] });
    F.rama(t, X, Y - 7 * k, k, r); };
  F.rama = (t, X, Y, k, r) => { const fr = [-.95, .95, -.55, .6, -.2, .25]; fr.forEach((u, i) => { const H = (44 - Math.abs(u) * 12 + r() * 6) * k, ex = X + u * 26 * k, ey = Y - H + Math.abs(u) * 10 * k; const c = curva([[X, Y], [X + u * 9 * k, Y - H * .5], [ex, ey]], false, 8);
      const cor = varia(i < 2 ? '#8aa56c' : i < 4 ? '#a3bb78' : '#bfd08c', r, 7); const lob = []; const n = c.length; const esq = [], dir = [];
      for (let j = 2; j < n; j++) { const s = j / (n - 1), a = c[Math.max(0, j - 1)], b = c[Math.min(n - 1, j + 1)], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / dl, ny = (b[0] - a[0]) / dl; const lar = (j % 2 ? 9.5 : 4.5) * k * Math.sin(PI * Math.min(1, s * .8 + .18)) + 1; esq.push([c[j][0] + nx * lar, c[j][1] + ny * lar - (j % 2 ? 2 : 0)]); dir.unshift([c[j][0] - nx * lar, c[j][1] - ny * lar - (j % 2 ? 2 : 0)]); }
      t.linha(c.slice(0, 5), { w: 2 }); t.forma([...esq, [ex, ey - 4 * k], ...dir], { cor, curva: true, w: 1.15, trem: .2 }); t.linha(c.slice(3), { w: 1, cor: sombra(cor, 1.4) }); }); };
  F.milho = (t, x, y, o) => { const z = o.z || 0, k = o.k || 1, [X, Y] = P(x, y, z), r = t.r, H = 112 * k, s = o.i % 2 ? 1 : -1; const v = q => varia(luz(q, .18), r, 7);
    const fol = (h, a, len, cor, cai) => t.folha(X, Y - H * h, a, len * k, 7.5 * k, v(cor), { k: Math.cos(a) > 0 ? .28 : -.28, cai, w: 1.3 });
    fol(.28, -PI / 2 - s * .85, 46, C.folhaEsc, .25); fol(.55, -PI / 2 + s * .8, 48, C.folhaEsc, .3);
    t.forma([[X - 3.6 * k, Y], [X - 2.6 * k, Y - H], [X + 2.6 * k, Y - H], [X + 3.8 * k, Y]], { cor: '#b4c07c', r: 1, w: 1.8 });
    for (const u of [-.5, 0, .5, -.25, .28]) t.folha(X, Y - H + 2, -PI / 2 + u, 21 * k, 2.6, '#e3c884', { k: u * .5, w: 1.3, nervura: false });
    // espiga
    const ex = X + s * 9 * k, ey = Y - H * .56, rot = s * .3; t.forma(elipse(ex, ey - 7 * k, 7.6 * k, 16 * k, rot), { cor: C.milho, r: 0, w: 1.9, sombra: [elipse(ex + 7 * k, ey - 4 * k, 6 * k, 18 * k, rot)], dentro: () => { for (let i = -3; i <= 3; i++) t.linha([[ex - 9, ey - 7 * k + i * 4.4 * k], [ex + 9, ey - 7 * k + i * 4.4 * k + s * 2]], { w: .9, cor: '#c79a45' }); for (const q of [-2.5, 2.5]) t.linha([[ex + q - s * 4, ey + 8], [ex + q + s * 5, ey - 24 * k]], { w: .9, cor: '#c79a45' }); } });
    t.folha(ex - s * 2, ey + 12 * k, -PI / 2 + s * .75, 23 * k, 5.5 * k, '#b7c884', { k: -s * .3, w: 1.6 }); t.folha(ex - s * 3, ey + 12 * k, -PI / 2 - s * .15, 22 * k, 5 * k, '#a5ba72', { k: s * .1, w: 1.6 });
    fol(.2, -PI / 2 + s * .95, 44, C.folha, .3); fol(.42, -PI / 2 - s * .75, 50, C.folhaClara, .32); fol(.74, -PI / 2 - s * .5, 38, C.folha, .25); fol(.8, -PI / 2 + s * .6, 36, C.folhaClara, .25); };

  // ---------- caminhonete ----------
  S.caminhonete = (x, y) => casco([...sCaixa(x, y, 2.85, 1.25, .7, .1), ...sCaixa(x + 1.2, y + .08, .85, 1.1, 1.3, .1)]);
  F.caminhonete = (t, x, y) => { const az = '#8fb0ba', w = 1.25, Y1 = y + w; const q = (a, b, z) => P(x + a, y + b, z); const lado = (a, z) => q(a, w, z);
    const roda = (a, f) => { const R = .3, c = []; const cc = (rr, yy) => { const s = []; for (let i = 0; i < 24; i++) { const an = i / 24 * 2 * PI; s.push(q(a + rr * Math.cos(an), yy, R + rr * Math.sin(an))); } return s; }; t.forma(casco([...cc(R, w - .2), ...cc(R, w + .03)]), { cor: sombra(C.pneu), r: 0 }); t.forma(cc(R, w + .03), { cor: C.pneu, r: 0, w: 2 }); t.forma(cc(R * .56, w + .03), { cor: '#efe4cd', r: 0, w: 1.6 }); t.forma(cc(R * .2, w + .03), { cor: C.cinza, r: 0, w: 1.4 }); };
    { const s = []; for (let i = 0; i < 20; i++) { const an = i / 20 * 2 * PI; s.push(q(2.72, .22 + 0, .24 + .0) && q(2.72 + .02, .25 + .13 * Math.cos(an), .24 + .26 * Math.sin(an))); } t.forma(s, { cor: sombra(C.pneu), r: 0, w: 2 }); }
    // cacamba (fundo, lados)
    const z0 = .3, zc = .84, e = .07; const cs = sombra(az);
    t.forma([q(0, 0, zc), q(1.25, 0, zc), q(1.25, 0, z0), q(0, 0, z0)], { cor: cs, r: 1, w: 2 });
    t.forma([q(e, e, .5), q(1.2, e, .5), q(1.2, w - e, .5), q(e, w - e, .5)], { cor: sombra(C.madeira), r: 0, w: 1.4 });
    // carga
    const car = [[.3, .35, 'a'], [.72, .3, 'c'], [.3, .82, 'c'], [.78, .8, 'a'], [1.02, .55, 'm']]; for (const [a, b, k] of car) { if (k === 'a') F.alface(t, x + a, y + b, { z: .62, k: .95 }); else if (k === 'c') { for (const u of [-8, 0, 8]) { const p = q(a, b, .68); t.forma([[p[0] + u - 5, p[1] - 3], [p[0] + u + 5, p[1] - 3], [p[0] + u + 1.5, p[1] + 19], [p[0] + u - 1.5, p[1] + 19]], { cor: C.cenoura, r: 3, w: 1.6 }); t.folha(p[0] + u, p[1] - 3, -1.8 + u * .05, 17, 4.5, C.folha, { w: 1.4 }); } } else { const p = q(a, b, .75); for (const u of [-7, 6]) t.forma(elipse(p[0] + u, p[1], 6.5, 13, u * .04), { cor: C.milho, r: 0, w: 1.6 }); } }
    // lado da cacamba
    t.forma([lado(0, zc), lado(1.25, zc), lado(1.25, z0), lado(0, z0)], { cor: az, r: 3, dentro: () => { t.mancha([lado(-.1, .42), lado(1.3, .42), lado(1.3, .2), lado(-.1, .2)], sombra(az, .7), { curva: false, r: 0 }); } });
    t.forma([lado(-.03, zc + .035), lado(1.27, zc + .035), lado(1.27, zc - .05), lado(-.03, zc - .05)], { cor: luz(az, .55), r: 2, w: 1.9 }); for (const a of [.42, .84]) t.linha([lado(a, zc - .06), lado(a, z0 + .04)], { w: 1.2 });
    t.forma([q(0, 0, zc + .035), lado(0, zc + .035), lado(.07, zc + .035), q(.07, 0, zc + .035)], { cor: luz(az, .55), r: 1.5, w: 1.6 });
    // cabine: corpo baixo + capo
    const capo = [[1.25, z0], [1.25, .88], [2.08, .88], [2.68, .8], [2.8, .7], [2.82, z0]];
    t.forma([...capo.map(([a, z]) => lado(a, z))], { cor: az, r: 5, dentro: () => { t.mancha([lado(1.2, .42), lado(2.9, .42), lado(2.9, .2), lado(1.2, .2)], sombra(az, .7), { curva: false, r: 0 }); } });
    t.forma([lado(2.08, .88), lado(2.68, .8), lado(2.8, .7), q(2.8, 0, .7), q(2.68, 0, .8), q(2.08, 0, .88)], { cor: luz(az, .42), r: 4 }); t.linha([q(2.1, w * .5, .885), q(2.68, w * .5, .81)], { w: 1.3 });
    // frente
    t.forma([lado(2.81, .7), q(2.81, 0, .7), q(2.82, 0, z0), lado(2.82, z0)], { cor: cs, r: 4 });
    const fr = (b0, b1, z, zz) => [q(2.82, b0, zz), q(2.82, b1, zz), q(2.82, b1, z), q(2.82, b0, z)]; t.forma(fr(w - .36, .36, .42, .62), { cor: '#6d6a70', r: 3, w: 1.7 }); for (const z of [.47, .52, .57]) t.linha([q(2.82, w - .4, z), q(2.82, .4, z)], { w: 1.6, cor: '#e2dcca' });
    for (const b of [w - .19, .19]) { const s = []; for (let i = 0; i < 18; i++) { const an = i / 18 * 2 * PI; s.push(q(2.84, b + .12 * Math.cos(an), .53 + .12 * Math.sin(an))); } t.forma(s, { cor: '#fdf0bf', r: 0, w: 1.9 }); }
    caixa(t, x + 2.8, y - .02, .24, .1, w + .04, .11, '#ddd8cc', { w: 2.1, wi: 1.2, r: 3 });
    // teto e vidros
    const zt = 1.42, a0 = 1.32, a1 = 1.96, i = .1; const T0 = [q(a0, i, zt), q(a1, i, zt), q(a1, w - i, zt), q(a0, w - i, zt)];
    t.forma([lado(1.27, .87), lado(2.06, .87), q(a1, w - i, zt), q(a0, w - i, zt)], { cor: C.creme, r: 4 });
    t.forma([lado(1.38, .93), lado(1.95, .93), q(a1 - .05, w - i, zt - .1), q(a0 + .06, w - i, zt - .1)], { cor: C.azulClaro, r: 5, w: 1.7, luz: [[lado(1.4, .9), lado(1.58, .9), q(1.72, w - i, zt), q(1.5, w - i, zt)]], corL: '#eef3e6' });
    t.forma([lado(2.06, .87), q(2.06, 0, .87), q(a1, i, zt), q(a1, w - i, zt)], { cor: sombra(C.creme), r: 4 });
    t.forma([q(2.05, w - .1, .92), q(2.05, .1, .92), q(a1 + .02, i + .08, zt - .09), q(a1 + .02, w - i - .08, zt - .09)], { cor: '#a8c0c8', r: 5, w: 1.7, luz: [[q(2.05, .75, .9), q(2.05, .55, .9), q(a1, .4, zt), q(a1, .6, zt)]], corL: '#d5e2df' });
    t.forma(T0.map(p => [p[0], p[1]]), { cor: luz(C.creme, .5), r: 9 });
    t.linha([lado(1.32, .86), lado(1.32, .36)], { w: 1.4 }); t.linha([lado(2.02, .86), lado(2.02, .5), lado(1.96, .36)], { w: 1.4 }); { const p = lado(1.42, .74), p2 = lado(1.56, .74); t.linha([p, p2], { w: 3 }); }
    // para-lamas e rodas
    for (const a of [.55, 2.38]) { const s = []; for (let j = 0; j <= 12; j++) { const an = PI * j / 12; s.push(lado(a + .4 * Math.cos(an), .32 + .38 * Math.sin(an))); } t.forma(s, { cor: luz(az, .15), r: 1, w: 2 }); roda(a); }
    { const p = lado(2.0, 1.0); t.forma(elipse(p[0] + 9, p[1] + 2, 5, 7), { cor: C.cinza, r: 0, w: 1.6 }); } };

  // ---------- coisas do lote arrumado ----------
  S.barril = (x, y) => sCil(x, y, .27, .62);
  F.barril = (t, x, y) => { const c = cil(t, x, y, 0, .27, .66, '#c39a70', { oco: '#a9c9cf', dentro: (cx, cb, ct, rx, ry) => { for (const u of [-.6, -.2, .25, .65]) t.linha([[cx + u * rx, ct], [cx + u * rx, cb + ry]], { w: 1.2, cor: '#8a6547' }); for (const z of [.2, .72]) { const yy = cb + (ct - cb) * z; t.linha(elipse(cx, yy, rx, ry, 0, 0, PI, 14), { w: 4.5, cor: '#858a90' }); t.linha(elipse(cx, yy - 2.5, rx, ry, 0, 0, PI, 14), { w: 1.2 }); } } }); };
  function vaso(t, x, y, k, flor) { const [X, Y] = P(x, y); const c = cil(t, x, y, 0, .13 * k, .24 * k, C.telhaClara, { r2: .17 * k, topo: C.terraEsc }); for (const [a, l] of [[-2.6, 25], [-.55, 25], [-2.05, 32], [-1.1, 32], [-1.57, 36]]) { t.folha(X, c.ct, a, l * k, 5.5 * k, a < -1.8 ? C.folha : C.folhaEsc, { k: a < -1.57 ? -.2 : .2, w: 1.5 }); if (flor) { const fx = X + Math.cos(a) * l * k, fy = c.ct + Math.sin(a) * l * k; t.uniao([0, 1, 2, 3, 4].map(i => elipse(fx + 5 * Math.cos(i * 1.257), fy + 4.4 * Math.sin(i * 1.257), 3.9, 3.6)), { cor: flor, w: 1.2, r: 0 }); t.mancha(elipse(fx, fy, 2.3), C.milho, { curva: false, r: 0 }); } } }
  S.vaso = S.vaso2 = (x, y) => sCil(x, y, .16, .5); F.vaso = (t, x, y) => vaso(t, x, y, 1.15, '#e7a08f'); F.vaso2 = (t, x, y) => vaso(t, x, y, 1.2, '#fbf3e2');
  S.banco = (x, y) => sCaixa(x, y, .62, .22, .3); F.banco = (t, x, y) => { for (const a of [.05, .5]) caixa(t, x + a, y + .03, 0, .08, .16, .26, C.madeiraEsc, { w: 1.9, wi: 1 }); caixa(t, x, y, .26, .64, .23, .06, C.madeiraClara, { w: 2.1, wi: 1.2 }); };
  S.lenha = (x, y) => sCaixa(x, y - .3, .35, .7, .3); F.lenha = (t, x, y) => { const tora = (a, z) => { const A = P(x - .1, y + a, z), B = P(x + .3, y + a, z); const s = []; t.forma(casco([...elipse(A[0], A[1], 6.5, 8), ...elipse(B[0], B[1], 6.5, 8)]), { cor: '#a98261', r: 0, w: 2 }); t.forma(elipse(B[0], B[1], 6.3, 8, -.1), { cor: C.madeiraClara, r: 0, w: 1.6 }); t.linha(elipse(B[0], B[1], 3, 4, -.1, 0, 5), { w: 1 }); }; for (const a of [-.3, -.11, .08, .27]) tora(a, .1); for (const a of [-.2, -.01, .18]) tora(a, .29); for (const a of [-.1, .09]) tora(a, .47); };
  function caixote(t, x, y, w, d, h, v) { const c = v ? C.madeiraVelha : C.madeiraClara; caixa(t, x, y, 0, w, d, h, c, { topo: '#7b5d48', wi: 1.6 }); for (const z of [h * .36, h * .68]) { t.linha([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y, z)], { w: 1.6 }); } for (const [a, b] of [[x + .05, y + d], [x + w - .05, y + d]]) t.linha([P(a, b, h), P(a, b, 0)], { w: 1.1 }); for (const b of [y + d - .05, y + .05]) t.linha([P(x + w, b, h), P(x + w, b, 0)], { w: 1.1 }); }
  S.caixoteCenoura = S.caixoteAlface = (x, y) => sCaixa(x - .28, y - .25, .56, .5, .32);
  F.caixoteCenoura = (t, x, y) => { caixote(t, x - .29, y - .26, .58, .52, .3); for (const [a, b] of [[-.14, -.12], [.08, -.14], [-.16, .1], [.0, .0], [.14, .08], [-.02, .15]]) { const p = P(x + a, y + b, .38); t.folha(p[0], p[1] - 4, -2.3 + a * 2, 21, 5.5, C.folha, { w: 1.4 }); t.folha(p[0], p[1] - 4, -1.3 + a * 2, 19, 5, C.folhaClara, { w: 1.4 }); t.forma([[p[0] - 7, p[1] - 3], [p[0] + 6, p[1] - 5], [p[0] + 13, p[1] + 13], [p[0] + 9, p[1] + 14]], { cor: C.cenoura, r: 4, w: 1.7 }); t.linha([[p[0] - 2, p[1] + 1], [p[0] + 4, p[1]]], { w: 1, cor: '#b3683a' }); } };
  F.caixoteAlface = (t, x, y) => { caixote(t, x - .29, y - .26, .58, .52, .3); for (const [a, b] of [[-.14, -.12], [.13, -.12], [-.14, .13], [.12, .12]]) F.alface(t, x + a, y + b, { z: .33, k: .72 }); };
  S.latao = (x, y) => sCil(x, y, .14, .55); F.latao = (t, x, y) => { const c = cil(t, x, y, 0, .15, .36, '#c5cbcc'); cil(t, x, y, .4, .09, .1, '#c5cbcc', { r2: .12 }); const p = P(x, y, .36); t.linha([[p[0] - 13, p[1] + 4], [p[0] - 19, p[1] + 9], [p[0] - 14, p[1] + 17]], { curva: true, w: 2.6 }); };
  S.espantalho = (x, y) => sCaixa(x - .05, y - .05, .1, .1, 1.7);
  F.espantalho = (t, x, y) => { const [X, Y0] = P(x, y, .2); const Y = Y0; t.forma([[X - 4, Y], [X - 3, Y - 118], [X + 3, Y - 118], [X + 4, Y]], { cor: C.madeiraEsc, r: 1, w: 2 }); t.forma([[X - 48, Y - 112], [X + 48, Y - 122], [X + 48, Y - 116], [X - 48, Y - 106]], { cor: C.madeiraEsc, r: 1, w: 2 });
    for (const s of [-1, 1]) for (const u of [-.4, 0, .4]) t.folha(X + s * 38, Y - 111 - s * 5, (s > 0 ? 0 : PI) + u, 17, 2.4, C.palha, { w: 1.2, nervura: false });
    t.forma([[X - 40, Y - 121], [X - 15, Y - 127], [X + 16, Y - 129], [X + 41, Y - 128], [X + 40, Y - 109], [X + 17, Y - 108], [X + 19, Y - 68], [X - 18, Y - 64], [X - 16, Y - 105], [X - 39, Y - 101]], { cor: '#cf8372', r: 4, dentro: () => { for (const a of [-34, -24, -8, 6, 24, 34]) t.linha([[X + a, Y - 135], [X + a + 2, Y - 60]], { w: 2.6, cor: '#b56a60' }); for (const a of [-120, -112, -96, -82, -70]) t.linha([[X - 45, Y + a + 3], [X + 45, Y + a - 4]], { w: 2.4, cor: '#e6ab93' }); }, sombra: [] });
    t.forma(elipse(X, Y - 143, 17, 17), { cor: '#ecd6a8', r: 0, sombra: [elipse(X + 13, Y - 138, 12, 20)] }); for (const a of [-6, 6]) { t.linha([[X + a - 3, Y - 148], [X + a + 3, Y - 142]], { w: 2 }); t.linha([[X + a + 3, Y - 148], [X + a - 3, Y - 142]], { w: 2 }); } t.linha([[X - 7, Y - 136], [X, Y - 133], [X + 7, Y - 136]], { curva: true, w: 1.8 });
    chapeu(t, X, Y - 155, 1); };
  function chapeu(t, X, Y, k) { t.forma(elipse(X, Y, 29 * k, 10 * k, -.05), { cor: '#e6cc8d', r: 0, w: 2.3, sombra: [elipse(X + 16 * k, Y + 3 * k, 18 * k, 9 * k)] }); t.forma([[X - 15 * k, Y - 1], [X - 13 * k, Y - 17 * k], [X - 4 * k, Y - 21 * k], [X + 7 * k, Y - 20 * k], [X + 14 * k, Y - 15 * k], [X + 15 * k, Y - 1], [X, Y + 4 * k]], { cor: '#e6cc8d', r: 5 * k, w: 2.2, dentro: () => t.linha([[X - 20 * k, Y - 5 * k], [X, Y - 1 * k], [X + 20 * k, Y - 6 * k]], { curva: true, w: 5 * k, cor: '#b96f5c' }), sombra: [[[X + 4 * k, Y - 25 * k], [X + 22 * k, Y - 22 * k], [X + 20 * k, Y + 5], [X + 6 * k, Y + 5]]] }); }

  // ---------- gente e bicho (na versao 4 estes saem e entram os do modelo 3D) ----------
  S.pessoa = (x, y) => sCil(x, y, .2, 1.1);
  F.pessoa = (t, x, y) => { const [X, Y] = P(x, y); const jeans = '#7f98a8', cam = '#e9c98a';
    for (const s of [-1, 1]) { t.forma([[X + s * 9 - 8, Y - 32], [X + s * 9 + 8, Y - 32], [X + s * 10 + 7, Y - 6], [X + s * 10 - 7, Y - 6]], { cor: s > 0 ? sombra(jeans) : jeans, r: 3 }); t.forma([[X + s * 10 - 9, Y - 12], [X + s * 10 + 8, Y - 12], [X + s * 10 + 9 - (s < 0 ? 4 : 0), Y + 2], [X + s * 10 - 12 + (s > 0 ? 3 : 0), Y + 2]], { cor: '#8a6248', r: 5 }); }
    // braco de tras, corpo, macacao
    t.forma([[X + 15, Y - 62], [X + 26, Y - 58], [X + 30, Y - 36], [X + 21, Y - 33], [X + 15, Y - 45]], { cor: sombra(cam), r: 5 }); t.forma(elipse(X + 26, Y - 31, 6.5, 6.5), { cor: sombra(C.pele, .6), r: 0, w: 2 });
    t.forma([[X - 19, Y - 64], [X + 19, Y - 64], [X + 20, Y - 28], [X - 20, Y - 28]], { cor: cam, r: 8, sombra: [[[X + 7, Y - 70], [X + 26, Y - 70], [X + 26, Y - 20], [X + 9, Y - 20]]], curvaS: false }); t.forma([[X - 13, Y - 53], [X + 13, Y - 53], [X + 20, Y - 36], [X + 19, Y - 26], [X - 19, Y - 26], [X - 20, Y - 36]], { cor: jeans, r: 4, sombra: [[[X + 7, Y - 70], [X + 26, Y - 70], [X + 26, Y - 20], [X + 9, Y - 20]]], curvaS: false }); for (const s of [-1, 1]) t.linha([[X + s * 11, Y - 53], [X + s * 13, Y - 65]], { w: 3.6, cor: '#5f7788' }); t.linha([[X - 7, Y - 44], [X + 7, Y - 44], [X + 6, Y - 35], [X - 6, Y - 35], [X - 7, Y - 44]], { w: 1.2 });
    // braco da frente segurando caixote de milho
    t.uniao([elipse(X, Y - 82, 21, 19)], { cor: C.pele, r: 0, dentro: () => { t.mancha(elipse(X + 19, Y - 78, 11, 22), sombra(C.pele, .7), { curva: false, r: 0 }); t.mancha(elipse(X - 1, Y - 100, 24, 9), sombra(C.pele, .7), { curva: false, r: 0 }); } });
    for (const a of [-8, 7]) t.mancha(elipse(X + a, Y - 81, 2.3, 3.2), C.traco, { curva: false, r: 0 }); for (const a of [-13, 12]) t.mancha(elipse(X + a, Y - 75, 4.5, 3), '#f2a48f', { curva: false, r: 0 }); t.linha([[X - 5, Y - 73], [X, Y - 70], [X + 5, Y - 73]], { curva: true, w: 1.7 }); t.linha([[X - 1, Y - 80], [X - 3, Y - 77], [X, Y - 76]], { curva: true, w: 1.4 });
    for (const s of [-1, 1]) { t.forma([[X + s * 19, Y - 92], [X + s * 24, Y - 84], [X + s * 24, Y - 66], [X + s * 18, Y - 70]], { cor: '#7d5a45', r: 5, w: 2 }); }
    chapeu(t, X, Y - 94, 1.05);
    t.forma([[X - 25, Y - 60], [X - 15, Y - 62], [X - 14, Y - 44], [X - 22, Y - 34], [X - 31, Y - 38]], { cor: cam, r: 5 }); t.forma(elipse(X - 25, Y - 33, 6.8, 6.8), { cor: C.pele, r: 0, w: 2 }); };
  S.cachorro = (x, y) => sCaixa(x - .22, y - .1, .5, .22, .38);
  F.cachorro = (t, x, y) => { const [X, Y] = P(x, y), c = '#dba566', s = sombra(c); // caramelo, olhando para a esquerda
    for (const a of [15, -9]) t.forma([[X + a - 4, Y - 22], [X + a + 4, Y - 22], [X + a + 4, Y - 4], [X + a - 5, Y - 4]], { cor: s, r: 3, w: 2 });
    t.folha(X + 24, Y - 32, -.9, 27, 5, c, { k: -.5, nervura: false, w: 2.1 });
    t.uniao([elipse(X + 5, Y - 26, 24, 13, .06), elipse(X - 13, Y - 31, 12, 14)], { cor: c, r: 0, dentro: () => { t.mancha(elipse(X + 8, Y - 14, 28, 9), s, { curva: false, r: 0 }); t.mancha(elipse(X - 20, Y - 26, 6, 11), '#f4dfb8', { curva: false, r: 0 }); } });
    for (const a of [20, -14]) t.forma([[X + a - 4, Y - 20], [X + a + 5, Y - 20], [X + a + 4, Y + 1], [X + a - 7, Y + 1]], { cor: c, r: 3, w: 2 });
    t.uniao([elipse(X - 21, Y - 47, 15, 13), elipse(X - 32, Y - 42, 9, 7.5)], { cor: c, r: 0, dentro: () => { t.mancha(elipse(X - 34, Y - 40, 9, 7), '#f4dfb8', { curva: false, r: 0 }); } });
    t.forma([[X - 14, Y - 58], [X - 4, Y - 56], [X - 2, Y - 40], [X - 9, Y - 38]], { cor: '#b87f4d', r: 5, w: 2 }); t.forma([[X - 31, Y - 57], [X - 24, Y - 60], [X - 27, Y - 48], [X - 33, Y - 47]], { cor: '#b87f4d', r: 4, w: 1.8 });
    t.mancha(elipse(X - 40, Y - 45, 3.6, 2.8), C.traco, { curva: false, r: 0 }); for (const a of [-29, -19]) t.mancha(elipse(X + a, Y - 49, 2, 2.6), C.traco, { curva: false, r: 0 }); t.linha([[X - 38, Y - 41], [X - 33, Y - 37], [X - 28, Y - 39]], { curva: true, w: 1.5 }); t.linha([[X - 21, Y - 34], [X - 12, Y - 32], [X - 5, Y - 36]], { curva: true, w: 4, cor: '#c0604f' }); };
  S.galinha = (x, y) => sCil(x, y, .15, .3); S.pintinho = (x, y) => sCil(x, y, .06, .1);
  F.galinha = (t, x, y, o) => { const [X, Y] = P(x, y), s = o.v ? 1 : -1, c = o.v ? '#fbf3e2' : '#c98a62'; const m = a => X + a * s;
    for (const a of [-3, 6]) { t.linha([[m(a), Y - 12], [m(a), Y - 1]], { w: 2.4, cor: '#cf8a45' }); t.linha([[m(a - 5), Y + 1], [m(a), Y - 1], [m(a + 4), Y + 1]], { w: 2, cor: '#cf8a45' }); }
    for (const [a, l] of [[-.5, 20], [-.9, 22], [-1.3, 18]]) t.folha(m(13), Y - 24, s > 0 ? a : PI - a, l, 5.5, o.v ? '#e8d9bd' : '#8d5a45', { k: -.25 * s, nervura: false, w: 1.9 });
    t.uniao([elipse(m(1), Y - 21, 18, 13.5, .1 * s), elipse(m(-13), Y - 33, 8, 13, .2 * s), elipse(m(-16), Y - 42, 8, 7.5)], { cor: c, r: 0, dentro: () => { t.mancha(elipse(m(4), Y - 11, 22, 7), sombra(c), { curva: false, r: 0 }); } });
    t.linha([[m(-6), Y - 26], [m(0), Y - 15], [m(10), Y - 17], [m(14), Y - 25]], { curva: true, w: 1.8 }); t.linha([[m(-1), Y - 23], [m(4), Y - 19], [m(9), Y - 22]], { curva: true, w: 1.3 });
    t.uniao([elipse(m(-19), Y - 50, 3.5, 4), elipse(m(-14), Y - 51.5, 3.7, 4.5), elipse(m(-9.5), Y - 49, 3.2, 3.6)], { cor: C.vermelho, w: 1.7, r: 0 }); t.forma([[m(-23), Y - 44], [m(-31), Y - 40.5], [m(-23), Y - 38]], { cor: '#ecb14e', r: 1.5, w: 1.8 }); t.forma(elipse(m(-21), Y - 34, 2.8, 4), { cor: C.vermelho, r: 0, w: 1.5 }); t.mancha(elipse(m(-18), Y - 43.5, 1.7, 2), C.traco, { curva: false, r: 0 }); };
  F.pintinho = (t, x, y) => { const [X, Y] = P(x, y); for (const a of [-2, 3]) t.linha([[X + a, Y - 4], [X + a, Y + 1]], { w: 1.7, cor: '#cf8a45' }); t.uniao([elipse(X + 1, Y - 8, 8, 6.5), elipse(X - 5, Y - 14, 5.8, 5.4)], { cor: '#f6d677', r: 0, w: 2 }); t.forma([[X - 10, Y - 15], [X - 15, Y - 13], [X - 10, Y - 11.5]], { cor: C.cenoura, r: 1, w: 1.4 }); t.mancha(elipse(X - 7, Y - 15, 1.3), C.traco, { curva: false, r: 0 }); };

  // ---------- tralha ----------
  function pneuDeitado(t, x, y, z, k = 1) { const [X, Y] = P(x, y, z), R = 33 * k, H = 15 * k; t.forma([...elipse(X, Y, R, R * .5, 0, 0, PI, 18), ...elipse(X, Y - H, R, R * .5, 0, PI, 2 * PI, 18)], { cor: C.pneu, r: 0, sombra: [[[X + 4, Y - H - 20], [X + 50, Y - H - 20], [X + 50, Y + 30], [X + 8, Y + 30]]], curvaS: false }); for (let i = 0; i < 13; i++) { const a = .12 + i / 13 * 2.95, p = [X + R * Math.cos(a), Y + R * .5 * Math.sin(a)]; t.linha([[p[0], p[1] - 2], [p[0] - 2, p[1] - H * .55]], { w: 1.8, cor: '#3f3c43' }); }
    t.forma(elipse(X, Y - H, R, R * .5), { cor: '#7b7a80', r: 0, w: 1.9 }); t.linha(elipse(X, Y - H, R * .8, R * .4, 0, 0, 6), { w: 1.2 }); t.forma(elipse(X, Y - H, R * .56, R * .27), { cor: '#c9b07f', r: 0, w: 2, sombra: [elipse(X - 6, Y - H - 5, R * .55, R * .24)], corS: '#4d4850' }); }
  S.pneu = (x, y) => sCil(x, y, .36, .2); F.pneu = (t, x, y) => { pneuDeitado(t, x, y, 0, 1.05); const p = P(x, y, .1); for (const u of [-.35, .1, .5]) t.folha(p[0] + u * 8, p[1] - 2, -PI / 2 + u, 27, 4, '#a3ab68', { k: u * .4, w: 1.4, nervura: false }); };
  S.pneuPilha = (x, y) => sCil(x, y, .36, .42); F.pneuPilha = (t, x, y) => { pneuDeitado(t, x, y, 0, 1.05); pneuDeitado(t, x - .06, y + .03, .2, 1); };
  function lata(t, X, Y, deitada, k, rot, cor) { const c = t.c; c.save(); c.translate(X, Y); if (deitada) { c.rotate(rot); } const a = 9.5 * k, h = 23 * k; const y0 = deitada ? h / 2 : 0;
    t.forma([...elipse(0, y0, a, a * .45, 0, 0, PI, 12), ...elipse(0, y0 - h, a, a * .45, 0, PI, 2 * PI, 12)], { cor: '#c2c4c0', r: 0, w: 2.2, dentro: () => { t.mancha([[-20, y0 - h * .72 + 4], [0, y0 - h * .72 + 8], [20, y0 - h * .72 + 4], [20, y0 - h * .25 + 3], [0, y0 - h * .25 + 7], [-20, y0 - h * .25 + 3]], cor, { curva: false, r: 0 }); t.mancha([[2, y0 - h * 1.3], [20, y0 - h * 1.3], [20, y0 + 10], [4, y0 + 10]], 'rgba(90,70,110,.24)', { curva: false, r: 0 }); t.mancha(elipse(-4, y0 - 2, 4, 3), C.ferrugem, { curva: false, r: 0 }); } });
    t.forma(elipse(0, y0 - h, a, a * .45), { cor: '#75696a', r: 0, w: 1.8 }); if (!deitada) t.forma(elipse(5 * k, y0 - h - 8 * k, a * .8, a * .62, .9), { cor: '#d7d7d0', r: 0, w: 1.7 }); c.restore(); }
  S.lata = (x, y) => sCil(x, y, .12, .2); F.lata = (t, x, y, o) => { const [X, Y] = P(x, y); lata(t, X, Y - (o.d ? 8 : 0), o.d, 1.15, 1.25, [C.vermelho, '#d8a94f', '#7fa39b', '#c98a62'][(x * 7 | 0) % 4]); };
  S.garrafa = (x, y, o) => sCil(x, y, .08, o.d ? .1 : .4); F.garrafa = (t, x, y, o) => { const [X, Y] = P(x, y), c = t.c; c.save(); c.translate(X, Y - (o.d ? 6 : 0)); if (o.d) { c.rotate(-1.15); c.translate(0, 16); } const v = o.d ? '#b98a5c' : '#93ad83'; t.forma([[-7.5, 0], [-8, -23], [-3.4, -32], [-3.4, -42], [3.4, -42], [3.4, -32], [8, -23], [7.5, 0], [0, 3]], { cor: v, r: 3.5, w: 2.2, sombra: [[[2, -46], [12, -46], [12, 6], [3, 6]]], curvaS: false }); t.forma([[-7.6, -19], [0, -17], [7.6, -19], [7.6, -7], [0, -5], [-7.6, -7]], { cor: '#efe3c4', r: 0, w: 1.3 }); t.linha([[-5, -24], [-3, -29]], { w: 2, cor: '#f5f2dc' }); c.restore(); };
  S.balde = (x, y) => sCil(x, y, .17, .28); F.balde = (t, x, y) => { const c = cil(t, x, y, 0, .15, .32, '#9fb3b7', { r2: .21, oco: '#6f6b6e', dentro: (cx, cb, ct, rx) => { t.mancha(elipse(cx - 6, cb - 4, 9, 7), C.ferrugem, { curva: false, r: 0 }); t.mancha(elipse(cx + 8, cb - 14, 5, 6), C.ferrugem, { curva: false, r: 0 }); } }); t.linha([[c.cx - c.r2, c.ct], [c.cx - c.r2 - 6, c.ct + 14], [c.cx, c.ct + 23], [c.cx + c.r2 + 1, c.ct + 11], [c.cx + c.r2, c.ct]], { curva: true, w: 2 }); };
  S.saco = (x, y) => sCil(x, y, .24, .35); F.saco = (t, x, y) => { const [X, Y] = P(x, y), c = '#e8e2d6'; t.forma([[X - 26, Y + 4], [X - 29, Y - 12], [X - 18, Y - 28], [X - 6, Y - 35], [X - 12, Y - 48], [X, Y - 42], [X + 11, Y - 49], [X + 6, Y - 35], [X + 20, Y - 27], [X + 29, Y - 10], [X + 25, Y + 5], [X, Y + 9]], { cor: c, curva: true, sombra: [[[X + 6, Y - 34], [X + 36, Y - 34], [X + 36, Y + 14], [X - 6, Y + 14], [X + 10, Y - 8]]] }); for (const q of [[[X - 4, Y - 33], [X - 12, Y - 18], [X - 11, Y - 6]], [[X + 1, Y - 33], [X + 4, Y - 20], [X, Y - 10]], [[X + 5, Y - 32], [X + 16, Y - 16]], [[X - 20, Y - 2], [X - 10, Y + 2]]]) t.linha(q, { curva: true, w: 1.4 }); t.linha([[X - 6, Y - 35], [X, Y - 33], [X + 6, Y - 35]], { w: 3, cor: C.vermelho }); };
  S.caixote = (x, y) => sCaixa(x - .28, y - .25, .56, .5, .26); F.caixote = (t, x, y) => { caixote(t, x - .29, y - .26, .58, .52, .28, 1); const p = P(x + .1, y + .1, .3); t.forma([[p[0] - 34, p[1] - 22], [p[0] + 10, p[1] - 2], [p[0] + 6, p[1] + 6], [p[0] - 38, p[1] - 13]], { cor: '#c4b195', r: 1, w: 2 }); };
  F.papel = (t, x, y) => { const [X, Y] = P(x, y), r = t.r; const s = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, k = i % 2 ? .78 : 1.08; s.push([X + Math.cos(a) * 16 * k, Y - 9 + Math.sin(a) * 12 * k]); } t.forma(s, { cor: '#fbf7ec', r: 1, w: 1.9, sombra: [[[X + 2, Y - 12], [X + 20, Y - 18], [X + 20, Y + 8], [X - 8, Y + 8]]], curvaS: false, corS: '#d9d2d8' }); t.linha([[X - 10, Y - 12], [X - 1, Y - 8], [X + 3, Y - 17]], { w: 1.2 }); t.linha([[X - 1, Y - 8], [X + 4, Y - 1]], { w: 1.2 }); t.linha([[X + 5, Y - 10], [X + 12, Y - 7]], { w: 1.2 }); }; S.papel = (x, y) => sCil(x, y, .12, .12);
  F.telhas = (t, x, y) => { const r = t.r; for (const [a, b, rot] of [[-.2, -.12, .5], [.2, -.05, -.4], [0, .16, .1], [.32, .22, 1.1]]) { const [X, Y] = P(x + a, y + b); const c = t.c; c.save(); c.translate(X, Y - 4); c.rotate(rot); const q = r() < .5; t.forma(q ? [[-16, -5], [-14, -11], [14, -11], [17, -4], [15, 5], [2, 2], [-3, 7], [-15, 4]] : [[-15, -4], [-12, -11], [4, -11], [0, -4], [6, 1], [1, 6], [-14, 5]], { cor: varia(r() < .4 ? C.telhaClara : C.telha, r), r: 2, w: 2, sombra: [[[-20, 0], [20, 0], [20, 12], [-20, 12]]], curvaS: false }); t.linha([[-11, -7], [q ? 11 : 0, -7]], { w: 1.1, cor: C.telhaEsc }); c.restore(); } }; S.telhas = (x, y) => sCil(x, y, .3, .06);
  F.tabuas = (t, x, y) => { const tb = (a, z, w, cor) => { const [X, Y] = P(x, y, z); const c = t.c; c.save(); c.translate(X, Y); c.rotate(a); t.forma([[-w, 2], [w, 2], [w, 7], [-w, 7]], { cor: sombra(cor), r: 1, w: 2 }); t.forma([[-w, -8], [-w + 4, -4], [-w - 2, 0], [-w, 4], [w, 4], [w + 3, 0], [w - 3, -4], [w, -8]], { cor, r: 1, w: 2.2 }); t.linha([[-w + 10, -3], [w - 14, -3]], { w: 1.1, falha: .06 }); t.linha([[-w + 22, 1], [w - 30, 1]], { w: 1, falha: .08 }); for (const q of [-w + 8, w - 8]) { t.linha([[q, -3], [q + 1, -11]], { w: 2, cor: '#5d5558' }); } c.restore(); }; tb(.5, .04, 66, '#bda58a'); tb(-.42, .13, 60, '#cdb596'); tb(.12, .22, 52, '#b09a84'); }; S.tabuas = (x, y) => sCaixa(x - .55, y - .3, 1.1, .6, .15);
  S.barrilVelho = (x, y) => sCil(x, y, .29, .75); F.barrilVelho = (t, x, y) => { cil(t, x, y, 0, .29, .8, '#8fa3a4', { oco: '#5f5658', dentro: (cx, cb, ct, rx, ry) => { for (const [a, b, m, n] of [[-12, -8, 16, 12], [10, -30, 9, 14], [-18, -48, 8, 10], [16, 4, 12, 9]]) t.mancha(elipse(cx + a, cb + b, m, n), C.ferrugem, { curva: false, r: 0 }); for (const z of [.33, .66]) { const yy = cb + (ct - cb) * z; t.linha(elipse(cx, yy, rx, ry, 0, 0, PI, 14), { w: 1.8 }); t.linha(elipse(cx, yy - 4, rx, ry, 0, 0, PI, 14), { w: 1.4 }); } } }); };
  S.geladeira = (x, y) => sCaixa(x - .42, y - .35, .85, .7, 1.35);
  F.geladeira = (t, x, y) => { const c = '#dfe0d4', X0 = x - .42, Y0 = y - .35; const c2 = t.c; const [bx, by] = P(x, y); c2.save(); c2.translate(bx, by); c2.rotate(-.075); c2.translate(-bx, -by);
    caixa(t, X0, Y0, 0, .85, .7, 1.45, c, { r: 7, dentro: () => { for (const [a, z, m, n] of [[X0 + .15, .1, 17, 11], [X0 + .7, .05, 13, 15], [X0 + .1, 1.3, 9, 8]]) { const p = P(a, Y0 + .7, z); t.mancha(elipse(p[0], p[1], m, n), '#cf9a75'); } const p = P(X0 + .85, Y0 + .2, .1); t.mancha(elipse(p[0], p[1], 14, 18), '#a87a66'); } });
    const f = pl('y', Y0 + .7); t.linha([f(X0 + .02, .95), f(X0 + .84, .95)], { w: 2 }); t.forma(ret(f, X0 + .68, X0 + .75, 1.02, 1.25), { cor: C.cinza, r: 2, w: 1.7 }); t.forma(ret(f, X0 + .68, X0 + .75, .55, .85), { cor: C.cinza, r: 2, w: 1.7 }); t.linha([f(X0 + .2, .8), f(X0 + .32, .6), f(X0 + .28, .45)], { w: 1.3 }); c2.restore(); const m = P(x + .1, y + .4); };
  F.tijolos = (t, x, y) => { const r = t.r; for (const [a, b, z] of [[-.2, -.1, 0], [.08, -.1, 0], [-.2, .08, 0], [.12, .1, 0], [-.08, -.02, .1], [.34, .2, 0]]) caixa(t, x + a, y + b, z, .24, .13, .1, varia('#cf8d70', r), { w: 1.9, wi: 1.1 }); }; S.tijolos = (x, y) => sCaixa(x - .2, y - .1, .55, .35, .16);
  S.roda = (x, y) => sCil(x, y, .3, .1); F.roda = (t, x, y) => { const [X, Y] = P(x, y); const e = (k, d = 0) => elipse(X, Y - 6 + d, 33 * k, 17 * k); t.forma(e(1.02, 5), { cor: sombra('#a98561'), r: 0, w: 2.2 }); t.forma(e(1), { cor: '#b8946d', r: 0, w: 2.2 }); t.forma(e(.8), { cor: '#cdb585', r: 0, w: 1.8 }); for (let i = 0; i < 8; i++) { if (i === 2) continue; const a = i / 8 * 2 * PI + .2; const c = Math.cos(a), s = Math.sin(a) * .5; t.linha([[X, Y - 6], [X + 26 * c, Y - 6 + 26 * s]], { w: 5.5 }); t.linha([[X, Y - 6], [X + 26 * c, Y - 6 + 26 * s]], { w: 2.6, cor: '#b8946d' }); } t.forma(elipse(X, Y - 8, 8, 5), { cor: '#a07b58', r: 0, w: 1.9 }); };
  F.bota = (t, x, y) => { const [X, Y] = P(x, y, .1); t.forma([[X - 7, Y - 34], [X + 10, Y - 32], [X + 9, Y - 12], [X + 9, Y + 1], [X - 20, Y + 1], [X - 23, Y - 6], [X - 10, Y - 13]], { cor: '#96704f', r: 5, w: 2.3, sombra: [[[X + 1, Y - 40], [X + 20, Y - 40], [X + 20, Y + 6], [X + 2, Y + 6]]], curvaS: false }); t.forma([[X - 23, Y - 1], [X + 10, Y - 1], [X + 10, Y + 4], [X - 22, Y + 4]], { cor: '#6b5147', r: 1.5, w: 1.8 }); t.forma(elipse(X + 1.5, Y - 33, 8.5, 3.8, .1), { cor: '#5f4a42', r: 0, w: 1.7 }); for (const a of [-24, -18, -13]) t.linha([[X - 8, Y + a], [X - 1, Y + a + 2]], { w: 1.4, cor: '#ecdcb8' }); };
  F.poca = (t, x, y) => { const [X, Y] = P(x, y); t.forma([[X - 44, Y], [X - 26, Y - 13], [X + 4, Y - 12], [X + 26, Y - 17], [X + 46, Y - 3], [X + 26, Y + 12], [X, Y + 10], [X - 24, Y + 15]], { cor: '#b9ccca', curva: true, w: 1.6, traco: '#8a7a66', luz: [[[X - 30, Y - 4], [X + 4, Y - 8], [X + 8, Y - 3], [X - 24, Y + 2]]], corL: '#dfe9dd' }); };

  // embalagem amassada: as cores fortes e pequenas que dao graca na bagunca
  F.pacote = (t, x, y, o) => { const [X, Y] = P(x, y), c = t.c, cor = ['#8fb4d0', '#e39a5c', '#b9c46f'][o.c]; c.save(); c.translate(X, Y - 7); c.rotate([-.35, .3, .1][o.c]); t.forma([[-20, -11], [-12, -13], [0, -10], [12, -14], [20, -10], [18, 0], [21, 10], [10, 11], [0, 14], [-12, 10], [-21, 12], [-17, 1]], { cor, r: 2, w: 2.1, sombra: [[[4, -16], [26, -16], [26, 16], [-6, 16], [8, 2]]], curvaS: false }); t.forma(elipse(-1, 0, 9, 6.5, .2), { cor: '#fbf0cf', r: 0, w: 1.3 }); for (const s of [-1, 1]) t.linha([[s * 16, -9], [s * 14.5, 0], [s * 16.5, 9]], { w: 1.2 }); t.mancha(elipse(-1, 0, 4, 2.6), [C.milho, C.vermelho, C.folhaEsc][o.c], { curva: false, r: 0 }); c.restore(); }; S.pacote = (x, y) => sCil(x, y, .16, .06);
  // ---------- a mao ----------
  // punho fechado gorducho visto de cima; manga xadrez curta para ser nossa e nao a do anuncio
  F.maoFigura = (t, X, Y, k, o = {}) => { const q = (a, b) => [X + a * k, Y + b * k]; const el = (a, b, rx, ry, rot = 0) => elipse(X + a * k, Y + b * k, rx * k, ry * k, rot);
    t.forma([q(42, -46), q(78, -72), q(104, -40), q(70, -10)], { cor: '#8fb0ba', r: 8 * k, w: 3, dentro: () => { for (const a of [0, 1, 2, 3]) t.linha([q(44 + a * 13, -52 - a * 8), q(72 + a * 13, -8 - a * 8)], { w: 3, cor: '#6f95a3' }); for (const a of [0, 1, 2]) t.linha([q(44 + a * 9, -44 + a * 13), q(80 + a * 9, -74 + a * 13)], { w: 3, cor: '#c3d6da' }); } });
    t.forma([q(33, -42), q(50, -57), q(83, -12), q(64, 2)], { cor: '#f7efdc', r: 7 * k, w: 2.6 });
    const S1 = () => { t.mancha(curva([q(-20, 46), q(8, 30), q(34, 14), q(58, -14), q(80, 0), q(50, 60), q(-30, 70)], true), C.pelesombra, { curva: false, r: 0 }); };
    t.uniao([el(8, -14, 47, 39, -.35), el(-36, -14, 19, 14.5, .25), el(-38, 7, 20, 14.5, 0), el(-28, 27, 19, 13.5, -.25), el(-10, 40, 16, 12, -.4)], { cor: C.pele, r: 0, w: 3.1, dentro: S1 });
    for (const [a, b, c, d, e, f] of [[-52, -3, -38, -5, -24, -8], [-50, 18, -36, 16, -20, 11], [-34, 36, -24, 31, -10, 24]]) t.linha([q(a, b), q(c, d), q(e, f)], { curva: true, w: 2.4 });
    t.uniao([el(24, 26, 24, 14, -.62)], { cor: C.pele, r: 0, w: 3, dentro: () => t.mancha(el(34, 34, 24, 12, -.62), C.pelesombra, { curva: false, r: 0 }) }); t.mancha(el(30, 10, 17, 9, -.62), C.pele, { curva: false, r: 0 });
    for (const [a, b] of [[-14, -30], [-12, -14], [-6, 3]]) t.linha([q(a, b), q(a + 4, b + 3), q(a + 9, b + 2)], { curva: true, w: 1.6, cor: '#d98d78' });
    t.mancha(el(6, -34, 17, 6, -.3), '#ffdccb', { curva: false, r: 0 }); };
  S.mao = (x, y, o) => circ(x + .35, y - .1, .42);
  F.mao = (t, x, y, o) => { const v = o.velha; const [X, Y] = P(x, y, 1.05);
    if (v) { // arrancando um tufo de mato, terra caindo
      const bx = X - 46, by = Y + 8; for (const u of [-.9, .9, -.55, .5, -.15, .2]) t.folha(bx + u * 5, by - 4, -PI / 2 - .75 + u * .7, 74 - Math.abs(u) * 14, 6, u < 0 ? '#a8ab68' : '#8e9f5f', { k: u * .5, nervura: false, w: 1.7 });
      F.maoFigura(t, X + 6, Y, .92);
      const rx = X - 18, ry = Y + 46; for (const u of [-1, -.5, 0, .5, 1]) t.linha([[rx + u * 4, ry], [rx + u * 9, ry + 12], [rx + u * 13 - 3, ry + 24 - Math.abs(u) * 6]], { curva: true, w: 2.2, cor: '#8a6a4e' }); t.uniao([elipse(rx - 7, ry + 5, 9, 7), elipse(rx + 6, ry + 7, 9, 7)], { cor: C.terra, w: 1.8, r: 0 });
      for (const [a, b, s] of [[-20, 34, 4], [2, 40, 3], [14, 30, 3.5], [-8, 52, 2.6], [20, 48, 2.4]]) t.forma(elipse(rx + a, ry + b, s, s * .85), { cor: C.terra, r: 0, w: 1.4 });
      for (const [a, b, c, d] of [[-86, -30, -98, -42], [-94, -6, -110, -8], [-70, -50, -78, -64]]) t.linha([[X + a, Y + b], [X + c, Y + d]], { w: 2.6 });
    } else { // regador
      const zc = '#a9c0c6'; const bx = X - 2, by = Y + 26; // corpo do regador
      const g0 = [[bx - 34, by + 10], [bx - 92, by - 6], [bx - 95, by + 3], [bx - 34, by + 36]]; t.forma(g0, { cor: sombra(zc, .6), r: 3 }); t.forma([[bx - 87, by - 17], [bx - 105, by - 1], [bx - 100, by + 16], [bx - 82, by + 2]], { cor: luz(zc, .4), r: 4, w: 2.4 });
      const c = t.c; c.save(); c.translate(bx, by); c.rotate(-.24); t.forma([...elipse(0, 40, 36, 15, 0, 0, PI, 14), ...elipse(0, -4, 31, 13, 0, PI, 2 * PI, 14)], { cor: zc, r: 0, sombra: [[[8, -30], [60, -30], [60, 70], [12, 70]]], curvaS: false }); t.linha(elipse(0, 27, 35, 14, 0, .1, PI - .1, 14), { w: 1.7 }); t.forma(elipse(0, -4, 31, 13), { cor: '#76898f', r: 0, w: 2 }); t.linha([[-22, -5], [-14, -44], [16, -46], [27, -3]], { curva: true, w: 8 }); t.linha([[-22, -5], [-14, -44], [16, -46], [27, -3]], { curva: true, w: 3.6, cor: zc }); c.restore();
      F.maoFigura(t, X + 12, Y - 18, .86);
      for (const [a, b, l] of [[-112, 22, 13], [-104, 34, 13], [-95, 26, 12], [-118, 46, 12], [-103, 58, 12], [-90, 48, 12], [-112, 72, 10], [-96, 78, 10], [-122, 64, 9]]) { const u = bx + a, w = by + b; t.forma([[u, w - l * .7], [u + 3.8, w + l * .15], [u, w + l * .45], [u - 3.8, w + l * .15]], { cor: '#a9cfdb', curva: true, w: 1.5, traco: '#5f8794' }); }
    } };
  g.FIG1 = { F, S, util: { circ, caixa, sCaixa, sCil, ret, pl, lata } };
})(window);
