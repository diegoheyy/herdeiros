// Do nível 6 da casa em diante: dez detalhes que se somam em volta do casarão, cada um em três cores (depois do
// décimo, a cor muda). E o canto de descanso dos ajudantes: a mesa do café e a sinuca.
(function (g) {
  const { P, COR: C } = g.CENA; const { sombra, luz, elipse, curva } = g.T; const { LISTA, sombras, sCaixa, sCil, sOval, caixa, tubo, capim, circ } = g.MVP; const PI = Math.PI;
  const MAD = '#c8a076', MADC = C.madeiraClara, CREME = '#fbf3e0';
  const CORES = [{ a: '#cf6f5c', b: '#efc65f' }, { a: '#7c9fab', b: '#e39a86' }, { a: '#92a968', b: '#e38d4f' }];
  const pau = (t, a, b, cor = MAD, w = 5) => { t.linha([a, b], { w: w + 4, trem: .25 }); t.linha([a, b], { w, cor, trem: .25 }); };
  const poste = (t, x, y, h, cor = MAD, w = 5) => pau(t, P(x, y, 0), P(x, y, h), cor, w);
  const flor = (t, [x, y], cor, k = 1) => t.forma(elipse(x, y, 4.4 * k, 4 * k), { cor, r: 0, w: 1.2 });
  const moita = (t, x, y, k, cor = C.folhaClara) => t.uniao([elipse(x - 7 * k, y - 6 * k, 9 * k, 8 * k), elipse(x + 7 * k, y - 6 * k, 9 * k, 8 * k), elipse(x, y - 12 * k, 10 * k, 9 * k)], { cor, r: 0, w: 1.7 });
  const bandeira = (t, a, b, n, cores, cai) => { const q = i => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(PI * u) * cai]; }; t.linha(curva(Array.from({ length: n + 1 }, (_, i) => q(i)), false, 4), { w: 1.6 }); for (let i = 0; i < n; i++) { const [x, y] = q(i + .2), [X, Y] = q(i + .8); t.forma([[x, y], [X, Y], [(x + X) / 2, (y + Y) / 2 + 15]], { cor: cores[i % cores.length], r: 1, w: 1.5 }); } };

  const D = [];
  const novo = (area, desenha, s) => D.push({ area, desenha, s });
  // 1. varal com roupa
  novo([300, 260, 150, 200], (t, c) => { poste(t, -.7, 0, 1.15); poste(t, .7, 0, 1.15); const a = P(-.7, 0, 1.1), b = P(.7, 0, 1.1), q = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(PI * u) * 9]; t.linha(curva([q(0), q(.5), q(1)], false, 8), { w: 1.6 });
    for (const [u, h, l, cor] of [[.08, 36, .2, c.a], [.4, 48, .24, CREME], [.72, 30, .18, c.b]]) { const p = q(u), r = q(u + l); t.forma([p, r, [r[0] - 2, r[1] + h], [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2 + h - 6], [p[0] + 2, p[1] + h]], { cor, r: 1.5, w: 1.8 }); } },
    sombras(sCil(-.7, 0, .05, 1.1), sCil(.7, 0, .05, 1.1)));
  // 2. horta de temperos: caixote comprido com plaquinhas
  novo([260, 200, 130, 140], (t, c) => { caixa(t, -.55, -.25, 0, 1.1, .5, .24, MAD, { w: 2.2 }); for (let i = 0; i < 5; i++) { const p = P(-.42 + i * .21, -.02, .24); moita(t, p[0], p[1], .75, [C.folha, C.folhaClara, C.folhaEsc][i % 3]); if (i % 2 === 0) flor(t, [p[0] + 3, p[1] - 14], c.a, .8); } for (const x of [-.3, .3]) { const p = P(x, .2, .24), q = P(x, .2, .46); pau(t, p, q, MADC, 2); t.forma([[q[0] - 9, q[1] - 7], [q[0] + 9, q[1] - 6], [q[0] + 8, q[1] + 4], [q[0] - 8, q[1] + 3]], { cor: c.b, r: 1, w: 1.5 }); } },
    sombras(sCaixa(-.55, -.25, 1.1, .5, .24)));
  // 3. luzes no alpendre: o apoio é o do casarão
  D.push({ area: [980, 760, 420, 520], desenha: (t, c) => { const pts = [[-1.92, .98], [-.56, .98], [.5, .98], [1.8, .98], [2.44, .98], [2.44, -.3], [2.44, -1.44]].map(([x, y]) => P(x, y, 1.4)); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22)), q = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(PI * u) * 13]; t.linha(curva(Array.from({ length: n + 1 }, (_, k) => q(k / n)), false, 3), { w: 1.4 }); for (let k = 0; k < n; k++) { const [x, y] = q((k + .5) / n); t.forma(elipse(x, y + 6, 3.8, 5.2), { cor: k % 2 ? c.b : '#fff0b0', r: 0, w: 1.3 }); } } }, s: null });
  // 4. forno de barro
  novo([240, 260, 120, 200], (t, c) => { caixa(t, -.4, -.4, 0, .8, .8, .34, '#e2c4a4', { w: 2.3 }); const [x, y] = P(0, 0, .34); t.forma([...elipse(x, y, 40, 17, 0, 0, PI, 14), ...elipse(x, y - 8, 39, 40, 0, PI, 2 * PI, 18)], { cor: '#dba283', r: 0, w: 2.3, sombra: [elipse(x + 30, y - 14, 24, 42)] }); t.forma([...elipse(x - 8, y + 5, 14, 5, 0, 0, PI, 8), ...elipse(x - 8, y - 6, 14, 17, 0, PI, 2 * PI, 10)], { cor: '#6d5a52', r: 0, w: 2 }); t.forma(elipse(x - 8, y + 1, 8, 5), { cor: '#e38d4f', r: 0, w: 1.2 }); tubo(t, x + 18, y - 34, 8, 8, 30, '#cfa58a', { topo: '#6d5a52' }); tubo(t, x + 18, y - 62, 11, 11, 6, c.a, { topo: '#6d5a52', reflexo: false }); },
    sombras(sCaixa(-.4, -.4, .8, .8, .34), sCil(0, 0, .3, .8)));
  // 5. balanço
  novo([300, 300, 150, 240], (t, c) => { for (const x of [-.6, .6]) { pau(t, P(x, .32, 0), P(x, 0, 1.6), MAD, 6); pau(t, P(x, -.32, 0), P(x, 0, 1.6), MAD, 6); } pau(t, P(-.68, 0, 1.6), P(.68, 0, 1.6), MADC, 7); for (const x of [-.24, .24]) pau(t, P(x, 0, 1.57), P(x, 0, .52), '#e9d2aa', 2); caixa(t, -.3, -.16, .46, .6, .32, .07, c.a, { w: 2.2 }); },
    sombras(sCaixa(-.62, -.05, 1.24, .1, .1, 1.5), ...[-.6, .6].flatMap(x => [sCil(x, .32, .05, .2), sCil(x, -.32, .05, .2)])));
  // 6. chafariz
  novo([260, 260, 130, 190], (t, c) => { const [x, y] = P(0, 0, 0); tubo(t, x, y, 56, 60, 24, '#d9d2c6', { topo: '#c3d6da' }); t.forma(elipse(x, y - 24, 48, 23), { cor: '#a9c7cf', r: 0, w: 1.5 }); tubo(t, x, y - 22, 9, 9, 40, '#d9d2c6'); tubo(t, x, y - 60, 20, 27, 10, '#d9d2c6', { topo: '#a9c7cf' }); for (const s of [-1, 1]) for (const k of [1, .55]) { t.linha(curva([[x, y - 90], [x + s * 24 * k, y - 96 + 12 * (1 - k)], [x + s * 36 * k, y - 40]], false, 10), { w: 3.6, cor: '#8fb5c4' }); } t.forma(elipse(x, y - 92, 5, 8), { cor: '#dcebee', r: 0, w: 1.4 }); for (let i = 0; i < 5; i++) flor(t, [x - 46 + i * 22, y + 24 - Math.abs(i - 2) * 6], i % 2 ? c.b : c.a, 1.2); },
    sombras(sCil(0, 0, .6, .3), sCil(0, 0, .12, .9)));
  // 7. bandeirinhas
  novo([380, 300, 190, 230], (t, c) => { poste(t, -1.1, 0, 1.55); poste(t, 1.1, 0, 1.55); bandeira(t, P(-1.1, 0, 1.55), P(1.1, 0, 1.55), 9, [c.a, c.b, CREME], 16); for (const x of [-1.1, 1.1]) flor(t, P(x, 0, 1.6), c.a, 1.3); },
    sombras(sCil(-1.1, 0, .05, 1.5), sCil(1.1, 0, .05, 1.5)));
  // 8. casinha de passarinho
  novo([180, 280, 90, 230], (t, c) => { poste(t, 0, 0, 1.1); caixa(t, -.2, -.17, 1.1, .4, .34, .3, '#f4e8d2', { w: 2.2 }); const a = P(-.26, .2, 1.4), b = P(.26, .2, 1.4), m = P(0, .2, 1.66), a2 = P(-.26, -.2, 1.4), m2 = P(0, -.2, 1.66), b2 = P(.26, -.2, 1.4); t.forma([a2, m2, m, a], { cor: c.a, r: 1, w: 2 }); t.forma([m2, b2, b, m], { cor: sombra(c.a), r: 1, w: 2 }); t.forma([a, m, b], { cor: '#f4e8d2', r: 1, w: 1.8 }); const o = P(0, .18, 1.29); t.forma(elipse(o[0], o[1], 6, 7), { cor: '#6d5a52', r: 0, w: 1.4 }); const p = P(.24, .2, 1.68); t.forma(elipse(p[0], p[1] - 4, 8, 6.5), { cor: c.b, r: 0, w: 1.4 }); t.forma(elipse(p[0] - 7, p[1] - 9, 4.6), { cor: c.b, r: 0, w: 1.3 }); capim(t, 0, 3, .9, '#a3b077', 4); },
    sombras(sCil(0, 0, .06, 1), sCaixa(-.2, -.17, .4, .34, .3, 1.1)));
  // 9. banco de jardim com almofada
  novo([260, 220, 130, 160], (t, c) => { for (const x of [-.48, .42]) for (const y of [-.2, .14]) caixa(t, x, y, 0, .07, .07, .3, MAD, { w: 1.8 }); for (const x of [-.48, .42]) caixa(t, x, -.22, .3, .07, .07, .46, MAD, { w: 1.8 }); caixa(t, -.55, -.22, .3, 1.1, .46, .07, MADC, { w: 2.2 }); for (const z of [.52, .68]) caixa(t, -.55, -.24, z, 1.1, .06, .1, MADC, { w: 2 }); caixa(t, -.42, -.12, .37, .34, .3, .08, c.a, { w: 2 }); },
    sombras(sCaixa(-.55, -.22, 1.1, .46, .37)));
  // 10. caixa de correio
  novo([180, 220, 90, 170], (t, c) => { poste(t, 0, 0, .75); const q = (x, z) => P(x, .17, z); caixa(t, -.24, -.17, .75, .48, .34, .22, c.a, { w: 2.2 }); t.forma([q(-.24, .97), q(-.16, 1.08), q(.16, 1.08), q(.24, .97)], { cor: c.a, r: 3, w: 2 }); const b = P(.24, -.02, 1.0); pau(t, b, [b[0], b[1] - 28], MADC, 2); t.forma([[b[0], b[1] - 30], [b[0] + 17, b[1] - 25], [b[0], b[1] - 17]], { cor: c.b, r: 1, w: 1.5 }); t.forma([q(-.13, .83), q(.13, .83), q(.13, .91), q(-.13, .91)], { cor: CREME, r: 1, w: 1.3 }); for (const [x, k] of [[-18, 1], [16, .8]]) moita(t, x, 6, k); flor(t, [-18, -10], c.b); },
    sombras(sCil(0, 0, .06, .75), sCaixa(-.24, -.17, .48, .34, .3, .75)));

  D.forEach(({ area, desenha, s }, i) => { LISTA['cenario/detalhe' + (i + 1)] = { modo: 'variada', depois: true, grupo: 'sede', novo: true, area, ...(s ? { s } : {}), quadros: CORES.map(c => ({ semente: 41 + i, d: t => desenha(t, c) })) }; });

  // ---------- canto de descanso ----------
  LISTA['cenario/mesaCafe'] = { modo: 'parada', depois: true, grupo: 'descanso', novo: true, area: [340, 260, 170, 180], s: sombras(sCil(0, 0, .36, .45)), quadros: [{ semente: 61, d: t => { const [x, y] = P(0, 0, 0); pau(t, [x, y], [x, y - 34], MAD, 9); tubo(t, x, y - 32, 46, 46, 8, '#f4e8d2', { topo: '#fbf5e8', reflexo: false }); t.forma(elipse(x, y - 40, 34, 17), { cor: '#e9b9a6', r: 0, w: 1.4 }); tubo(t, x - 6, y - 40, 10, 8, 28, '#cf6f5c', { topo: '#8f979c' }); t.linha([[x - 14, y - 62], [x - 24, y - 56], [x - 15, y - 47]], { curva: true, w: 3.4 }); for (const [a, b] of [[16, -38], [-27, -40], [8, -50]]) { tubo(t, x + a, y + b, 5, 6, 9, CREME, { topo: '#86624a', reflexo: false }); } t.linha([[x - 4, y - 76], [x, y - 84], [x - 5, y - 93]], { curva: true, w: 1.8, cor: '#b9a48f' }); } }] };
  // sinuca: a mesa é comprida em x
  LISTA['cenario/sinuca'] = { modo: 'parada', depois: true, grupo: 'descanso', novo: true, area: [360, 260, 180, 170], s: sombras(sCaixa(-.75, -.42, 1.5, .84, .2, .3)), quadros: [{ semente: 63, d: t => { for (const [x, y] of [[-.68, -.36], [.58, -.36], [-.68, .26], [.58, .26]]) caixa(t, x, y, 0, .1, .1, .36, '#987252', { w: 2 }); caixa(t, -.75, -.42, .34, 1.5, .84, .16, '#b8906a', { w: 2.3 }); const q = (x, y) => P(x, y, .5); t.forma([q(-.66, -.33), q(.66, -.33), q(.66, .33), q(-.66, .33)], { cor: '#8fae74', r: 2, w: 1.8 }); for (const [x, y] of [[-.66, -.33], [0, -.34], [.66, -.33], [-.66, .33], [0, .34], [.66, .33]]) { const p = q(x, y); t.forma(elipse(p[0], p[1], 6, 4.4), { cor: '#5a463c', r: 0, w: 1.2 }); } for (const [x, y, cor] of [[.3, 0, '#cf6f5c'], [.39, -.05, '#efc65f'], [.39, .06, '#7c9fab'], [.47, 0, '#e38d4f'], [-.3, .05, '#fbf5e8']]) { const p = q(x, y); t.forma(elipse(p[0], p[1] - 3, 4.6), { cor, r: 0, w: 1.3 }); } } }] };
})(window);
