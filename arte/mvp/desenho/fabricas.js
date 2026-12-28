// Etapa 6: as seis fábricas (3 x 3 quadrados, apoio no meio), as pás do moinho, o café e o que sai das fábricas.
// Vai em folha à parte (grupo `fabricas`), que o jogo só baixa quando a fazenda usa. Nomes provisórios.
(function (g) {
  const { P, COR: C } = g.CENA; const { sombra, luz, elipse, varia } = g.T; const { LISTA, circ, sCaixa, sCil, sOval, sombras, caixa, tubo, em, bolha, chapa } = g.MVP; const PI = Math.PI;
  const daqui = o => ({ depois: true, grupo: 'fabricas', novo: true, ...o });
  const fica = (nome, area, d, s, semente = 17) => { LISTA[nome] = daqui({ modo: 'parada', area, quadros: [{ semente, d }], ...(s ? { s } : {}) }); };
  const tabua = (t, pts, cor, w = 2.3) => t.forma(pts, { cor, r: 1, w });
  const risca = (t, a, b, w, cor) => t.linha([a, b], { w, cor });
  const contorno = (t, a, b, w, cor) => { t.linha([a, b], { w: w + 2.4 }); t.linha([a, b], { w, cor }); };

  // ---------- blocos ----------
  /** Galpão com a cumeeira ao longo de x. `material`: tábua, tijolo ou reboco. */
  function predio(t, { x = 0, y = 0, L, F, H, alto = .6, frente, lado, telha, telhaR, material = 'tabua', telhado = 'risco' }) {
    const x0 = x - L, x1 = x + L, y0 = y - F, y1 = y + F, topo = H + alto;
    tabua(t, [P(x1, y1, 0), P(x1, y1, H), P(x1, y, topo), P(x1, y0, H), P(x1, y0, 0)], lado);
    tabua(t, [P(x0 - .12, y0 - .12, H - .02), P(x1 + .12, y0 - .12, H - .02), P(x1 + .12, y, topo), P(x0 - .12, y, topo)], sombra(telha, .5));
    tabua(t, [P(x0, y1, 0), P(x0, y1, H), P(x1, y1, H), P(x1, y1, 0)], frente);
    const rF = sombra(frente, .8), rL = sombra(lado, .9);
    if (material === 'tabua') { for (let a = x0 + .2; a < x1 - .05; a += .2) risca(t, P(a, y1, .04), P(a, y1, H), 1.1, rF); for (let b = y0 + .22; b < y1 - .05; b += .22) risca(t, P(x1, b, .04), P(x1, b, H), 1.1, rL); }
    if (material === 'tijolo') for (let z = .12, n = 0; z < H - .05; z += .13, n++) { risca(t, P(x0 + .03, y1, z), P(x1 - .03, y1, z), 1, rF); risca(t, P(x1, y1 - .03, z), P(x1, y0 + .03, z), 1, rL); for (let a = x0 + .14 + (n % 2) * .14; a < x1 - .05; a += .28) risca(t, P(a, y1, z), P(a, y1, Math.min(H, z + .13)), 1, rF); for (let b = y0 + .14 + (n % 2) * .14; b < y1 - .05; b += .28) risca(t, P(x1, b, z), P(x1, b, Math.min(H, z + .13)), 1, rL); }
    if (material === 'reboco') { t.forma([P(x0, y1, 0), P(x0, y1, .2), P(x1, y1, .2), P(x1, y1, 0)], { cor: '#b7a894', r: 0, w: 1.5 }); t.forma([P(x1, y1, 0), P(x1, y1, .2), P(x1, y0, .2), P(x1, y0, 0)], { cor: '#96877a', r: 0, w: 1.5 }); for (const [a, z] of [[.3, .7], [.75, .45], [.5, .9]]) t.mancha(bolha(t.r, ...P(x0 + (x1 - x0) * a, y1, z * H), 9, 4, 8, .2), rF === frente ? rF : luz(rF, .5), chapa); }
    const A = P(x0 - .14, y1 + .18, H - .06), B = P(x1 + .14, y1 + .18, H - .06), D = P(x1 + .12, y, topo), E = P(x0 - .12, y, topo);
    tabua(t, [A, B, D, E], telha, 2.6);
    const m = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    if (telhado === 'telha') for (let l = 1; l < 5; l++) { const n = Math.round(L * 9), a = m(A, E, l / 5), b = m(B, D, l / 5); for (let i = 0; i < n; i++) { const p = m(a, b, (i + (l % 2) * .5) / n), q = m(a, b, Math.min(1, (i + 1 + (l % 2) * .5) / n)); t.linha([p, [(p[0] + q[0]) / 2 - 1, (p[1] + q[1]) / 2 + 5], q], { curva: true, w: 1.3, cor: telhaR }); } }
    else for (let a = x0 + .1; a < x1; a += .24) risca(t, P(a, y1 + .18, H - .06), P(a, y, topo), 1.2, telhaR);
    contorno(t, E, D, 2.8, luz(telha, .45));
  }
  const naFrente = (y, a, b, z0, z1) => [P(a, y, z0), P(a, y, z1), P(b, y, z1), P(b, y, z0)];
  function porta(t, y, a, b, h, cor = '#987252') { tabua(t, naFrente(y, a, b, 0, h), cor); for (const u of [.33, .66]) risca(t, P(a + (b - a) * u, y, .03), P(a + (b - a) * u, y, h - .02), 1.1, sombra(cor, .8)); t.forma(elipse(...P(b - .08, y, h * .48), 2.6, 2.6), { cor: C.milho, r: 0, w: 1 }); }
  function janela(t, y, a, b, z0, z1, cor = '#c3d6da') { tabua(t, naFrente(y, a, b, z0, z1), cor, 2); const c = (a + b) / 2, z = (z0 + z1) / 2; contorno(t, P(c, y, z0), P(c, y, z1), 1.4, C.creme); contorno(t, P(a, y, z), P(b, y, z), 1.4, C.creme); contorno(t, P(a - .05, y, z0), P(b + .05, y, z0), 3.4, C.madeiraClara); }
  function chamine(t, x, y, z0, z1, l = .15, cor = '#c98468') { caixa(t, x - l, y - l, z0, l * 2, l * 2, z1 - z0, cor); for (let z = z0 + .14; z < z1 - .04; z += .13) { risca(t, P(x - l, y + l, z), P(x + l, y + l, z), 1, '#a2614b'); risca(t, P(x + l, y + l, z), P(x + l, y - l, z), 1, '#8a4f40'); } caixa(t, x - l - .04, y - l - .04, z1, l * 2 + .08, l * 2 + .08, .08, '#e3c9ab'); const [a, b] = P(x, y, z1 + .08); t.forma(elipse(a, b, 9, 4.6), { cor: '#5d4a42', r: 0, w: 1.4 }); }
  function saco(t, x, y, k = 1, cor = '#ead9b0', marca) { const [X, Y] = P(x, y); t.forma([[X - 13 * k, Y], [X - 14 * k, Y - 15 * k], [X - 6 * k, Y - 25 * k], [X - 8 * k, Y - 31 * k], [X + 8 * k, Y - 31 * k], [X + 6 * k, Y - 25 * k], [X + 14 * k, Y - 15 * k], [X + 13 * k, Y], [X, Y + 3 * k]], { cor, curva: true, w: 2, trem: .3, sombra: [[[X + 4, Y - 40], [X + 24, Y - 30], [X + 24, Y + 9], [X + 1, Y + 9]]], corS: sombra(cor, .55) }); t.linha([[X - 7 * k, Y - 25 * k], [X + 7 * k, Y - 25 * k]], { w: 3, cor: '#987252' }); if (marca) t.forma(elipse(X - 1, Y - 11 * k, 5 * k, 6 * k), { cor: marca, r: 0, w: 1.2 }); }
  /** Pote com tampa de pano. Aqui e no cesto. */
  function pote(t, X, Y, k, cor, pano) { t.forma([[X - 9 * k, Y - 1], [X - 9.5 * k, Y - 17 * k], [X - 7 * k, Y - 20 * k], [X + 7 * k, Y - 20 * k], [X + 9.5 * k, Y - 17 * k], [X + 9 * k, Y - 1], [X, Y + 2 * k]], { cor, r: 2, w: 1.8, sombra: [[[X + 3 * k, Y - 26 * k], [X + 14 * k, Y - 26 * k], [X + 14 * k, Y + 5], [X + 2 * k, Y + 5]]], corS: sombra(cor, .7) }); t.linha([[X - 5.6 * k, Y - 15 * k], [X - 5.6 * k, Y - 5 * k]], { w: 2 * k, cor: luz(cor, .7), trem: .1 }); t.forma([[X - 11 * k, Y - 17 * k], [X - 8 * k, Y - 25 * k], [X + 8 * k, Y - 25 * k], [X + 11 * k, Y - 17 * k], [X + 5 * k, Y - 19 * k], [X, Y - 17 * k], [X - 5 * k, Y - 19 * k]], { cor: pano, r: 1, w: 1.6 }); }
  function queijo(t, X, Y, k = 1) { tubo(t, X, Y, 17 * k, 17 * k, 13 * k, '#efc65f', { a: .5, topo: '#f8dc8e', w: 1.9, wr: 2 }); }
  function lenha(t, x, y, n = 3) { for (let l = 0; l < n; l++) for (let i = 0; i < n - l + 1; i++) { const [X, Y] = P(x + i * .17 + l * .085, y, .07 + l * .14); t.linha([[X, Y], [X + 22, Y - 11]], { w: 14 }); t.linha([[X, Y], [X + 22, Y - 11]], { w: 10.5, cor: '#a07a58' }); t.forma(elipse(X, Y, 6.4, 6.8), { cor: '#e8cfa4', r: 0, w: 1.6 }); t.linha(elipse(X, Y, 3, 3.2), { w: .9, cor: '#b08a5e' }); } }
  function patio(t, cor = '#e9dcc0', r = 1.36) { t.mancha(bolha(t.r, 0, 6, r * 124, r * 62, 22, .05), cor, { trem: .4 }); }
  const caixote = (t, x, y, cor, dentro) => { caixa(t, x, y, 0, .44, .36, .22, '#c8a076', { wi: 1.4 }); const [X, Y] = P(x + .22, y + .18, .24); for (const [a, b] of [[-13, 0], [0, -5], [13, 0], [-6, 5], [7, 5], [0, 0]]) dentro ? dentro(X + a, Y + b) : t.forma(elipse(X + a, Y + b, 7, 6.4), { cor, r: 0, w: 1.4 }); };

  // ---------- as seis ----------
  const AREA = [620, 620, 310, 430];
  const EIXO = [-4, -196];
  function moinho(t) { patio(t);
    tubo(t, 0, 14, 82, 56, 172, '#f0e3c8', { a: .5, w: 2.6, wr: 5, dentro: () => { for (const [a, b] of [[-52, -20], [-30, -64], [-44, -112], [18, -30], [26, -92], [-8, -138], [44, -60]]) t.forma(bolha(t.r, a, b, 11, 6, 7, .12), { cor: '#d9c8a6', curva: true, w: 1.1, traco: '#a48b68' }); } });
    // chapéu
    t.forma([...elipse(0, -158, 66, 33, 0, 0, PI, 18), [-40, -196], [-10, -226], [10, -226], [40, -196]], { cor: C.telha, r: 3, w: 2.6, sombra: [[[14, -240], [80, -190], [80, -100], [34, -118], [26, -180]]] });
    for (const a of [-44, -22, 0, 22, 44]) t.linha([[a * .24, -222], [a * 1.3, -160 + 30 * Math.sqrt(1 - (a / 58) ** 2)]], { w: 1.3, cor: '#a2664c' });
    // porta e janelinha seguem a parede
    t.forma([[-32, 48], [-31, -6], [-16, -20], [0, -4], [1, 53]], { cor: '#987252', r: 2, w: 2.2 }); for (const x of [-22, -11]) t.linha([[x, -8], [x, 50]], { w: 1.2, cor: '#75553c' }); t.forma(elipse(-5, 24, 2.6, 2.6), { cor: C.milho, r: 0, w: 1 });
    t.forma([[-24, -72], [-24, -98], [-4, -96], [-4, -69]], { cor: C.azulClaro, r: 1, w: 2 }); t.linha([[-14, -97], [-14, -70]], { w: 1.6, cor: C.creme });
    t.forma(elipse(EIXO[0], EIXO[1], 9, 9), { cor: '#987252', r: 0, w: 2 });
    saco(t, .62, 1.12, 1.15, '#fbf5e8'); saco(t, .98, .92, 1, '#fbf5e8'); saco(t, .92, 1.22, .9, '#ead9b0'); }
  function pas(t, giro) { t.c.translate(...EIXO); t.c.scale(1, .97); for (let i = 0; i < 4; i++) em(t, 0, 0, giro + i * PI / 2 + .18, () => { contorno(t, [0, 0], [0, -122], 5, C.madeira); t.forma([[4, -34], [30, -34], [30, -118], [4, -118]], { cor: '#fbf3e0', r: 2, w: 2 }); for (const y of [-55, -76, -97]) t.linha([[4, y], [30, y]], { w: 1.4, cor: '#c0a271' }); t.linha([[17, -34], [17, -118]], { w: 1.4, cor: '#c0a271' }); }); t.forma(elipse(0, 0, 10, 10), { cor: C.vermelho, r: 0, w: 2.2 }); }

  function queijaria(t) { patio(t); predio(t, { x: -.1, y: -.15, L: 1.06, F: .78, H: 1.02, frente: '#fbf0d8', lado: '#d3bfa4', telha: '#efc977', telhaR: '#bd9244', material: 'reboco' });
    const y = .63; porta(t, y, -.24, .18, .72, C.azul); janela(t, y, -.92, -.5, .4, .76); janela(t, y, .4, .78, .4, .76);
    // queijo grande na placa
    const [X, Y] = P(-.03, .82, 1.12); t.forma([[X - 24, Y + 8], [X - 24, Y - 6], [X + 14, Y - 18], [X + 26, Y - 2], [X + 26, Y + 12]], { cor: '#f4d06f', r: 2, w: 2.2 }); t.linha([[X - 24, Y - 6], [X + 26, Y - 2]], { w: 1.6 }); for (const [a, b, r] of [[-12, 2, 3.4], [6, 5, 4.2], [17, 3, 2.6]]) t.forma(elipse(X + a, Y + b, r, r * .9), { cor: '#c99b3f', r: 0, w: 1.2 });
    // prateleira de queijos e latões de leite
    const [a, b] = P(-1.02, 1.1); queijo(t, a, b, 1.1); queijo(t, a + 1, b - 14.5, 1.05); queijo(t, a, b - 28.5, 1);
    for (const [x, yy] of [[.86, 1.02], [1.16, .86]]) { const [u, v] = P(x, yy); tubo(t, u, v, 14, 14, 30, '#c9d0d3', { w: 2 }); tubo(t, u, v - 32, 8, 9, 9, '#dfe4e5', { w: 1.8, topo: '#eef1f1', reflexo: false }); } }

  function engenho(t) { patio(t); chamine(t, .62, -.95, 0, 2.15, .19); predio(t, { x: .1, y: -.2, L: 1.0, F: .72, H: .98, frente: '#d9b088', lado: '#a97f5c', telha: C.telha, telhaR: '#a2664c', telhado: 'telha' });
    const y = .52; porta(t, y, .34, .82, .74, '#8a684a');
    // a roda que mói
    const [X, Y] = P(-.36, .72, .5); t.forma(elipse(X, Y, 45, 50), { cor: '#987252', r: 0, w: 2.6 }); t.forma(elipse(X, Y, 33, 38), { cor: '#d9b088', r: 0, w: 1.8 }); for (let i = 0; i < 4; i++) { const u = i * PI / 4 + .2; contorno(t, [X - Math.cos(u) * 36, Y - Math.sin(u) * 41], [X + Math.cos(u) * 36, Y + Math.sin(u) * 41], 4, '#c8a076'); } for (let i = 0; i < 12; i++) { const u = i / 12 * 2 * PI; t.linha([[X + Math.cos(u) * 40, Y + Math.sin(u) * 45], [X + Math.cos(u) * 50, Y + Math.sin(u) * 56]], { w: 5 }); } t.forma(elipse(X, Y, 8, 8), { cor: C.cinza, r: 0, w: 1.8 });
    // feixe de cana e o monte de açúcar
    for (const [i, d] of [[0, 0], [1, 9], [2, 18], [3, 5], [4, 14]]) { const [a, b] = P(-1.36, .98), h = i > 2 ? 10 : 0; const p = [a + d - 8, b + d * .5 - h], q = [a + d + 62, b + d * .5 - 36 - h]; t.linha([p, q], { w: 11 }); t.linha([p, q], { w: 7.4, cor: i % 2 ? '#a9a552' : '#c3b458' }); for (const u of [.25, .5, .75]) t.linha([[p[0] + 70 * u - 1, p[1] - 36 * u - 4], [p[0] + 70 * u + 2, p[1] - 36 * u + 4]], { w: 2.4, cor: '#8a5670' }); }
    saco(t, .92, 1.0, 1.1, '#fbf5e8', '#c3d6da'); saco(t, 1.22, .8, 1, '#fbf5e8', '#c3d6da'); }

  function cozinha(t) { patio(t); chamine(t, .6, -.55, .9, 1.95, .16); predio(t, { x: -.05, y: -.15, L: 1.1, F: .8, H: 1.04, alto: .66, frente: '#f3d9cf', lado: '#cfa79c', telha: '#c9705c', telhaR: '#97493b', material: 'reboco', telhado: 'telha' });
    const y = .65; porta(t, y, .4, .82, .74, '#7f9a5c'); janela(t, y, -.86, -.02, .42, .84, '#5f4a44');
    // potes no peitoril
    for (const [x, c, p] of [[-.74, '#cf4a45', '#fbf5e8'], [-.5, '#eda23d', '#9bb9c2'], [-.26, '#cf4a45', '#fbf5e8']]) { const [a, b] = P(x + .02, y + .06, .44); pote(t, a, b, .92, c, p); }
    // toldo listrado
    const n = 7; for (let i = 0; i < n; i++) { const a = -.98 + i * 1.08 / n, b = a + 1.08 / n; tabua(t, [P(a, y, .98), P(b, y, .98), P(b, y + .3, .82), P(a, y + .3, .82)], i % 2 ? '#fbf5e8' : '#cf6f5c', 1.6); }
    caixote(t, -1.3, .98, '#d6453f'); caixote(t, -.72, 1.12, '#eda23d'); const [a, b] = P(1.05, 1.02); pote(t, a - 14, b, 1.35, '#c98a3a', '#fbf5e8'); pote(t, a + 14, b + 4, 1.35, '#cf4a45', '#9bb9c2'); }

  function forno(t) { patio(t); chamine(t, .1, -.95, 0, 1.95, .19);
    // base de pedra e a abóbada
    caixa(t, -1.02, -.78, 0, 1.86, 1.42, .42, '#c9bba6', { dentro: () => { for (let i = 0; i < 9; i++) { const [a, b] = P(-.92 + (i % 5) * .4, .64, .12 + (i > 4 ? .2 : 0)); t.forma(bolha(t.r, a, b, 12, 7, 7, .12), { cor: '#b3a48f', curva: true, w: 1.1, traco: '#85745f' }); } } });
    const [X, Y] = P(-.1, -.06, .42); const cup = [[-104, 8], [-102, -34], [-78, -78], [-38, -104], [8, -110], [54, -96], [88, -62], [104, -18], [104, 6], [56, 38], [0, 50], [-60, 38]];
    t.forma(cup.map(([a, b]) => [X + a, Y + b]), { cor: '#d58f70', curva: true, w: 2.7, sombra: [[[X + 34, Y - 130], [X + 130, Y - 60], [X + 130, Y + 60], [X + 20, Y + 60], [X + 62, Y]]], corS: '#ac6a55' });
    for (let l = 0; l < 5; l++) { const z = Y + 26 - l * 26, r = [98, 98, 90, 74, 46][l]; t.linha(elipse(X, z - 6, r, r * .3, 0, .25, PI - .25, 16), { w: 1.2, cor: '#a4604b' }); }
    const [a, b] = [X - 34, Y + 34]; t.forma([[a - 34, b + 6], [a - 34, b - 24], [a - 20, b - 45], [a + 4, b - 48], [a + 25, b - 30], [a + 28, b + 16]], { cor: '#8a7a70', curva: false, r: 6, w: 2.4 }); t.forma([[a - 24, b + 5], [a - 24, b - 20], [a - 13, b - 34], [a + 3, b - 36], [a + 17, b - 22], [a + 19, b + 11]], { cor: '#4a342a', r: 5, w: 1.8 });
    t.forma([[a - 18, b + 5], [a - 13, b - 12], [a - 6, b - 4], [a, b - 20], [a + 7, b - 5], [a + 12, b - 11], [a + 14, b + 9]], { cor: '#eda23d', curva: true, w: 1.3 }); t.forma([[a - 8, b + 6], [a - 3, b - 6], [a + 2, b], [a + 6, b + 7]], { cor: '#f8e08a', curva: true, w: 0 });
    // mesa de pães
    caixa(t, .74, .5, .3, .56, .8, .07, '#dfc29a'); for (const [x, y] of [[.8, 1.24], [1.24, 1.24], [1.24, .56]]) contorno(t, P(x, y, 0), P(x, y, .3), 4, '#987252');
    for (const [x, y] of [[.98, .66], [1.06, .9], [.98, 1.14]]) { const [u, v] = P(x, y, .42); t.forma(elipse(u, v, 19, 11, -.2), { cor: '#d9994f', r: 0, w: 2, sombra: [elipse(u + 9, v + 7, 16, 8)], corS: '#b0733a' }); for (const q of [-8, 0, 8]) t.linha([[u + q - 2, v - 6], [u + q + 3, v + 1]], { w: 2, cor: '#f6dca8' }); }
    lenha(t, -1.38, .98, 3); }

  function torrefacao(t) { patio(t); chamine(t, -.62, -.6, .9, 2.1, .16, '#8f979c'); predio(t, { x: -.1, y: -.25, L: 1.08, F: .7, H: 1.02, frente: '#c98468', lado: '#9d5f4e', telha: '#8d7f86', telhaR: '#675b66', material: 'tijolo' });
    const y = .45; porta(t, y, -.92, -.48, .74, '#75553c'); janela(t, y, .28, .74, .42, .78, '#f3dc9f');
    // grão de café na placa
    const [X, Y] = P(-.1, .66, 1.14); t.forma(elipse(X, Y, 25, 19, .35), { cor: '#7a4a35', r: 0, w: 2.4, sombra: [elipse(X + 9, Y + 9, 20, 14, .35)], corS: '#5a3427' }); t.linha([[X - 17, Y - 8], [X - 3, Y - 3], [X + 3, Y + 4], [X + 17, Y + 8]], { curva: true, w: 2.6 });
    // o tambor de torrar
    const [a, b] = P(-.16, 1.02, .42); for (const d of [-34, 30]) contorno(t, [a + d, b + 14 + d * .5], [a + d - 3, b + 44 + d * .5], 5, C.cinzaEsc); em(t, a, b, .46, () => { t.forma([[-44, -25], [38, -25], ...elipse(38, 0, 12, 25, 0, -PI / 2, PI / 2, 10), [-44, 25]], { cor: '#a9adb0', r: 0, w: 2.4, sombra: [[[-60, 6], [60, 6], [60, 40], [-60, 40]]], corS: '#80858d' }); t.forma(elipse(-44, 0, 12, 25), { cor: '#c9d0d3', r: 0, w: 2.2 }); t.forma(elipse(-44, 0, 6, 13), { cor: '#7a4a35', r: 0, w: 1.6 }); for (const x of [-16, 12]) t.linha([[x, -25], [x + 7, 0], [x, 25]], { curva: true, w: 1.5, cor: '#6c6f76' }); });
    saco(t, .72, .98, 1.2, '#d8bd8c', '#7a4a35'); saco(t, 1.06, .74, 1.1, '#d8bd8c', '#7a4a35'); saco(t, 1.02, 1.12, 1, '#d8bd8c', '#7a4a35'); }

  const bloco = (L, F, H, x = 0, y = 0) => sCaixa(x - L, y - F, L * 2, F * 2, H);
  const FAB = {
    moinho: [moinho, sombras(sCil(0, .1, .62, 2.1), sOval(.8, 1.1, 40, 16))],
    queijaria: [queijaria, sombras(bloco(1.06, .78, 1.3, -.1, -.15), sOval(-1, 1.1, 22, 10), sOval(1, .94, 34, 13))],
    engenho: [engenho, sombras(bloco(1, .72, 1.25, .1, -.2), sCaixa(.43, -1.14, .38, .38, 2.1), sOval(1.05, .92, 34, 13), sOval(-1, .9, 46, 14))],
    cozinha: [cozinha, sombras(bloco(1.1, .8, 1.35, -.05, -.15), sOval(-.8, 1.24, 60, 20), sOval(1.1, 1, 30, 11))],
    forno: [forno, sombras(bloco(.93, .71, 1.2, -.09, -.07), sCaixa(-.09, -1.14, .38, .38, 1.9), sOval(1.1, .95, 50, 24), sOval(-1.1, 1, 34, 14))],
    torrefacao: [torrefacao, sombras(bloco(1.08, .7, 1.3, -.1, -.25), sOval(-.1, 1.05, 52, 22), sOval(.95, .95, 44, 17))],
  };
  for (const [n, [d, s]] of Object.entries(FAB)) fica('cenario/' + n, AREA, d, s, 53);
  // um quarto de volta em seis quadros: com quatro pás, emenda sozinho
  LISTA['cenario/pas'] = daqui({ modo: 'animada', ms: 130, area: AREA, quadros: Array.from({ length: 6 }, (_, i) => ({ semente: 9, d: t => pas(t, i / 6 * PI / 2) })) });

  // ---------- café: moita escura, com fileiras de grão vermelho ----------
  const TRES = [[-.2, -.2], [.24, -.12], [-.06, .26]], COVAS = [[-.23, -.23], [.23, -.23], [-.23, .23], [.23, .23]];
  function cafeeiro(t, x, y, fase) { const [X, Y] = P(x, y), H = fase === 3 ? 82 : 50, k = fase === 3 ? 1 : .72; contorno(t, [X, Y + 2], [X, Y - H * .6], 3.6, '#a98468');
    for (let l = 0; l < 4; l++) { const h = H * (.18 + l * .23), a = (30 - l * 5.5) * k; for (const s of [-1, 1]) { t.folha(X, Y - h, -PI / 2 + s * 1.25, a, 8 * k, varia(['#5f7a4b', '#6f8a57', '#7f9a5c', '#92a968'][l], t.r, 5), { k: s * .25, cai: .14, w: 1.4 }); t.folha(X, Y - h - 5, -PI / 2 + s * .7, a * .8, 7.4 * k, varia(['#6f8a57', '#7f9a5c', '#92a968', '#a3ba76'][l], t.r, 5), { k: s * .2, w: 1.3 }); }
      if (fase === 3) for (const s of [-1, 1]) for (const q of [.38, .62, .84]) t.forma(elipse(X + s * a * q * .95, Y - h - a * q * .22 + 3, 4.4, 4.6), { cor: (l + q * 10 | 0) % 3 ? '#cf3f3a' : '#e0703f', r: 0, w: 1.3 }); }
    t.folha(X, Y - H * .9, -PI / 2, 17 * k, 6 * k, '#b8c981', { w: 1.3 });
    if (fase === 2) for (const [a, h] of [[-9, .4], [10, .58], [-5, .78]]) { for (let i = 0; i < 5; i++) { const q = i / 5 * 2 * PI; t.forma(elipse(X + a + Math.cos(q) * 3, Y - H * h + Math.sin(q) * 2.8, 2.5, 2.2), { cor: '#fbf5e8', r: 0, w: .9 }); } } }
  const planta = (fase, d, s, altura, amp) => { const area = [300, 330, 150, 250], semente = 11 + fase * 5; LISTA['planta/cafe/' + fase] = daqui(amp ? { modo: 'animada', ms: 420, area, s, quadros: [{ d, semente }, { d, semente, vento: amp, altura }, { d, semente, igual: 0 }, { d, semente, vento: -amp, altura }] } : { modo: 'parada', area, s, quadros: [{ d, semente }] }); };
  const graozinho = (t, x, y, k, giro) => em(t, x, y, giro, () => { t.forma(elipse(0, 0, 6 * k, 4.4 * k), { cor: '#8a5a40', r: 0, w: 1.4 }); t.linha([[-4.4 * k, -.6], [0, .8], [4.4 * k, -.4]], { curva: true, w: 1.1 }); });
  planta(0, t => COVAS.forEach(([x, y]) => { const [X, Y] = P(x, y); t.forma([[X - 14, Y + 2], [X - 9, Y - 5], [X, Y - 8], [X + 9, Y - 5], [X + 14, Y + 2], [X + 6, Y + 6], [X - 7, Y + 6]], { cor: '#b38c69', curva: true, w: 1.5, traco: '#6b4c3a', trem: .3 }); graozinho(t, X - 3, Y - 3, .7, .4); graozinho(t, X + 4, Y - 1, .7, -.5); }), null);
  planta(1, t => COVAS.forEach(([x, y]) => { const [X, Y] = P(x, y); t.linha([[X, Y + 2], [X, Y - 12]], { w: 2.4, cor: '#7f9a5c' }); for (const s of [-1, 1]) t.folha(X, Y - 8, -PI / 2 + s, 14, 6, s < 0 ? '#6f8a57' : '#7f9a5c', { w: 1.3 }); t.folha(X, Y - 11, -PI / 2, 11, 4.6, '#9db872', { w: 1.2, nervura: false }); }), sombras(...COVAS.map(([x, y]) => { const p = P(x, y); return elipse(p[0] + 5, p[1] + 2, 9, 4); })));
  for (const f of [2, 3]) { const k = f === 3 ? 1 : .72; planta(f, t => TRES.forEach(([x, y]) => cafeeiro(t, x, y, f)), sombras(...TRES.map(([x, y]) => sOval(x + .14, y - .07, 28 * k, 11 * k))), f === 3 ? 100 : 60, f === 3 ? 1.6 : 0); }

  // ---------- o que vai no cesto e no paiol ----------
  const item = (nome, d) => fica('colheita/' + nome, [80, 80, 40, 44], d, null, 5);
  const saquinho = (t, cor, marca) => { t.forma([[-13, 14], [-14, -2], [-7, -10], [-9, -17], [9, -17], [7, -10], [14, -2], [13, 14], [0, 17]], { cor, curva: true, w: 2, sombra: [[[4, -22], [20, -18], [20, 20], [2, 20]]], corS: sombra(cor, .55) }); t.linha([[-7, -10], [7, -10]], { w: 3, cor: '#987252' }); marca(); };
  item('cafe', t => { for (const [x, y] of [[-7, 4], [7, 5], [0, -6]]) { t.forma(elipse(x, y, 8, 8), { cor: '#cf3f3a', r: 0, w: 1.9, sombra: [elipse(x + 4, y + 4, 7, 6)], corS: '#a22f30' }); t.mancha(elipse(x - 3, y - 3, 2, 1.6), '#fbd0c4', chapa); } t.folha(1, -11, -.7, 17, 7, '#7f9a5c', { w: 1.3 }); });
  item('farinha', t => saquinho(t, '#fbf5e8', () => { for (const u of [-.4, 0, .4]) t.linha([[0, 11], [u * 14, -2]], { w: 2, cor: '#cf9f45' }); }));
  item('fuba', t => saquinho(t, '#f6d67c', () => t.forma([[-3.6, 9], [-3.8, 1], [0, -4], [3.8, 1], [3.6, 9]], { cor: '#efb93f', curva: true, w: 1.3 })));
  item('acucar', t => { saquinho(t, '#eef3f3', () => t.forma([[-6, 9], [0, 0], [6, 9]], { cor: '#ffffff', curva: true, w: 1.4 })); });
  item('torrado', t => saquinho(t, '#c79a6c', () => graozinho(t, 0, 5, 1.15, .4)));
  item('queijo', t => { t.forma([[-17, 9], [-17, -2], [9, -13], [17, -1], [17, 11]], { cor: '#f4d06f', r: 1.5, w: 2 }); t.forma([[-17, -2], [9, -13], [17, -1]], { cor: '#fbe5a0', r: 1, w: 1.6 }); for (const [x, y, r] of [[-8, 4, 2.6], [4, 6, 3.2], [12, 4, 2]]) t.forma(elipse(x, y, r, r), { cor: '#cf9f45', r: 0, w: 1.1 }); });
  item('geleia', t => pote(t, 0, 15, 1.35, '#cf4a45', '#fbf5e8'));
  item('doce', t => pote(t, 0, 15, 1.35, '#eda23d', '#9bb9c2'));
  item('pao', t => { t.forma(elipse(0, 2, 18, 11, -.25), { cor: '#d9994f', r: 0, w: 2, sombra: [elipse(8, 9, 15, 8)], corS: '#b0733a' }); for (const q of [-9, 0, 9]) t.linha([[q - 2, -4 - q * .25], [q + 3, 3 - q * .25]], { w: 2.4, cor: '#f6dca8' }); });
  item('bolo', t => { t.forma([[-17, 9], [-17, -3], [6, -13], [17, -4], [17, 8], [-2, 16]], { cor: '#eab85c', r: 1.5, w: 2 }); t.forma([[-17, -3], [6, -13], [17, -4], [-2, 4]], { cor: '#c9803f', r: 1, w: 1.7 }); t.linha([[-2, 4], [-2, 16]], { w: 1.6 }); for (const [x, y] of [[4, 7], [10, 3], [-10, 4], [-7, 9]]) t.mancha(elipse(x, y, 1.4, 1.1), '#fbe5a0', chapa); });
})(window);
