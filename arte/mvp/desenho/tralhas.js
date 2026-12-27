// As 15 tralhas. Cada uma é um montinho que ocupa o meio do quadrado e deixa chão livre em volta.
// Regra do docs/ESTILO.md: pelo menos dois destes três em cada uma: rótulo, mancha, reflexo.
// As marcas dos rótulos são inventadas.
(function (g) {
  const { P, COR: C } = g.CENA; const { sombra, luz, varia, mistura, elipse, casco, curva } = g.T; const { LISTA, chapa, bolha, sombras, caixa, tubo, faixa, em, capim, sCaixa, sCil, sOval } = g.MVP; const PI = Math.PI;
  const OCO = '#6f6266', LATA = '#c9cbc5', MUSGO = '#a3b077';
  const mancha = (t, x, y, rx, ry, cor = C.ferrugem) => t.mancha(bolha(t.r, x, y, rx, ry, 9, .2), cor, { trem: .2 });
  const reflexo = (t, pts, w = 3, cor = '#fdf6e4') => t.linha(pts, { w, cor, trem: .15 });
  const multiplica = (t, f) => { t.c.save(); t.c.globalCompositeOperation = 'multiply'; f(); t.c.restore(); };
  const oval = (...l) => sombras(...l.map(([x, y, rx, ry]) => elipse(x, y, rx, ry)));
  function tralha(nome, quadros) { LISTA['tralha/' + nome] = { modo: quadros.length > 1 ? 'variada' : 'parada', area: [260, 230, 130, 150], quadros: quadros.map(([d, s], i) => ({ d, s, semente: 21 + i * 9 })) }; }

  // ---------- lata ----------
  const MARCAS = [
    { cor: '#cf6f5c', f: (t, x, y) => { t.forma(elipse(x, y, 7.5, 6.5), { cor: '#fbf0cf', r: 0, w: 1.1 }); t.forma(elipse(x, y + 1, 4.4, 4), { cor: '#d9694c', r: 0, w: 1 }); for (const u of [-.6, 0, .6]) t.linha([[x, y - 2.4], [x + u * 5, y - 5]], { w: 1.4, cor: C.folhaEsc }); } },
    { cor: '#7c9fab', f: (t, x, y) => { t.forma(elipse(x, y, 8, 5.6), { cor: '#fbf0cf', r: 0, w: 1.1 }); t.forma([[x - 6, y], [x - 1, y - 3], [x + 3, y], [x + 6, y - 2.6], [x + 6, y + 2.6], [x + 3, y], [x - 1, y + 3]], { cor: '#9bb9c2', r: .6, w: 1 }); } },
    { cor: '#e0ae52', f: (t, x, y) => { t.forma(elipse(x, y, 7.5, 6), { cor: '#fbf0cf', r: 0, w: 1.1 }); t.forma(elipse(x - 1.6, y, 2.6, 2.6), { cor: C.folha, r: 0, w: 1 }); t.forma(elipse(x + 2.6, y + 1, 2.6, 2.6), { cor: C.folhaClara, r: 0, w: 1 }); } },
  ];
  function lata(t, x, y, r, h, m, tampa) {
    tubo(t, x, y, r, r, h, LATA, { a: .46, wr: 2.6, dentro: () => { t.mancha(faixa(x, y, r, r, h, .17, .8, .46), m.cor, chapa); for (const k of [.17, .8]) t.linha(faixa(x, y, r, r, h, k, k, .46).slice(0, 15), { w: 1.3 }); m.f(t, x - r * .12, y - h * .48 + r * .43); mancha(t, x + r * .5, y + r * .2, r * .5, 3.6); mancha(t, x - r * .8, y - h * .9, 4, 3); }, topo: '#d9dad2', oco: OCO });
    if (tampa) { t.forma(elipse(x + r * .62, y - h - r * .62, r * .82, r * .72, .7), { cor: '#dcddd6', r: 0, w: 1.9, sombra: [elipse(x + r * .95, y - h - r * .35, r * .6, r * .6)] }); t.linha(elipse(x + r * .62, y - h - r * .62, r * .55, r * .46, .7, 2.6, 5), { w: 1.6, cor: '#fbf7ec' }); }
  }
  const deitada = (t, x, y, giro, r, h, m) => em(t, x, y, giro, () => lata(t, 0, h / 2, r, h, m, false));
  const farelos = (t, l) => { for (const [x, y, s, cor] of l) t.forma(elipse(x, y, s * 1.4, s * .85, t.r() * 3, 0, 7, 7), { cor, r: 0, w: 1, trem: .15 }); };
  tralha('lata', [
    [t => { deitada(t, 27, -4, 1.18, 11, 27, MARCAS[2]); lata(t, -15, 7, 15, 36, MARCAS[0], true); farelos(t, [[8, 17, 2.2, '#d9694c'], [44, 11, 1.8, '#e0ae52'], [20, 21, 1.6, '#d9694c']]); }, oval([-4, 6, 22, 9], [32, 3, 24, 9])],
    [t => { lata(t, 14, -2, 13, 33, MARCAS[1], false); deitada(t, -20, 6, -1.2, 11, 25, MARCAS[0]); t.forma(elipse(20, 16, 10, 5), { cor: '#dcddd6', r: 0, w: 1.7 }); t.linha(elipse(20, 16, 6.5, 3, 0, 2.6, 5.4), { w: 1.4, cor: '#fbf7ec' }); farelos(t, [[-2, 17, 1.8, '#b9c46f'], [-38, 17, 2, '#d9694c']]); }, oval([24, -3, 21, 8], [-14, 11, 26, 8], [22, 18, 12, 5])],
  ]);

  // ---------- pneu ----------
  function pneu(t, x, y, k, dentro) { const R = 40 * k, A = .5, H = 19 * k, Y = y - H; const c = '#625f68', topo = '#7d7a83';
    t.forma([...elipse(x, y, R, R * A, 0, 0, PI, 20), ...elipse(x, Y, R, R * A, 0, PI, 2 * PI, 20)], { cor: c, r: 0, trem: .4, dentro: () => { for (let i = 0; i < 17; i++) { const a = .06 + i / 17 * 3.05, px = x + R * Math.cos(a), py = y + R * A * Math.sin(a); t.linha([[px, py + 1], [px + (i % 2 ? 3 : -3), py - H * .5], [px, py - H]], { w: 1.8, cor: '#423e47', trem: .2 }); } multiplica(t, () => t.mancha([[x + R * .3, Y - 40], [x + R * 1.2, Y - 40], [x + R * 1.2, y + 40], [x + R * .4, y + 40]], '#c4bdd2', chapa)); mancha(t, x - R * .55, y + R * .3, 13 * k, 6 * k, '#a98d6c'); } });
    t.forma(elipse(x, Y, R, R * A), { cor: topo, r: 0, w: 1.9, dentro: () => { t.linha(elipse(x, Y, R * .82, R * A * .8), { w: 1.2, cor: '#4c4851' }); t.linha(elipse(x - 1, Y - 1, R * .9, R * A * .9, 0, 3.4, 4.6, 12), { w: 3, cor: '#b3b0b6' }); for (let i = 0; i < 6; i++) { const a = .5 + i * .17; t.linha([[x + R * .67 * Math.cos(a), Y + R * A * .67 * Math.sin(a)], [x + R * .76 * Math.cos(a), Y + R * A * .76 * Math.sin(a)]], { w: 1.8, cor: '#d9d4cc' }); } } });
    t.forma(elipse(x, Y + 1, R * .54, R * A * .54), { cor: dentro === 'agua' ? '#a9c4c8' : '#bfa67a', r: 0, w: 2, sombra: [elipse(x - 7 * k, Y - 5 * k, R * .54, R * .24)], corS: '#4d4850' }); if (dentro === 'agua') t.linha([[x - 3 * k, Y + 5 * k], [x + 9 * k, Y + 3 * k]], { w: 2, cor: '#e6f0ea' });
    return Y; }
  tralha('pneu', [
    [t => { const Y = pneu(t, 0, 9, 1, 'terra'); em(t, 3, Y + 5, 0, () => { for (const u of [-.75, .7, -.3, .2]) t.folha(u * 6, 0, -PI / 2 + u, 33 - Math.abs(u) * 8, 4.4, varia('#a8b272', t.r), { k: u * .5, w: 1.4, nervura: false }); }); }, sombras(sCil(.07, .07, .43, .24))],
    [t => { pneu(t, 1, 11, 1, 'terra'); const Y = pneu(t, -4, -8, .94, 'agua'); t.folha(-46, 14, -2.2, 20, 3.4, '#b3bb7d', { w: 1.3, nervura: false }); t.folha(-45, 14, -1.5, 24, 3.4, '#9dab6c', { w: 1.3, nervura: false }); }, sombras(sCil(.09, .09, .43, .5))],
  ]);

  // ---------- tábua ----------
  function tabua(t, x, y, a, w, cor, o = {}) { em(t, x, y, a, () => { const h = 9; t.forma([[-w, h - 2], [w, h - 2], [w, h + 5], [-w, h + 5]], { cor: sombra(cor), r: 1, w: 2 });
      t.forma([[-w, -h], [-w + 5, -h * .4], [-w - 2, 1], [-w + 1, h - 1], [w - 3, h - 1], [w + 4, 2], [w - 4, -2], [w, -h]], { cor, r: 1, w: 2.2, dentro: () => { if (o.tinta) t.mancha([[-w * .5, -20], [w * .25, -20], [w * .32, 3], [w * .1, 0], [w * .05, 20], [-w * .44, 20], [-w * .4, 3]], o.tinta, chapa); mancha(t, w * .62, 2, 11, 6, mistura(cor, MUSGO, .8)); t.linha([[-w, -h + 3], [w, -h + 3]], { w: 2.6, cor: luz(cor, .6) }); } });
      t.linha([[-w + 12, -2], [-w * .1, -3], [w * .5, -1]], { curva: true, w: 1.1, cor: sombra(cor, 1.7), falha: .05 }); t.linha([[-w * .3, 4], [w - 14, 4]], { w: 1.1, cor: sombra(cor, 1.7), falha: .06 }); t.linha(elipse(-w * .45, 1.5, 5, 2.4, 0, 0, 5.4), { w: 1.1, cor: sombra(cor, 1.7) });
      for (const q of [-w + 8, w - 9]) { t.linha([[q, -3], [q + 1.4, -13]], { w: 2.6, cor: C.traco, trem: .1 }); t.linha([[q - 1.8, -13], [q + 4.6, -13]], { w: 2.6, cor: '#8b6a5a', trem: .1 }); } }); }
  tralha('tabua', [
    [t => { tabua(t, 4, 5, .44, 46, '#c3ab90'); tabua(t, 0, -4, -.4, 48, '#d3bb9a', { tinta: C.azul }); }, oval([10, 7, 48, 15])],
    [t => { tabua(t, -3, 9, -.12, 44, '#b7a28c'); tabua(t, 3, -3, .3, 42, '#d3bb9a', { tinta: '#e4d3b4' }); tabua(t, -2, -14, -.5, 33, '#c3ab90'); }, oval([9, 9, 46, 14])],
  ]);

  // ---------- telha ----------
  // meia-cana quebrada, vista de cima
  function telha(t, x, y, a, l, cor, quebra) { em(t, x, y, a, () => { const h = 11; const p = quebra ? [[-l, -h], [l * .3, -h], [l * .62, -h * .2], [l * .3, h * .1], [l * .5, h * .75], [-l, h * .75]] : [[-l, -h], [l, -h], [l, h * .75], [-l, h * .75]];
      t.forma(p, { cor, r: 2.5, w: 2.1, dentro: () => { t.mancha([[-l - 4, 1], [l + 4, 1], [l + 4, 20], [-l - 4, 20]], sombra(cor), chapa); t.linha([[-l + 5, -h + 4], [quebra ? l * .1 : l - 6, -h + 4]], { w: 3, cor: luz(cor, .65), trem: .2 }); mancha(t, -l * .5, 2, 7, 4, MUSGO); } });
      t.forma([[-l - 3, -h], [-l + 2, -h], [-l + 2, h * .8], [-l - 3, h * .8]], { cor: luz(cor, .2), r: 2.5, w: 1.8 }); if (quebra) t.linha([[l * .3 - 4, -h + 3], [l * .62 - 5, -h * .2], [l * .3 - 5, h * .1], [l * .5 - 4, h * .6]], { w: 1.4, cor: sombra(cor, 1.4), trem: .2 }); }); }
  const caco = (t, x, y, a, cor) => em(t, x, y, a, () => t.forma([[-9, -3], [-1, -7], [9, -2], [4, 6], [-7, 5]], { cor, r: 1.2, w: 1.8, sombra: [[[-10, 2], [12, 0], [12, 10], [-10, 10]]], curvaS: false }));
  tralha('telha', [
    [t => { telha(t, -14, -6, .42, 25, C.telha, 0); telha(t, 19, -1, -.5, 22, C.telhaClara, 1); telha(t, -4, 11, .1, 24, '#d59674', 1); caco(t, 38, 15, .4, C.telhaEsc); caco(t, -40, 10, -.3, C.telhaClara); }, oval([6, 8, 48, 15])],
    [t => { for (const [i, k] of [[0, 0], [1, 1], [2, 2]]) telha(t, -8 + k * 3, 9 - k * 9, .3, 27, [C.telhaEsc, C.telha, C.telhaClara][i], 0); telha(t, 28, 9, -.7, 17, C.telha, 1); caco(t, -20, 24, .2, C.telhaClara); }, oval([6, 12, 46, 14])],
  ]);

  // ---------- garrafa ----------
  function garrafa(t, x, y, giro, k, cor, rot, f, quebrada) { em(t, x, y, giro, () => {
      const corpo = quebrada ? [[-11, 0], [-11, -26], [-7, -31], [-3, -26], [2, -34], [6, -27], [11, -30], [11, 0], [0, 4]] : [[-11, 0], [-11, -30], [-9, -37], [-4.6, -43], [-4.6, -56], [4.6, -56], [4.6, -43], [9, -37], [11, -30], [11, 0], [0, 4]];
      t.forma(corpo, { cor, r: quebrada ? 1 : 4, w: 2.3, dentro: () => { t.mancha([[4, -70], [20, -70], [20, 10], [5, 10]], sombra(cor), chapa); if (!quebrada) t.mancha([[-12, -8], [0, -5], [12, -8], [12, 8], [-12, 8]], sombra(cor, 1.5), chapa); reflexo(t, quebrada ? [[-7, -22], [-7, -6]] : [[-7, -33], [-7.4, -6]], 2.8, luz(cor, .75)); } });
      t.forma([[-11, -25], [0, -22.5], [11, -25], [11, -9], [0, -6.5], [-11, -9]], { cor: rot, r: 0, w: 1.5, dentro: () => { multiplica(t, () => t.mancha([[4, -30], [16, -30], [16, 0], [5, 0]], '#d9cfdc', chapa)); f(t); } });
      if (!quebrada) { t.forma([[-5.6, -60], [5.6, -60], [5.6, -54], [-5.6, -54]], { cor: '#c79a6b', r: 1.5, w: 1.7 }); } }, k); }
  const uva = t => { for (const [a, b] of [[-3, -18], [1, -18], [-1, -14.5]]) t.forma(elipse(a, b, 2.3, 2.3), { cor: '#a3748c', r: 0, w: .9 }); }, folhinha = t => { t.folha(-5, -11, -.7, 11, 3, C.folha, { w: 1 }); t.linha([[2, -13], [7, -13.6]], { w: 1.2 }); }, sol = t => { t.forma(elipse(-1, -15.5, 4, 4), { cor: '#e8b24f', r: 0, w: 1 }); };
  tralha('garrafa', [
    [t => { garrafa(t, 32, 5, -1.25, 1, '#c1905c', '#f5e6c2', sol); garrafa(t, -17, 8, .04, 1.08, '#8fac80', '#fbf0d4', uva); t.forma([[14, 17], [21, 15], [23, 20], [16, 22]], { cor: '#c79a6b', r: 1.5, w: 1.6 }); }, oval([-4, 7, 22, 8], [10, 7, 34, 10])],
    [t => { garrafa(t, 14, -1, -.05, 1, '#9dbcc4', '#fbf0d4', folhinha); garrafa(t, -22, 11, -.12, 1.05, '#c1905c', '#f5e6c2', sol, true); for (const [x, y, a] of [[-2, 18, .3], [8, 13, 1.2], [-40, 16, 2]]) em(t, x, y, a, () => t.forma([[-4, -2], [3, -4], [5, 3]], { cor: '#d9ae7c', r: .6, w: 1.4 })); }, oval([25, -2, 21, 7], [-12, 12, 23, 8])],
  ]);

  // ---------- balde ----------
  tralha('balde', [
    [t => { tubo(t, 0, 11, 20, 28, 42, '#a3b9be', { dentro: () => { for (const k of [.24, .78]) { t.linha(faixa(0, 11, 20, 28, 42, k, k).slice(0, 15), { w: 1.6 }); t.linha(faixa(0, 9, 20, 28, 42, k, k).slice(0, 15), { w: 2, cor: '#cfdcdc' }); } t.forma([[-14, -14], [6, -11], [5, 5], [-12, 3]], { cor: '#f5e6c2', r: 1.5, w: 1.3 }); t.forma([[-8, -8], [1, -7], [0, 0], [-7, -1]], { cor: '#cf8a6c', r: 1, w: 1 }); mancha(t, 17, 8, 9, 7); mancha(t, -21, -26, 7, 5); mancha(t, 20, -20, 5, 8); }, topo: '#c9d6d7', oco: '#746c70' });
      t.linha([[-27, -32], [-36, -12], [-20, 4], [6, 8], [27, -7], [28, -31]], { curva: true, w: 3.4 }); t.linha([[-27, -32], [-36, -12], [-20, 4], [6, 8], [27, -7], [28, -31]], { curva: true, w: 1.3, cor: '#dfe0d8' }); em(t, -2, 7.4, .2, () => t.forma([[-9, -3.4], [9, -3.4], [9, 3.4], [-9, 3.4]], { cor: '#c79a6b', r: 2.4, w: 1.8 })); }, sombras(sCil(.05, .05, .27, .5))],
    [t => { t.mancha([[-54, 14], [-34, 5], [-8, 8], [-4, 20], [-24, 26], [-46, 24]], '#a98d6c', { trem: .5 }); em(t, 6, 2, -1.36, () => tubo(t, 0, 24, 18, 26, 42, '#a3b9be', { a: .42, dentro: () => { for (const k of [.24, .8]) t.linha(faixa(0, 24, 18, 26, 42, k, k, .42).slice(0, 15), { w: 1.6 }); mancha(t, 13, 20, 9, 7); mancha(t, -16, -8, 7, 6); t.forma(elipse(2, 12, 6, 6), { cor: '#f5e6c2', r: 0, w: 1.2 }); }, topo: '#c9d6d7', oco: '#746c70' })); t.linha([[-15, -23], [-34, -14], [-40, 6], [-22, 20], [-5, 23]], { curva: true, w: 3.4 }); t.linha([[-15, -23], [-34, -14], [-40, 6], [-22, 20], [-5, 23]], { curva: true, w: 1.3, cor: '#dfe0d8' }); }, oval([12, 13, 38, 12])],
  ]);

  // ---------- caixote ----------
  function caixote(t, dentro, quebrado) { const w = .74, d = .62, h = .38, x = -w / 2, y = -d / 2, c = '#cfb491'; const f = (a, z) => P(x + a, y + d, z), l = (b, z) => P(x + w, y + b, z);
    const boca = [P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h)], fu = .26; t.forma(boca, { cor: '#6b5043', r: 1, w: 2, dentro: () => {
      t.mancha([P(x, y, h), P(x + w, y, h), P(x + w, y, h - fu), P(x, y, h - fu)], '#b39576', chapa); t.mancha([P(x, y, h), P(x, y + d, h), P(x, y + d, h - fu), P(x, y, h - fu)], '#94785f', chapa);
      for (const z of [.1, .2]) t.linha([P(x, y + d, h - z), P(x, y, h - z), P(x + w, y, h - z)], { w: 1.4, trem: .3 }); t.linha([P(x, y, h), P(x, y, h - fu)], { w: 1.4 }); } }); t.forma([f(0, h - .02), f(w, h - .02), l(0, h - .02), l(0, 0), f(w, 0), f(0, 0)], { cor: '#6b5043', r: 1, w: 1.4 }); dentro && dentro();
    for (const [i, z] of [[0, .01], [1, .14], [2, .27]]) { const cor = varia(c, t.r, 9), zh = .1; const cai = quebrado && i === 2 ? .13 : 0;
      t.forma([l(0, z + zh), l(d, z + zh), l(d, z), l(0, z)], { cor: sombra(cor), r: 1, w: 1.9 }); t.forma([f(0, z + zh - cai), f(w, z + zh), f(w, z), f(0, z - cai)], { cor, r: 1, w: 1.9, dentro: () => t.linha([f(0, z + zh - .018 - cai), f(w, z + zh - .018)], { w: 2.2, cor: luz(cor, .6) }) }); t.linha([f(.1, z + .05 - cai), f(.5, z + .045)], { w: 1, cor: sombra(cor, 1.7), falha: .08 }); }
    for (const a of [0, w - .08]) t.forma([f(a, h), f(a + .08, h), f(a + .08, 0), f(a, 0)], { cor: '#dcc29f', r: 1, w: 1.8 }); t.forma([l(d, h), l(d - .08, h), l(d - .08, 0), l(d, 0)], { cor: sombra('#dcc29f'), r: 1, w: 1.8 }); t.forma([l(.08, h), l(0, h), l(0, 0), l(.08, 0)], { cor: sombra('#dcc29f'), r: 1, w: 1.8 });
    for (const [q] of [[f(.04, .32)], [f(.04, .06)], [f(w - .04, .32)], [f(w - .04, .06)]]) t.mancha(elipse(q[0], q[1], 1.5), C.traco, chapa); }
  const rotuloCaixa = (t, cor, f) => { const q = (a, z) => P(-.37 + a, .31, z); t.forma([q(.2, .31), q(.56, .31), q(.56, .08), q(.2, .08)], { cor, r: 1.5, w: 1.6 }); const m = q(.38, .2); f(m[0], m[1]); };
  tralha('caixote', [
    [t => { caixote(t, () => { for (const [x, y, a] of [[-16, -14, -2.5], [-2, -20, -2], [12, -16, -.7], [2, -12, -1.3], [-20, -10, -2.9], [18, -12, -.2], [-8, -8, -2.2], [8, -7, -.9], [0, -5, -1.7]]) t.folha(x, y, a, 23, 2.8, varia('#e6cc88', t.r, 8), { w: 1.2, nervura: false }); }); rotuloCaixa(t, '#fbeccb', (x, y) => { t.forma([[x - 5, y - 6], [x + 3, y - 4], [x + 9, y + 8], [x + 6, y + 8]], { cor: C.cenoura, r: 2, w: 1.2 }); t.folha(x - 2, y - 5, -2.2, 8, 2.4, C.folha, { w: 1, nervura: false }); }); em(t, 28, 21, -.35, () => t.forma([[-22, -4], [20, -4], [23, 0], [19, 4], [-20, 4], [-17, 0]], { cor: '#dcc29f', r: 1, w: 1.9 })); }, sombras(sCaixa(-.37, -.31, .74, .62, .36), elipse(34, 24, 24, 5))],
    [t => { caixote(t, () => { t.forma([[-24, -18], [-12, -34], [0, -28], [12, -38], [22, -20], [10, -8], [-8, -5]], { cor: '#fbf7ec', r: 1.5, w: 1.9, sombra: [[[4, -46], [34, -46], [30, 0], [-6, 0], [6, -18]]], curvaS: false, corS: '#d9d2d8' }); t.linha([[-14, -26], [-4, -19], [4, -26]], { w: 1.2 }); t.linha([[-4, -19], [-2, -10]], { w: 1.2 }); }, true); rotuloCaixa(t, '#cf8a6c', (x, y) => t.forma(elipse(x, y, 6, 6), { cor: '#fbf0cf', r: 0, w: 1.2 })); }, sombras(sCaixa(-.37, -.31, .74, .62, .36))],
  ]);

  // ---------- bota ----------
  function bota(t, x, y, giro, k, espelha) { em(t, x, y, giro, () => { t.c.scale(espelha, 1); const c = '#a0744f'; t.forma([[-10, -48], [13, -46], [12, -18], [14, 0], [-28, 0], [-32, -8], [-26, -15], [-12, -19]], { cor: c, r: 6, w: 2.4, dentro: () => { t.mancha([[4, -60], [30, -60], [30, 10], [6, 10]], sombra(c), chapa); mancha(t, -20, -3, 14, 5, '#c9ad83'); mancha(t, 6, -6, 8, 6, '#c9ad83'); reflexo(t, [[-24, -11], [-16, -14]], 3, '#d3a87c'); reflexo(t, [[-6, -40], [-7, -26]], 3, '#c99a6e'); } });
      t.linha([[-11, -36], [13, -34]], { w: 1.4 }); t.forma([[-32, -2], [14, -2], [14, 5], [3, 5], [2, 3], [-6, 3], [-8, 5], [-31, 5]], { cor: '#64493f', r: 1.5, w: 2 }); t.forma(elipse(1.5, -47, 11.5, 4.8, .08), { cor: '#55423d', r: 0, w: 1.9 });
      for (const a of [-31, -25, -19]) t.linha([[-12, a], [-3, a + 3]], { w: 2, cor: '#f1e0b8' }); t.linha([[-3, -28], [5, -22], [3, -12]], { curva: true, w: 1.6, cor: '#f1e0b8' }); t.linha([[9, -48], [16, -53], [15, -44]], { curva: true, w: 2.2 }); }, k); }
  tralha('bota', [[t => { bota(t, 20, -3, 0, .95, 1); em(t, 2, 14, 0, () => bota(t, 0, 0, -1.42, .92, -1)); }, oval([24, 1, 28, 8], [-14, 14, 32, 9])]]);

  // ---------- arame ----------
  tralha('arame', [[t => { const f = '#a9705a', e = '#8c8b90'; const n = 6; for (let i = 0; i < n; i++) { const R = 34 - (i % 3) * 5.5, y = 9 - i * 4.4, x = Math.sin(i * 2.3) * 3; const q = elipse(x, y, R, R * .47, Math.sin(i) * .06, 0, PI * 2, 34); t.linha([...q, q[0]], { w: 5 }); t.linha([...q, q[0]], { w: 2.2, cor: i % 2 ? '#c3bfba' : f });
        for (let j = 0; j < 9; j++) { const p = q[(j * 4 + i * 2) % 34]; t.linha([[p[0] - 4, p[1] - 3.6], [p[0] + 4, p[1] + 3.6]], { w: 2, trem: .1 }); t.linha([[p[0] + 3.4, p[1] - 4], [p[0] - 3.4, p[1] + 4]], { w: 2, trem: .1 }); } }
      t.linha([[31, 0], [44, 8], [54, 3], [60, 10]], { curva: true, w: 4.6 }); t.linha([[31, 0], [44, 8], [54, 3], [60, 10]], { curva: true, w: 1.9, cor: f }); for (const [x, y] of [[43, 7], [55, 4]]) { t.linha([[x - 4, y - 4], [x + 4, y + 4]], { w: 2 }); t.linha([[x + 4, y - 4], [x - 4, y + 4]], { w: 2 }); }
      // etiqueta presa
      t.linha([[-22, 4], [-31, 11]], { w: 1.6 }); em(t, -37, 15, -.3, () => { t.forma([[-10, -6], [7, -6], [12, 0], [7, 6], [-10, 6]], { cor: '#f5e6c2', r: 1.5, w: 1.7 }); t.linha([[-6, -1.5], [3, -1.5]], { w: 1.3, cor: '#cf6f5c' }); t.linha([[-6, 2], [0, 2]], { w: 1.2 }); t.mancha(elipse(7, 0, 1.4), C.traco, chapa); }); }, oval([8, 10, 38, 14], [44, 11, 16, 4], [-34, 19, 13, 4])]]);

  // ---------- tijolo ----------
  const tijolo = (t, x, y, z, vira, o = {}) => { const a = vira ? .19 : .38, b = vira ? .38 : .19, c = varia('#d08d70', t.r, 9); caixa(t, x, y, z, a, b, .15, c, { w: 2.1, wi: 1.3, dentro: () => { const m = P(x + a / 2, y + b / 2, z + .15); if (!o.liso) for (const u of [-.1, 0, .1]) { const q = P(x + a / 2 + (vira ? 0 : u), y + b / 2 + (vira ? u : 0), z + .15); t.forma(elipse(q[0], q[1], 3.2, 1.7), { cor: '#8d5a49', r: 0, w: 1 }); } if (o.massa) mancha(t, m[0] - 4, m[1] + 9, 13, 6, '#d9d0c0'); if (o.musgo) mancha(t, m[0] + 6, m[1] - 2, 9, 4, MUSGO); const e = [P(x + .02, y + b, z + .13), P(x + a - .03, y + b, z + .13)]; t.linha(e, { w: 2, cor: luz(c, .55) }); } }); };
  tralha('tijolo', [
    [t => { tijolo(t, -.36, -.3, 0); tijolo(t, .06, -.32, 0, true); tijolo(t, -.36, -.06, 0, false, { massa: 1 }); tijolo(t, -.3, -.2, .15, false, { musgo: 1 }); tijolo(t, .02, -.12, .15, true); tijolo(t, .12, .2, 0, false, { massa: 1 }); farelos(t, [[-34, 14, 3, '#d08d70'], [-26, 20, 2, '#c07a60'], [2, 27, 2.4, '#d08d70']]); }, sombras(sCaixa(-.36, -.32, .62, .45, .28), sCaixa(.12, .2, .38, .19, .15))],
    [t => { tijolo(t, -.4, -.12, 0, true, { massa: 1 }); tijolo(t, -.1, -.28, 0, false, { musgo: 1 }); tijolo(t, -.06, .1, 0, false); farelos(t, [[30, 20, 3, '#d08d70'], [38, 14, 2, '#c07a60'], [-34, 18, 2.4, '#d08d70'], [6, -20, 2.2, '#c07a60']]); }, sombras(sCaixa(-.4, -.12, .19, .38, .15), sCaixa(-.1, -.28, .38, .19, .15), sCaixa(-.06, .1, .38, .19, .15))],
  ]);

  // ---------- panela ----------
  tralha('panela', [[t => { // cabo atrás, panela torta, tampa caída
      em(t, 24, -20, -.42, () => { t.forma([[0, -5], [30, -6], [36, 0], [30, 6], [0, 5]], { cor: '#5f5a62', r: 4, w: 2.2 }); t.linha([[6, -2], [26, -2.4]], { w: 2.2, cor: '#a09ca3' }); t.forma(elipse(30, 0, 2.6, 2.2), { cor: '#e8dfca', r: 0, w: 1.2 }); });
      em(t, -4, 4, -.09, () => { tubo(t, 0, 6, 26, 29, 27, '#a9b1b8', { a: .46, dentro: () => { mancha(t, -14, 14, 18, 8, '#6f6a70'); mancha(t, 14, 16, 14, 7, '#6f6a70'); t.mancha([[-14, -22], [-6, -20], [-7, -6], [-10, -1], [-13, -7]], '#c98a52', { trem: .2 }); t.mancha([[-2, -20], [4, -20], [3, -11], [0, -8], [-2, -12]], '#c98a52', { trem: .2 }); }, topo: '#d3d8d8', oco: '#7a6a5e' }); t.mancha(elipse(3, -19, 17, 6), '#c98a52', { trem: .5 }); t.linha([[-6, -19.5], [5, -20.5]], { w: 2, cor: '#e7b983' }); });
      t.forma([...elipse(31, 17, 20, 9), ], { cor: '#c3cacb', r: 0, w: 2.1, sombra: [elipse(42, 21, 16, 9)] }); t.linha(elipse(31, 16, 14, 5.6, 0, 3, 5.2), { w: 2, cor: '#f3f1e6' }); t.forma(elipse(31, 13, 4.6, 3.4), { cor: '#cf8a6c', r: 0, w: 1.7 }); }, oval([4, 9, 36, 14], [36, 20, 23, 9])]]);

  // ---------- jornal ----------
  function folhas(t, x, y, w, d, z) { const q = (a, b) => P(x + a * w, y + b * d, z); t.forma([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], { cor: '#f8f1df', r: 1.5, w: 2, dentro: () => { mancha(t, ...q(.86, .16), 13, 6, '#e6d3a8'); } }); const L = (a0, a1, b, w2, cor) => t.linha([q(a0, b), q(a1, b)], { w: w2, cor, trem: .15 }); L(.1, .9, .15, 3.6, '#4f4a4c'); L(.1, .56, .3, 1.4, '#8a8078'); t.forma([q(.12, .42), q(.48, .42), q(.48, .84), q(.12, .84)], { cor: '#9bb9c2', r: .5, w: 1.2 }); t.mancha([q(.14, .84), q(.24, .56), q(.34, .72), q(.4, .62), q(.47, .84)], '#7f9a72', chapa); for (const b of [.44, .56, .68, .8]) L(.56, .9, b, 1.3, '#8a8078'); }
  tralha('jornal', [[t => { for (let i = 0; i < 3; i++) caixa(t, -.4 + (i % 2) * .03, -.34 + (i === 1 ? .03 : 0), i * .075, .62, .5, .075, ['#eadfc7', '#f3ead6', '#efe2c4'][i], { w: 2, wi: 1.2, dentro: ({ esq }) => t.linha([[esq[3][0], esq[3][1] - 3], [esq[2][0], esq[2][1] - 3]], { w: 1, cor: '#b9ab92' }) }); folhas(t, -.4, -.34, .62, .5, .235);
      const A = [P(-.09, -.34, .24), P(-.09, .16, .24), P(-.09, .16, 0)], B = [P(-.4, -.09, .24), P(.22, -.09, .24), P(.22, -.09, 0)]; for (const l of [A, B]) { t.linha(l, { w: 3.6 }); t.linha(l, { w: 1.7, cor: '#d9b45f' }); } { const p = P(-.09, -.09, .24); t.forma(elipse(p[0] - 5, p[1] - 3, 5.5, 3, .5), { w: 1.7, r: 0 }); t.forma(elipse(p[0] + 5, p[1] - 3, 5.5, 3, -.5), { w: 1.7, r: 0 }); }
      const X = 22, Y = 15; const s = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, k = i % 2 ? .8 : 1.08; s.push([X + Math.cos(a) * 17 * k, Y - 4 + Math.sin(a) * 12 * k]); } t.forma(s, { cor: '#fbf7ec', r: 1, w: 2, sombra: [[[X + 2, Y - 8], [X + 24, Y - 14], [X + 24, Y + 14], [X - 8, Y + 14]]], curvaS: false, corS: '#d9d2d8' }); for (const l of [[[-10, -6], [-1, -3], [3, -12]], [[-1, -3], [4, 5]], [[5, -4], [12, -2]]]) t.linha(l.map(([a, b]) => [X + a, Y + b]), { w: 1.2 }); for (const [a, b] of [[-9, 1], [6, 2], [-3, -9]]) t.linha([[X + a, Y + b], [X + a + 5, Y + b - 1]], { w: 1.3, cor: '#8a8078' }); }, sombras(sCaixa(-.4, -.34, .62, .5, .22), elipse(28, 19, 20, 8))]]);

  // ---------- toco ----------
  tralha('toco', [[t => { const c = '#a98468'; t.forma([[-24, -28], [-27, -4], [-44, 10], [-37, 16], [-20, 11], [-12, 20], [-2, 22], [4, 14], [22, 20], [30, 14], [25, 4], [46, 8], [44, 0], [27, -8], [25, -28]], { cor: c, r: 6, dentro: () => { t.mancha([[7, -40], [60, -40], [60, 30], [12, 30], [8, 0]], sombra(c), chapa); mancha(t, -23, 4, 14, 8, MUSGO); mancha(t, 26, 12, 12, 6, sombra(MUSGO, .6)); reflexo(t, [[-19, -20], [-20, -6]], 3.4, '#d3b190'); for (const [x, y0, y1] of [[-11, -14, 8], [-2, -13, 14], [8, -14, 6], [17, -16, -2]]) t.linha([[x, y0], [x - 1, y1]], { w: 1.4, cor: '#6f4f3f', falha: .05 }); } });
      t.forma(elipse(0, -29, 25, 12.5), { cor: '#e6cba0', r: 0, w: 2.2 }); for (const k of [.76, .5, .25]) t.linha(elipse(-1, -29, 25 * k, 12.5 * k, 0, .4 + k, 6 + k), { w: 1.3, cor: '#a57f5d' }); t.linha([[2, -28], [21, -23]], { w: 1.5, cor: '#8a6547' });
      // cogumelos
      for (const [x, y, k] of [[31, 11, 1], [41, 15, .75]]) { t.forma([[x - 3.4 * k, y - 10 * k], [x + 3.4 * k, y - 10 * k], [x + 4.2 * k, y + 2], [x - 4.2 * k, y + 2]], { cor: '#fbf0dc', r: 1.5, w: 1.7 }); t.forma([...elipse(x, y - 9 * k, 10 * k, 9 * k, 0, PI, 2 * PI, 12), [x + 7 * k, y - 6 * k], [x - 7 * k, y - 6 * k]], { cor: C.vermelho, r: 1, w: 1.9 }); for (const [a, b] of [[-4, -13], [3, -14]]) t.mancha(elipse(x + a * k, y + b * k, 1.9 * k, 1.5 * k), '#fbf0dc', { ...chapa, trem: .1 }); }
      em(t, -34, 14, 0, () => capim(t, 0, 0, .95, '#a8b272', 4)); }, sombras(sCil(.03, .03, .33, .34), elipse(38, 14, 18, 6))]]);

  // ---------- pedra ----------
  function pedra(t, x, y, k, cor = '#cbc4b9') { em(t, x, y, 0, () => { const p = [[-34, 6], [-31, -12], [-18, -27], [2, -31], [22, -24], [34, -8], [32, 8], [12, 15], [-16, 14]].map(([a, b]) => [a * k, b * k]); t.forma(p, { cor, curva: true, trem: .5, dentro: () => { t.mancha([[6, -34], [44, -34], [44, 20], [-4, 20], [9, 0], [2, -14]].map(([a, b]) => [a * k, b * k]), sombra(cor), chapa); t.mancha([[-30, -14], [-17, -26], [2, -30], [0, -18], [-17, -14]].map(([a, b]) => [a * k, b * k]), luz(cor, .65), chapa); mancha(t, -20 * k, 9 * k, 16 * k, 7 * k, MUSGO); mancha(t, 20 * k, -20 * k, 8 * k, 4 * k, MUSGO); } }); t.linha([[2, -18], [9, -8], [6, 2]].map(([a, b]) => [a * k, b * k]), { w: 1.4 }); t.linha([[9, -8], [18, -7]].map(([a, b]) => [a * k, b * k]), { w: 1.3 }); }); }
  tralha('pedra', [
    [t => { pedra(t, -4, 3, 1); pedra(t, 31, 12, .42, '#d6cfc3'); em(t, -36, 12, 0, () => capim(t, 0, 0, .85, '#a8b272', 3)); }, sombras(sCil(0, .06, .32, .32), elipse(38, 14, 16, 6))],
    [t => { pedra(t, 15, -5, .74); pedra(t, -19, 9, .64, '#d6cfc3'); pedra(t, 25, 16, .3); em(t, 42, 2, 0, () => capim(t, 0, 0, .8, '#cdb978', 3)); }, sombras(elipse(27, -1, 28, 10), elipse(-9, 13, 25, 8), elipse(30, 18, 11, 4))],
  ]);

  // ---------- roda ----------
  tralha('roda', [[t => { const c = '#bd9670', X = -1, Y = -1, A = .52, R = 42; const e = (k, d = 0) => elipse(X, Y + d, R * k, R * k * A, 0, 0, PI * 2, 34);
      t.forma([...elipse(X, Y + 8, R, R * A, 0, 0, PI, 20), ...elipse(X, Y, R, R * A, 0, PI, 2 * PI, 20)], { cor: '#8b8186', r: 0, dentro: () => { mancha(t, X - 24, Y + 24, 13, 6); mancha(t, X + 30, Y + 16, 9, 6); reflexo(t, elipse(X, Y + 4, R - 1, (R - 1) * A, 0, 1.9, 2.5, 8), 2.6, '#cfc9c6'); } });
      t.forma(e(1), { cor: c, r: 0, w: 2, dentro: () => { t.linha(elipse(X, Y, R * .93, R * .93 * A, 0, 3.3, 5.2, 14), { w: 2.8, cor: luz(c, .65) }); mancha(t, X + 32, Y + 7, 11, 6, MUSGO); } }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3; t.linha([[X + R * .78 * Math.cos(a), Y + R * .78 * A * Math.sin(a)], [X + R * Math.cos(a), Y + R * A * Math.sin(a)]], { w: 1.3 }); }
      t.forma(e(.77), { cor: '#e6d9b9', r: 0, w: 1.9, sombra: [elipse(X - 5, Y - 4, R * .7, R * .7 * A)], corS: '#d6c6a4' });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + .22, k = i === 1 ? .42 : .8, co = Math.cos(a), si = Math.sin(a) * A; const p = [[X, Y - 1], [X + R * k * co, Y - 1 + R * k * si]]; t.linha(p, { w: 9 }); t.linha(p, { w: 5, cor: i % 3 ? c : luz(c, .3) }); }
      { const p = [[14, 13], [25, 21]]; t.linha(p, { w: 8 }); t.linha(p, { w: 4.4, cor: luz(c, .3) }); }
      t.forma([...elipse(X, Y - 2, 12, 6.6, 0, 0, PI, 10), ...elipse(X, Y - 8, 12, 6.6, 0, PI, 2 * PI, 10)], { cor: '#a07b58', r: 0, w: 2 }); t.forma(elipse(X, Y - 8, 12, 6.6), { cor: '#c9a47d', r: 0, w: 1.6 }); t.forma(elipse(X, Y - 8, 4.6, 2.6), { cor: '#6b5147', r: 0, w: 1.3 }); em(t, -8, 13, 0, () => capim(t, 0, 0, .9, '#a8b272', 3)); }, sombras(sCil(.05, .05, .46, .1))]]);
})(window);
