// O quintal das galinhas: galinheiro (velho e arrumado), ninho, comedouro e ovo.
(function (g) {
  const { P, COR: C, ZH, SOMBRA } = g.CENA; const { sombra, luz, varia, mistura, elipse, curva, casco } = g.T; const { LISTA, chapa, bolha, sombras, sCaixa, sCil, sOval, caixa, tubo, em, capim } = g.MVP; const { ret, naFrente, noLado, area, multiplica, telhas, cumeeira } = g.CASAS; const PI = Math.PI;
  const PALHA = '#e3c27a', PALHAS = ['#ecd08c', '#d9b566', '#f3dc9f', '#cda65a'];
  const entre = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  const palhinha = (t, x, y, rx, ry, n, c = 13) => { for (let i = 0; i < n; i++) { const a = t.r() * 2 * PI, k = Math.sqrt(t.r()), X = x + Math.cos(a) * rx * k, Y = y + Math.sin(a) * ry * k, u = (t.r() - .5) * 1.5; t.linha([[X - Math.cos(u) * c / 2, Y - Math.sin(u) * c / 4], [X + Math.cos(u) * c / 2, Y + Math.sin(u) * c / 4]], { w: 2, cor: PALHAS[i % 4], trem: .2 }); } };

  // ---------- ovo ----------
  const formaDoOvo = (rx, ry) => { const s = []; for (let i = 0; i < 30; i++) { const a = i / 30 * 2 * PI, v = Math.sin(a); s.push([Math.cos(a) * rx * (1 + .15 * v - .05 * v * v), v * ry]); } return s; };
  /** Ovo com o meio em (x, y). A ponta fica para cima; giro deita. */
  function ovo(t, x, y, rx, giro = 0, cor = '#fdf1dc', w = 2.2) { const ry = rx * 1.27, f = formaDoOvo(rx, ry); em(t, x, y, giro, () => { const [dx, dy] = [-.3 * rx, -.26 * rx], c = Math.cos(-giro), s = Math.sin(-giro), ax = dx * c - dy * s, ay = dx * s + dy * c; t.forma(f, { cor: sombra(cor, .85), r: 0, w, trem: .25, dentro: () => { area(t, f.map(([a, b]) => [a * .97 + ax, b * .97 + ay]), cor); const l = [-.36 * rx, -.42 * ry], lx = l[0] * c - l[1] * s, ly = l[0] * s + l[1] * c; t.mancha(elipse(lx, ly, rx * .2, rx * .3, .5 - giro), '#fffdf6', chapa); } }); }); }
  LISTA['cenario/ovo'] = { modo: 'parada', novo: true, area: [90, 90, 40, 70], quadros: [{ semente: 4, d: t => { ovo(t, 0, -24, 20, .1, '#fdf1dc', 2.6); for (const [a, b] of [[7, -14], [10, -21], [2, -9]]) t.mancha(elipse(a, b, 1.3, 1.1), '#d9b98e', chapa); } }], s: sombras(elipse(8, -2, 21, 8)) };

  // ---------- ninho: 0, 1, 2 e 3 ou mais ovos ----------
  function ninho(t, n) { const R = 41, A = .5, h = 17, y = 3, topo = y - h; t.semente(31);
    for (let i = 0; i < 9; i++) { const a = .05 + (i + t.r() * .5) / 9 * 3.05, X = Math.cos(a) * R * .93, Y = y + Math.sin(a) * R * A * .93, u = a + (t.r() - .5) * 1.4, l = 5 + t.r() * 4; for (const [w, cor] of [[3, C.traco], [1.5, PALHAS[i % 4]]]) t.linha([[X, Y - 2], [X + Math.cos(u) * l, Y + Math.sin(u) * l * .6]], { w, cor, trem: .1 }); }
    t.forma([...elipse(0, y, R * .93, R * A * .93, 0, 0, PI, 18), ...elipse(0, topo, R, R * A, 0, PI, 2 * PI, 18)], { cor: PALHA, r: 0, w: 2.3, dentro: () => { multiplica(t, () => area(t, [[R * .5, -60], [R + 9, -60], [R + 9, 50], [R * .3, 50]], '#d6c8d4'));
      for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const a = .12 + (i + (j % 2) * .5) / 9 * 2.95, r = R * .99, X = Math.cos(a) * r, Y = topo + 5 + j * 6 + Math.sin(a) * r * A; t.linha([[X - 8, Y - 2 * Math.cos(a) - (i % 2) * 2], [X + 8, Y + 2 * Math.cos(a) * -1 + (i % 2) * 2]], { w: 2, cor: [...PALHAS, '#a9813f'][(i * 2 + j) % 5], trem: .3 }); } } });
    t.forma(elipse(0, topo, R, R * A), { cor: luz(PALHA, .35), r: 0, w: 2, dentro: () => { for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, k = .87; t.linha([[Math.cos(a) * R * k - 7 * Math.sin(a), topo + Math.sin(a) * R * A * k + 3.5 * Math.cos(a)], [Math.cos(a + .1) * R * (k + .06) + 7 * Math.sin(a), topo + Math.sin(a + .1) * R * A * (k + .06) - 3.5 * Math.cos(a)]], { w: 1.8, cor: ['#c99f52', '#fbeec4', '#dcb768'][i % 3], trem: .2 }); } } });
    t.forma(elipse(0, topo + 1, R * .74, R * A * .72), { cor: '#a97f48', r: 0, w: 1.7, dentro: () => { t.mancha(elipse(4, topo + 7, R * .62, R * A * .52), '#c99f5c', chapa); palhinha(t, 2, topo + 6, R * .55, R * A * .4, 9, 12); } });
    const O = [[], [[0, 0, 0]], [[-11, 0, -.28], [11, 1, .3]], [[0, -7, .05], [-15, 1, -.32], [13, 3, .3]]][n]; for (const [x, dy, gi] of O) ovo(t, x, topo - 5 + dy, 12.6, gi, '#fdf1dc', 2.1);
    if (n) { t.c.save(); t.c.beginPath(); t.c.rect(-60, topo, 120, 60); t.c.clip(); const b = [...elipse(0, topo + 1, R * .74, R * A * .72, 0, .28, PI - .28, 14), ...elipse(0, topo, R, R * A, 0, .28, PI - .28, 14).reverse()]; t.caminho(b); t.c.clip(); area(t, elipse(0, topo, R, R * A), luz(PALHA, .35)); for (let i = 0; i < 13; i++) { const a = .3 + i / 12 * 2.54, k = .87; t.linha([[Math.cos(a) * R * k - 7 * Math.sin(a), topo + Math.sin(a) * R * A * k + 3.5 * Math.cos(a)], [Math.cos(a) * R * (k + .04) + 7 * Math.sin(a), topo + Math.sin(a) * R * A * (k + .06) - 3.5 * Math.cos(a)]], { w: 1.8, cor: ['#c99f52', '#fbeec4', '#dcb768'][i % 3], trem: .2 }); } t.c.restore(); t.linha(elipse(0, topo + 1, R * .74, R * A * .72, 0, .3, PI - .3, 16), { w: 1.7 }); t.linha(elipse(0, topo, R, R * A, 0, .1, PI - .1, 20), { w: 1.8 }); }
    else { em(t, 7, topo + 1, -.35, () => { t.forma([[-11, 1], [-4, -5], [8, -4], [13, 0], [6, 4], [-4, 4]], { cor: '#fbf5e8', curva: true, w: 1.5 }); t.linha([[-15, 2], [9, 0]], { w: 1.1, cor: '#b59f8c' }); }); }
    for (const [x, u, l] of [[-34, -2.5, 13], [36, -.5, 12], [-12, 2.2, 10], [22, .9, 11]]) { const Y = topo + (x < -20 || x > 30 ? -2 : 18); t.linha([[x, Y], [x + Math.cos(u) * l, Y + Math.sin(u) * l]], { w: 3.4 }); t.linha([[x, Y], [x + Math.cos(u) * l, Y + Math.sin(u) * l]], { w: 1.6, cor: PALHAS[2] }); } }
  for (const n of [0, 1, 2, 3]) LISTA['cenario/ninho' + n] = { modo: 'parada', novo: true, area: [150, 130, 75, 75], quadros: [{ semente: 31, d: t => ninho(t, n) }], s: sombras(elipse(9, 3, 45, 21)) };

  // ---------- comedouro: cocho de madeira ao longo de x ----------
  function cocho(t, cheio) { const L = .56, l = .21, z0 = .08, z1 = .33, e = .05, mad = '#d5ae80';
    for (const x of [-L + .1, L - .2]) caixa(t, x, -l - .03, 0, .1, 2 * l + .06, .1, '#a97f59', { w: 2, wi: 1.2 });
    const F = (x, y, z) => { const k = .72 + .28 * (z - z0) / (z1 - z0); return P(x, y * k, z); };   // boca mais larga que o fundo
    // dentro
    const boca = [P(-L + e, -l + e, z1), P(L - e, -l + e, z1), P(L - e, l - e, z1), P(-L + e, l - e, z1)], fundo = [P(-L + e, -l * .5, z0 + .07), P(L - e, -l * .5, z0 + .07), P(L - e, l * .5, z0 + .07), P(-L + e, l * .5, z0 + .07)];
    const fora = [P(-L, -l, z1), P(L, -l, z1), P(L, l, z1), P(-L, l, z1)];
    t.forma([F(-L, l, z1), F(L, l, z1), F(L, l, z0), F(-L, l, z0)], { cor: mad, r: 1, w: 2, dentro: () => { t.linha([F(-L, l, .29), F(L, l, .29)], { w: 2.6, cor: luz(mad, .6) }); t.linha([F(-L, l, .2), F(L, l, .2)], { w: 1.3, cor: sombra(mad, 1.7) }); for (const x of [-.3, .22]) t.linha([F(x, l, .25), F(x + .16, l, .25)], { w: 1.1, cor: sombra(mad, 1.5) }); } });
    t.forma([F(L, l, z1), F(L, -l, z1), F(L, -l, z0), F(L, l, z0)], { cor: sombra(C.azul), r: 1, w: 2 });
    t.forma(fora, { cor: luz(mad, .4), r: 1.5, w: 2.3 }); t.forma(boca, { cor: '#8a6a4c', r: 1, w: 1.6, dentro: () => { area(t, [boca[0], boca[1], fundo[1], fundo[0]], '#a07b57'); area(t, [boca[0], boca[3], fundo[3], fundo[0]], '#75583f'); area(t, fundo, '#b38c63'); t.linha([fundo[0], fundo[1]], { w: 1.2 }); t.linha([fundo[0], boca[0]], { w: 1.2 }); t.linha([fundo[0], fundo[3]], { w: 1.2 }); if (!cheio) { for (const [a, b] of [[.1, .02], [-.2, .05], [.32, -.02]]) { const q = P(a, b, z0 + .07); t.forma(elipse(q[0], q[1], 2.6, 2), { cor: C.milho, r: 0, w: 1.1 }); } } } });
    // tira azul nas pontas, a cor da casa
    for (const x of [-L, L - e * 1.6]) t.forma([P(x, -l, z1), P(x + e * 1.6, -l, z1), P(x + e * 1.6, l, z1), P(x, l, z1)], { cor: C.azul, r: 1, w: 1.7 });
    if (cheio) { const base = [P(-L + .1, -l + e, z1), P(L - .1, -l + e, z1), P(L - .1, l - e, z1), P(-L + .1, l - e, z1)], a = base[0], b = base[1], c = base[2], d = base[3];
      const monte = [d, [d[0] - 1, d[1] - 7], entre(a, b, .12).map((v, i) => v - i * 8), entre(a, b, .36).map((v, i) => v - i * 16), entre(a, b, .62).map((v, i) => v - i * 17), entre(a, b, .88).map((v, i) => v - i * 11), [b[0] + 3, b[1] - 2], [c[0] + 1, c[1] + 1]];
      for (const [u, ang, k] of [[.18, -2.0, 1], [.5, -1.35, 1.1], [.84, -.9, .95]]) { const q = entre(a, b, u); t.folha(q[0], q[1] - 7, ang, 24 * k, 9 * k, u === .5 ? C.folhaClara : C.folha, { w: 1.7, k: .2 }); }
      t.forma(monte, { cor: '#f0c65c', curva: true, r: 0, w: 2, dentro: () => { multiplica(t, () => t.mancha([entre(d, c, -.1), entre(d, c, .5), [c[0] + 12, c[1] + 12], [b[0] + 14, b[1] - 6], entre(a, b, .82), entre(d, c, .6).map((v, i) => v - i * 9), entre(d, c, .2).map((v, i) => v - i * 7)], '#e6cfc0', chapa));
        for (let i = 0; i < 46; i++) { const u = .03 + (i + t.r()) / 46 * .94, v = [.08, .55, .85, .3, .68][i % 5] + (t.r() - .5) * .14, p = entre(entre(d, c, u), entre(a, b, u).map((w, j) => w - j * 15), v); t.forma(elipse(p[0], p[1], 3, 2.4, (i % 5) * .5), { cor: ['#fbdc86', '#f3c95c', '#dda53f', '#f8d272'][i % 4], r: 0, w: .9, traco: '#b98436', trem: .1 }); } } });
      { const q = entre(d, c, .33); t.folha(q[0] - 2, q[1] - 6, -.55, 23, 8, C.folhaClara, { w: 1.6, k: -.25 }); } } }
  for (const [n, cheio] of [['comedouroVazio', false], ['comedouroCheio', true]]) LISTA['cenario/' + n] = { modo: 'parada', novo: true, area: [190, 150, 95, 90], quadros: [{ semente: 12, d: t => cocho(t, cheio) }], s: sombras(sCaixa(-.56, -.21, 1.12, .42, .3)) };

  // ---------- galinheiro: casinhola de pé alto com rampa, e o cercadinho de tela do lado ----------
  // Ocupa 3 x 2, com o apoio no meio. velho = torto, com telha e tábua faltando, rampa caída e tela rasgada.
  function galinheiro(t, velho) { const v = velho, r = t.r; const Q = v ? (x, y, z = 0) => P(x + .11 * z, y - .03 * z, z - .05 * (x + 1.4) * (z > .2 ? 1 : 0)) : P;
    const X0 = -1.38, X1 = .22, YF = .42, YB = -.72, PE = .32, H = 1.2, CUME = 1.78, XM = (X0 + X1) / 2; const fy = naFrente(Q, YF), fx = noLado(Q, X1);
    const MAD = v ? ['#c0b09c', '#ad9c88', '#cbbba4', '#b5a48e'] : ['#e6c99c', '#dcb988', '#ecd3aa', '#e0c193'];
    const perna = (x, y, z1) => { const a = v ? Q(x, y, z1) : P(x, y, z1), b = P(x + (v ? .05 : 0), y); t.forma([[b[0] - 5, b[1]], [a[0] - 5, a[1]], [a[0] + 5, a[1]], [b[0] + 5, b[1]], [b[0], b[1] + 2.5]], { cor: v ? '#9c8a77' : C.madeiraEsc, r: 1, w: 2 }); };
    // cercadinho: moirões e tela. a parte de trás vem antes de tudo
    const CX = 1.45, CF = .84, CB = -.9, cor = v ? '#b3a28e' : MADEIRA_CLARA;
    const moirao = (x, y, h, inc = 0) => { const [X, Y] = P(x, y), T = h * ZH, i = inc * T; t.forma([[X - 5, Y], [X - 5 + i, Y - T], [X + i, Y - T - 5], [X + 5 + i, Y - T], [X + 5, Y], [X, Y + 3]], { cor, r: 1.2, w: 2.1, dentro: () => { t.mancha([[X + 1, Y + 5], [X + 1 + i, Y - T - 8], [X + 12 + i, Y - T - 8], [X + 12, Y + 5]], sombra(cor), chapa); } }); };
    /** Pano de tela entre dois pontos: losango grande, para não virar chiado de longe. rasga: de onde a tela acaba. */
    function tela(a, b, h, rasga) { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .19)), pt = (u, z) => P(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z), fim = rasga ?? 1; t.c.save(); t.caminho([pt(0, h), pt(fim, h - (rasga ? .06 : 0)), ...(rasga ? [pt(fim - .1, h * .72), pt(fim + .06, h * .5), pt(fim - .08, h * .25), pt(fim + .02, .03)] : [pt(1, .03)]), pt(0, .03)]); t.c.clip(); for (let i = -4; i <= n + 4; i++) for (const s of [-1, 1]) t.linha([pt(i / n, .03), pt((i + s * 3) / n, h)], { w: 1.15, cor: v ? '#a08f84' : '#8d989c', trem: .2 }); t.c.restore(); if (!rasga) for (const z of [h - .02, .05]) { t.linha([pt(0, z), pt(1, z)], { w: 4.4 }); t.linha([pt(0, z), pt(1, z)], { w: 2.2, cor: v ? '#b3a28e' : luz(cor, .3) }); } else t.linha([pt(0, h - .02), pt(fim * .6, h - .05), pt(fim, h - .2)], { w: 1.6, curva: true }); }
    const hc = .6;
    tela([X1 - .1, CB], [CX, CB], hc, v ? .55 : undefined); moirao(CX, CB, hc + .08, v ? .22 : 0);
    // chão do cercadinho: terra batida e palha
    { const q = P(.86, -.02); t.mancha(bolha(r, q[0], q[1], 66, 30, 11, .1), v ? '#dccaa2' : '#ddcb9c', { trem: .4 }); palhinha(t, q[0], q[1], 50, 20, v ? 6 : 16); if (!v) { const a = P(.62, -.5, .36), b = P(1.18, -.5, .36); for (const p of [a, b]) { t.linha([p, [p[0], p[1] + .36 * ZH]], { w: 7 }); t.linha([p, [p[0], p[1] + .36 * ZH]], { w: 3.4, cor: C.madeira }); } t.linha([[a[0] - 7, a[1] - 3.5], [b[0] + 7, b[1] + 3.5]], { w: 7.4 }); t.linha([[a[0] - 7, a[1] - 3.5], [b[0] + 7, b[1] + 3.5]], { w: 3.8, cor: C.madeiraClara }); } }
    // por baixo da casinhola
    area(t, [P(X0 + .08, YF), P(X1 - .04, YF), P(X1 - .04, YB + .1), P(X0 + .08, YB + .1)], v ? '#b9a98f' : '#b7b08c'); for (const [x, y] of [[X0 + .1, YB + .1], [X1 - .1, YB + .1], [X0 + .1, YF - .06], [X1 - .08, YF - .06]]) perna(x, y, PE + .05);
    // tábuas deitadas. alt(z) corta a empena
    const NT = 7, topoEm = a => H + (CUME - .08 - H) * (1 - Math.abs(a - XM) / ((X1 - X0) / 2)); const furos = v ? new Set(['f2', 'l3']) : new Set();
    const lados = z => { const d = z <= H ? (X1 - X0) / 2 : (X1 - X0) / 2 * Math.max(0, (CUME - .08 - z) / (CUME - .08 - H)); return [XM - d, XM + d]; };
    t.forma([fx(YF, PE), fx(YF, H), fx(YB, H), fx(YB, PE)], { cor: '#6b5a52', r: .5, w: 2 }); const nz = 5, passo = (H - PE) / nz;
    for (let i = 0; i < nz; i++) { const z = PE + i * passo, c = sombra(MAD[i % 4]), fura = furos.has('l' + i); for (const [a, b] of fura ? [[YF, .08], [-.3, YB]] : [[YF, YB]]) t.forma([fx(a, z + passo), fx(b, z + passo - (fura && a === YF ? .04 : 0)), fx(b, z), fx(a, z)], { cor: c, r: 1, w: 1.7, dentro: () => { t.linha([fx(a, z + passo - .025), fx(b, z + passo - .025)], { w: 2, cor: luz(c, .4) }); t.linha([fx(a - .2, z + passo * .4), fx(a - .55, z + passo * .4)], { w: 1, cor: sombra(c, 1.4) }); } }); }
    const empena = [fy(X0, PE), fy(X0, H), fy(XM, CUME - .08), fy(X1, H), fy(X1, PE)]; t.forma(empena, { cor: '#6b5a52', r: .5, w: 2 });
    for (let i = 0; i < 10; i++) { const z = PE + i * passo; if (z > CUME - .12) break; const [a0, a1] = lados(z), [b0, b1] = lados(Math.min(CUME - .08, z + passo)), c = MAD[(i + 1) % 4]; for (const [l, m, n, o] of furos.has('f' + i) ? [[a0, X0 + .3, X0 + .36, b0]] .concat([[X0 + .62, a1, b1, X0 + .55]]) : [[a0, a1, b1, b0]]) t.forma([fy(o, Math.min(CUME - .08, z + passo)), fy(n, Math.min(CUME - .08, z + passo)), fy(m, z), fy(l, z)], { cor: c, r: 1, w: 1.7, dentro: () => { t.linha([fy(l, z + passo - .025), fy(m, z + passo - .025)], { w: 2.2, cor: luz(c, .6) }); t.linha([fy(l + .15, z + passo * .4), fy(l + .5, z + passo * .4)], { w: 1, cor: sombra(c, 1.4), falha: .05 }); if (v && i % 2) { const q = fy(l + .2, z + .05); t.mancha(bolha(r, q[0], q[1], 11, 6), '#a3a981', { trem: .2 }); } } }); }
    multiplica(t, () => { t.c.save(); t.caminho(empena); t.c.clip(); area(t, [fy(X0 - .1, H - .1), fy(XM, CUME - .22), fy(X1 + .1, H - .1), fy(X1 + .1, 2), fy(X0 - .1, 2)], '#d6cbd9'); t.c.restore(); });
    // quinas: brancas quando arrumado
    for (const [a, l] of [[X0, .08], [X1, -.08]]) t.forma([fy(a, H), fy(a + l, H + (v ? 0 : .02)), fy(a + l, PE - .02), fy(a, PE - .02)], { cor: v ? '#a99984' : '#fbf3e0', r: 1, w: 1.7 }); t.forma([fx(YF, H), fx(YF - .08, H), fx(YF - .08, PE - .02), fx(YF, PE - .02)], { cor: sombra(v ? '#a99984' : '#fbf3e0'), r: 1, w: 1.7 });
    // porta em arco
    const arco = (m, l, z0, z1) => { const s = [fy(m - l, z0)]; for (let i = 0; i <= 10; i++) { const a = PI - PI * i / 10; s.push(fy(m + Math.cos(a) * l, z1 - l + Math.sin(a) * l)); } s.push(fy(m + l, z0)); return s; };
    const PM = XM + .02; t.forma(arco(PM, .3, PE, 1.02), { cor: v ? '#a99984' : C.azul, r: 0, w: 2 }); t.forma(arco(PM, .22, PE, .94), { cor: '#5d4c47', r: 0, w: 1.7, dentro: () => { if (!v) { const q = fy(PM, PE); t.mancha(elipse(q[0] + 4, q[1], 26, 10), PALHA, chapa); palhinha(t, q[0], q[1] - 3, 18, 6, 9, 11); } } });
    // coração vazado na empena, como o da porta do barraco
    { const q = fy(X0 + .36, 1.2); em(t, q[0], q[1], .42, () => t.forma([[0, 7], [-7, 0], [-6, -6], [-1.5, -5.5], [0, -2.5], [1.5, -5.5], [6, -6], [7, 0]], { cor: '#5d4c47', curva: true, w: 1.4 })); }
    if (v) { // porta pendurada por uma dobradiça, remendo e teia
      t.forma([fy(PM + .2, .98), fy(PM + .56, .84), fy(PM + .48, .22), fy(PM + .16, .34)], { cor: '#8fa3a8', r: 1.5, w: 2, dentro: () => { const q = fy(PM + .4, .35); t.mancha(bolha(r, q[0], q[1], 12, 10), '#b3a28e', { trem: .2 }); } }); t.linha([fy(PM + .32, .92), fy(PM + .29, .3)], { w: 1.2 }); t.linha([fy(PM + .44, .88), fy(PM + .39, .27)], { w: 1.2 });
      const a = [fy(X0 + .02, 1.0), fy(X0 + .4, 1.16)]; t.forma([a[0], a[1], [a[1][0], a[1][1] + 9], [a[0][0], a[0][1] + 9]], { cor: '#d3c3a8', r: 1, w: 1.9 });
    }
    // telhado: água da direita (a que se vê) e a testeira da frente
    const YE = YF + .2, YT = YB - .12, bx = .17, INC = (CUME - H) / ((X1 - X0) / 2), up = .05; const dir = (a, s) => { const q = Q(X1 + bx - (X1 + bx - XM) * s, YE + (YT - YE) * a, H - bx * INC + (CUME - H + bx * INC) * s + up); return [q[0], q[1] + (v ? 4 * Math.sin(a * PI) : 0)]; }, esq = (a, s) => Q(X0 - bx + (XM - X0 + bx) * s, YE + (YT - YE) * a, H - bx * INC + (CUME - H + bx * INC) * s + up);
    t.forma([esq(0, 0), esq(0, 1), esq(1, 1), esq(1, 0)], { cor: v ? '#a08375' : C.telha, r: 1, w: 2.2 }); for (const u of [.2, .4, .6, .8]) t.linha([esq(u, 0), esq(u, 1)], { w: 1.2 });
    const falta = new Set(v ? ['1,2', '1,3', '2,3', '3,6', '0,5', '0,6', '1,6'] : []); telhas(t, dir, 0, 1, 5, 9, { velha: v, falta: (j, i) => falta.has(j + ',' + i) });
    multiplica(t, () => area(t, [dir(0, 0), dir(1, 0), dir(1, 1), dir(0, 1)], v ? '#e4dbe0' : '#eee4e6')); if (v) for (const [a, b, s] of [[.22, .45, .3], [.33, .45, .5], [.55, .78, .1], [.66, .78, .3]]) t.forma([dir(a, s + .05), dir(b, s + .05), dir(b, s - .04), dir(a, s - .04)], { cor: '#b39a80', r: .5, w: 1.2 });
    const cume = i => dir(i, 1); for (let i = 0; i < 6; i++) { if (v && i === 3) continue; const A = cume(i / 6), B = cume((i + 1) / 6 + .02), d = v ? (r() - .5) * 4 : 0; t.forma([[A[0], A[1] - 6 + d], [B[0], B[1] - 6], [B[0], B[1] + 5], [A[0], A[1] + 5 + d]], { cor: v ? mistura(C.telhaClara, '#a89a84', .35) : C.telhaClara, r: 3, w: 1.7 }); }
    const tz = 10; for (const [f, c] of [[esq, v ? '#b3a28e' : '#fbf3e0'], [dir, v ? '#a99984' : '#f3e7cf']]) t.forma([f(0, 0), f(0, 1), [f(0, 1)[0], f(0, 1)[1] + tz], [f(0, 0)[0], f(0, 0)[1] + tz]], { cor: c, r: 1, w: 2 });
    // galinha de tábua no alto da frente: de longe, é ela que diz o que é
    { const q = dir(.06, 1); em(t, q[0], q[1] - 4, v ? -.5 : 0, () => { t.linha([[0, 4], [0, -10]], { w: 6 }); t.linha([[0, 4], [0, -10]], { w: 2.6, cor: v ? '#b3a28e' : C.madeira }); const b = v ? '#d9cdb8' : '#fffaf0', c = v ? '#b98a7c' : C.vermelho;
      t.uniao([elipse(-13, -39, 3.6, 3.6), elipse(-9, -41.5, 3.6, 3.8)], { cor: c, r: 0, w: 1.7 }); t.forma([[-23, -31], [-17, -34.5], [-17, -28.5]], { cor: v ? '#c0a271' : '#ecb14e', r: .5, w: 1.6 });
      t.forma([[-18, -33], [-12, -38.5], [-5, -35], [-1, -26], [8, -26], [15, -33], [22, -36], [20, -24], [14, -13], [3, -8], [-8, -10], [-14, -18], [-15, -26]], { cor: b, curva: true, r: 0, w: 2.1, sombra: [[[-14, -12], [2, -16], [14, -20], [26, -40], [26, 0], [-10, 0]]], curvaS: false }); t.mancha(elipse(-12.5, -32.5, 1.5, 1.8), C.traco, chapa); t.forma([[-3, -22], [7, -22], [10, -18], [3, -14], [-3, -16]], { cor: v ? '#c9bba4' : '#ecdcbc', curva: true, w: 1.4 }); }); }
    if (v) { const q = dir(.42, .62); em(t, q[0], q[1], -.42, () => { t.forma([[-24, -7], [23, -8], [25, 5], [-22, 7]], { cor: '#cdbda3', r: 1, w: 2 }); for (const x of [-18, 18]) t.mancha(elipse(x, -1, 1.7), C.traco, chapa); }); }
    // rampa
    if (!v) { const a = PM - .2, b = PM + .2, topo = [P(a, YF + .02, PE), P(b, YF + .02, PE)], pe = [P(a, YF + .62), P(b, YF + .62)]; t.forma([topo[0], topo[1], pe[1], pe[0]], { cor: C.madeira, r: 1, w: 2.1, dentro: () => t.linha([entre(topo[0], topo[1], .12), entre(pe[0], pe[1], .12)], { w: 2.4, cor: C.madeiraClara }) }); t.forma([topo[1], pe[1], [pe[1][0], pe[1][1] + 4], [topo[1][0], topo[1][1] + 5]], { cor: sombra(C.madeira), r: .5, w: 1.6 }); for (const u of [.2, .42, .64, .86]) { const p = entre(topo[0], pe[0], u), q = entre(topo[1], pe[1], u); t.linha([p, q], { w: 5.2 }); t.linha([p, q], { w: 2.4, cor: C.madeiraClara }); } const f = P(PM, YF + .72); palhinha(t, f[0], f[1], 26, 9, 8); }
    else { const q = P(PM - .1, YF + .42); em(t, q[0], q[1], .2, () => { t.forma([[-32, -9], [27, -11], [32, 6], [-28, 8]], { cor: '#bfae98', r: 1, w: 2.1 }); for (const x of [-20, -5, 10, 23]) { if (x === -5) continue; t.linha([[x, -10], [x + 3, 7]], { w: 5 }); t.linha([[x, -10], [x + 3, 7]], { w: 2.2, cor: '#d3c3a8' }); } }); }
    // frente do cercadinho
    if (v) { tela([CX, CB], [CX, CF], hc, .5); moirao(CX, CF, hc, -.3); const a = P(.62, CF - .06); em(t, a[0], a[1], .5, () => t.forma([[-34, -4], [30, -5], [33, 0], [31, 5], [-32, 5], [-35, 1]], { cor: '#b3a28e', r: 1, w: 2 })); const q = P(1.12, .5); for (let i = 0; i < 4; i++) t.linha(elipse(q[0] + i * 3, q[1] - 7 - i, 13, 9 - (i % 2), .2, i, i + 5.4), { w: 1.4, cor: '#8c7b70' }); }
    else { tela([CX, CB], [CX, CF], hc); tela([X1 + .06, CF], [CX, CF], hc); moirao(X1 + .06, CF, hc + .08); moirao(CX, CF, hc + .08); }
    const mato = v ? [[X0 + .02, YF + .06, 1.15, '#a8b272'], [X1 + .1, YF + .14, 1.2, '#a3b077'], [.8, .2, 1.25, '#cdb978'], [1.2, -.5, 1.05, '#a8b272'], [CX + .02, .2, .9, '#a3b077'], [.35, CF, .9, '#a8b272']] : [[X0 + .06, YF + .06, .75, '#a3b077'], [CX + .02, CF + .06, .7, '#a3b077']]; for (const [x, y, k, c] of mato) em(t, ...P(x, y), 0, () => capim(t, 0, 2, k, c, v ? 5 : 3)); }
  const MADEIRA_CLARA = '#dfc29a'; const cx = (-1.38 + .22) / 2, alto = [[cx, -.84, 1.78], [cx, .62, 1.78]].map(([x, y, z]) => P(x + z * SOMBRA[0], y + z * SOMBRA[1]));
  for (const [n, velho] of [['galinheiroVelho', true], ['galinheiro', false]]) LISTA['cenario/' + n] = { modo: 'parada', novo: true, soSombraVisivel: true, area: [560, 440, 270, 270], quadros: [{ semente: 9, d: t => galinheiro(t, velho) }], s: sombras(casco([...sCaixa(-1.38, -.72, 1.6, 1.14, 1.2), ...alto]), ...(velho ? [] : [sCaixa(1.43, -.9, .04, 1.74, .08, .52), sCaixa(.28, .82, 1.17, .04, .08, .52)]), ...[[1.45, -.9], [1.45, .84]].map(([x, y]) => sCaixa(x - .04, y - .04, .08, .08, .6))) };

  // ---------- capim cortado: o feixe que cai para a direita e as folhas soltas ----------
  function capimCortado(t, v) { const VERDE = ['#a8b272', '#94a868', '#b9ba83', '#c9bd7c'], n = v ? 9 : 12;
    // toco que fica: a moita rente, de ponta reta
    for (const u of [-1, 1, -.62, .62, -.25, .3]) { const x = -30 + u * 7, a = u * .75, h = 17 - Math.abs(u) * 4 + t.r() * 3, X = x + Math.sin(a) * h, Y = 3 - Math.cos(a) * h; t.forma([[x - 2, 3], [X - 2.7, Y + 1.5], [X + 2.7, Y - 1.5], [x + 2, 3]], { cor: VERDE[Math.round(Math.abs(u) * 4) % 3], r: .5, w: 1.4 }); }
    // o que caiu: folhas soltas umas das outras, quase todas para o lado do corte
    for (let i = 0; i < n; i++) { const y = -15 + i / (n - 1) * 31, x = -16 + t.r() * 22, a = -.05 + y * .012 + (t.r() - .5) * .5, l = 42 + t.r() * 20; t.folha(x, y, a, l, 3.7, varia(VERDE[(i * 3 + v) % 4], t.r, 8), { k: (t.r() - .5) * .5, w: 1.4, nervura: false }); }
    if (v) for (const [y, a] of [[-11, -.22], [5, .12]]) { const x = -6, ex = x + Math.cos(a) * 56, ey = y + Math.sin(a) * 56; t.linha([[x, y], [ex, ey]], { w: 1.6 }); em(t, ex, ey, a + PI / 2, () => t.forma(elipse(0, -7, 3.6, 10), { cor: '#e6d29c', r: 0, w: 1.4 })); }
    for (const [x, y, a, l, c] of v ? [[-46, 12, 2.6, 17, 0], [8, 20, .5, 18, 2], [30, -26, -.7, 15, 1]] : [[-52, -6, 3.5, 18, 1], [-20, 18, .25, 19, 3], [38, 17, -.3, 17, 0], [16, -27, -1.0, 15, 2]]) t.folha(x, y, a, l, 4, VERDE[c], { k: .35, w: 1.4, nervura: false }); }
  LISTA['cenario/capimCortado'] = { modo: 'variada', novo: true, area: [190, 120, 85, 65], s: sombras(elipse(14, 3, 46, 13)), quadros: [0, 1].map(v => ({ semente: 14 + v, d: t => capimCortado(t, v) })) };

  // ---------- mourão da frente da porteira: o mesmo desenho, recortado. A caminhonete passa entre os dois ----------
  { const p = LISTA['cenario/porteira'], q = p.quadros[0]; LISTA['cenario/porteiraFrente'] = { modo: 'parada', novo: true, area: p.area, quadros: [{ semente: q.semente, d: t => { t.c.beginPath(); t.c.rect(-140, -180, 118, 360); t.c.clip(); q.d(t); } }] }; }
  g.QUINTAL = { ovo };
  // ================= Etapa 2: quadro de pedidos e paiol =================
  const tabua = (t, pts, cor, w = 2.2, o = {}) => t.forma(pts, { cor, r: 1.2, w, trem: .3, ...o });

  // ---------- quadro de pedidos: três papéis num quadro com telhadinho ----------
  function quadroDePedidos(t) { const q = (x, z) => P(x, 0, z), mad = '#c8a076';
    for (const x of [-.52, .52]) caixa(t, x - .06, -.06, 0, .12, .12, 1.2, '#a97f59', { w: 2, wi: 1.1 });
    tabua(t, [q(-.62, 1.16), q(.62, 1.16), q(.62, .42), q(-.62, .42)], '#dfc29a', 2.6, { dentro: () => { for (const z of [.66, .9]) t.linha([q(-.62, z), q(.62, z)], { w: 1.1, cor: '#a97f59' }); } });
    [[-.38, .02, '#fbf5e8'], [0, -.03, '#fdf0c4'], [.38, .01, '#fbf5e8']].forEach(([x, dz, cor], i) => { tabua(t, [q(x - .15, 1.06 + dz), q(x + .15, 1.06 + dz), q(x + .15, .56 + dz), q(x - .15, .56 + dz)], cor, 1.6);
      for (const z of [.93, .84, .75]) t.linha([q(x - .09, z + dz), q(x + (z < .8 ? .02 : .09), z + dz)], { w: 1.4, cor: '#987252' }); const [a, b] = q(x, 1.04 + dz); t.forma(elipse(a, b, 3.6, 3.6), { cor: ['#cf6f5c', '#6f8a57', '#9bb9c2'][i], r: 0, w: 1.3 }); });
    tabua(t, [P(-.78, -.2, 1.34), P(.78, -.2, 1.34), P(.78, .12, 1.18), P(-.78, .12, 1.18)], C.telha || '#cd8a6a', 2.4);
    for (let i = 1; i < 8; i++) { const x = -.78 + i * .195; t.linha([P(x, -.2, 1.34), P(x, .12, 1.18)], { w: 1.2, cor: '#a2664c' }); } }
  LISTA['cenario/quadro'] = { modo: 'parada', novo: true, area: [240, 240, 120, 190], quadros: [{ semente: 41, d: quadroDePedidos }], s: sombras(sCaixa(-.62, -.08, 1.3, .16, 1.1)) };

  // ---------- paiol: cresce com as melhorias ----------
  function saco(t, x, y, k = 1, cor = '#ead9b0') { const [X, Y] = P(x, y); t.forma([[X - 13 * k, Y], [X - 14 * k, Y - 15 * k], [X - 6 * k, Y - 25 * k], [X - 8 * k, Y - 31 * k], [X + 8 * k, Y - 31 * k], [X + 6 * k, Y - 25 * k], [X + 14 * k, Y - 15 * k], [X + 13 * k, Y], [X, Y + 3 * k]], { cor, curva: true, w: 2, trem: .3, sombra: [[[X + 4, Y - 40], [X + 24, Y - 30], [X + 24, Y + 9], [X + 1, Y + 9]]], corS: '#cdb583' }); t.linha([[X - 7 * k, Y - 25 * k], [X + 7 * k, Y - 25 * k]], { w: 3, cor: '#987252' }); }
  function galpao(t, L, F, H) { const mad = '#dfc29a', lado = '#b89068', x0 = -L, x1 = L, y0 = -F, y1 = F, topo = H + .55;
    // oitão do lado, em sombra
    tabua(t, [P(x1, y1, 0), P(x1, y1, H), P(x1, 0, topo), P(x1, y0, H), P(x1, y0, 0)], lado);
    for (let y = y0 + .22; y < y1; y += .22) t.linha([P(x1, y, .04), P(x1, y, H)], { w: 1.1, cor: '#8a684a' });
    // água de trás e frente de tábuas
    tabua(t, [P(x0 - .12, y0 - .12, H - .02), P(x1 + .12, y0 - .12, H - .02), P(x1 + .12, 0, topo), P(x0 - .12, 0, topo)], '#8fadb6');
    tabua(t, [P(x0, y1, 0), P(x0, y1, H), P(x1, y1, H), P(x1, y1, 0)], mad);
    for (let x = x0 + .2; x < x1; x += .2) t.linha([P(x, y1, .04), P(x, y1, H)], { w: 1.1, cor: '#a97f59' });
    // porta dupla com o X
    const a = -.34, b = .34, h = H * .72; tabua(t, [P(a, y1, 0), P(a, y1, h), P(b, y1, h), P(b, y1, 0)], '#987252');
    for (const [p, q] of [[a, 0], [0, b]]) { t.linha([P(p, y1, .03), P(q, y1, h - .03)], { w: 2.6, cor: '#c8a076' }); t.linha([P(p, y1, h - .03), P(q, y1, .03)], { w: 2.6, cor: '#c8a076' }); } t.linha([P(0, y1, 0), P(0, y1, h)], { w: 2 });
    // água da frente, de telha azul-acinzentada: se distingue da casa
    tabua(t, [P(x0 - .14, y1 + .18, H - .06), P(x1 + .14, y1 + .18, H - .06), P(x1 + .12, 0, topo), P(x0 - .12, 0, topo)], '#9bb9c2', 2.6);
    for (let x = x0 + .1; x < x1; x += .24) t.linha([P(x, y1 + .18, H - .06), P(x, 0, topo)], { w: 1.2, cor: '#6f929d' });
    t.linha([P(x0 - .12, 0, topo), P(x1 + .12, 0, topo)], { w: 5.5 }); t.linha([P(x0 - .12, 0, topo), P(x1 + .12, 0, topo)], { w: 2.6, cor: '#c3d6da' }); }
  function silo(t, x, y) { const [X, Y] = P(x, y), r = 31, h = 140; tubo(t, X, Y, r, r, h, '#c3d6da', { dentro: () => { for (const q of [.25, .5, .75]) t.linha(elipse(X, Y - h * q, r, r * .5, 0, 0, PI, 14), { w: 1.6, cor: '#7c9fab' }); } });
    t.forma([...elipse(X, Y - h, r + 4, (r + 4) * .5, 0, 0, PI, 14), [X - 10, Y - h - 24], [X, Y - h - 30], [X + 10, Y - h - 24]], { cor: '#9bb9c2', r: 1.5, w: 2.4, sombra: [[[X + 4, Y - h - 40], [X + 50, Y - h], [X + 40, Y - h + 30], [X + 6, Y - h + 20]]] }); }
  const PAIOIS = [
    { L: .66, F: .46, H: .82, sacos: [[-.55, .72, .9]] },
    { L: .9, F: .56, H: 1, sacos: [[-.75, .84, 1], [-.42, .96, .85], [.72, .88, .95]] },
    { L: 1.05, F: .62, H: 1.16, silo: true, sacos: [[-.9, .92, 1], [-.56, 1.04, .9], [-.74, 1.12, .8], [.8, .96, 1], [1.05, .86, .85]] },
  ];
  PAIOIS.forEach((p, i) => { LISTA['cenario/paiol' + (i + 1)] = { modo: 'parada', novo: true, area: [460, 420, 220, 300], quadros: [{ semente: 47, d: t => { if (p.silo) silo(t, p.L + .5, -.3); galpao(t, p.L, p.F, p.H); p.sacos.forEach(([x, y, k]) => saco(t, x, y, k)); } }], s: sombras(sCaixa(-p.L, -p.F, p.L * 2, p.F * 2, p.H), ...(p.silo ? [sCil(p.L + .5, -.3, .24, 1.3)] : [])) }; });
})(window);
