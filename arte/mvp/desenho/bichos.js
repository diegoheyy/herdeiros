// Etapa 4: vaca, porco e abelha (modelo 3D, como a galinha) e o que é deles (vetor). Vão em folha à parte
// (`bichos`), que o jogo só baixa quando há bicho. Nomes e cores são provisórios.
(function (g) {
  const { P, COR: C, ZH } = g.CENA; const { sombra, luz, casco, elipse } = g.T; const { M, V } = g.MOD3D; const { LISTA, K, circ, sombras, caixa, tubo, bolha, chapa, capim } = g.MVP; const PI = Math.PI;
  const GIRO = { SE: 0, SO: -PI / 2, NO: PI, NE: PI / 2 }, DIRS = ['SE', 'SO', 'NO', 'NE'];
  const foto = (nome, o, [w, h, ox, oy]) => () => { g.MOD3D.zera(); return { im: g.FOTO.foto([g.FOTO.figura(nome, o)], { W: w * K, H: h * K, ox, oy, k: K }), ox: ox * K, oy: oy * K }; };
  const virado = (f, o) => { const raiz = new THREE.Group(), corpo = new THREE.Group(); f.g.add(raiz); raiz.add(corpo); raiz.rotation.y = GIRO[o.dir]; const g0 = f.g; f.g = corpo; return () => { f.g = g0; }; };
  const olho = (f, x, y, z, fome) => f.bola(x, y, z, .022, .016, fome ? .009 : .03, C.traco, { recebe: false });

  // o.passo: fase do andar; o.come: 0 a 1, cabeça no chão; o.fome: cabeça e orelhas caídas; o.mastiga
  const pernas = (f, o, dx, dy, alto, r, cor, casco_) => { let i = 0; for (const a of [-1, 1]) for (const s of [-1, 1]) { const fase = o.passo === undefined ? null : o.passo + (a * s > 0 ? 0 : PI), x = a * dx + (fase === null ? 0 : Math.sin(fase) * .09), z = fase === null ? 0 : Math.max(0, Math.cos(fase)) * .06, id = 20 + i++; f.vara([a * dx, s * dy, alto], [x, s * dy, z + .08], r, cor, { cap: 1, id }); f.bola(x + .012, s * dy, z + .045, r * 1.12, r * 1.05, .05, casco_, { id }); } };

  M.mvpVaca = (f, o) => { const fim = virado(f, o); const pelo = '#fbf5e8', malha = '#8a6248', rosa = '#eeb9a6'; const quica = o.passo === undefined ? 0 : .02 * Math.abs(Math.sin(o.passo));
    pernas(f, o, .25, .15, .34, .068, pelo, '#6b5a52');
    const z = .46 + quica; f.bola(0, 0, z, .42, .265, .245, pelo, { id: 1 });
    for (const [x, y, c, rx, ry, rz] of [[-.17, .2, .02, .17, .1, .15], [.14, -.21, .06, .13, .08, .12], [-.1, -.1, .18, .15, .12, .08]]) f.bola(x, y, z + c, rx, ry, rz, malha, { id: 1, recebe: false });
    f.bola(-.12, 0, z - .22, .09, .09, .055, rosa, { id: 5 }); f.fita([[-.41, 0, z + .08], [-.49, .02, z - .06], [-.48, .06, z - .2]], .034, pelo); f.bola(-.48, .07, z - .23, .045, .04, .065, malha);
    const come = o.come || 0, fome = o.fome || 0, hx = .46 + come * .08, hz = z + .2 - come * .46 - fome * .17 + (o.mastiga || 0) * .015;
    f.vara([.28, 0, z + .06], [hx - .03, 0, hz], .125, pelo, { cap: 1, id: 1 });
    f.bola(hx, 0, hz, .15, .165, .145, pelo, { id: 2 }); f.bola(hx - .01, -.09, hz + .05, .09, .09, .09, malha, { id: 2, recebe: false }); f.bola(hx + .12, 0, hz - .065 - (o.mastiga || 0) * .012, .1, .135, .085, rosa, { id: 3 });
    for (const s of [-1, 1]) { olho(f, hx + .14, s * .085, hz + .035, fome); f.bola(hx + .215, s * .055, hz - .045, .012, .02, .016, '#b57456', { recebe: false }); f.bola(hx - .06, s * .2, hz + .04 - fome * .07, .04, .09, .035, malha, { id: 4, rot: [s * (.25 + fome * .5), 0, 0] }); f.vara([hx - .02, s * .085, hz + .12], [hx, s * .14, hz + .21 - fome * .03], .026, '#dfc29a', { r2: .012, cap: 1 }); }
    fim(); };

  M.mvpPorco = (f, o) => { const fim = virado(f, o); const pele = '#f0bcab', escuro = '#e29f90'; const quica = o.passo === undefined ? 0 : .018 * Math.abs(Math.sin(o.passo));
    pernas(f, o, .18, .14, .2, .062, pele, '#a87560');
    const z = .3 + quica; f.bola(0, 0, z, .34, .25, .23, pele, { id: 1 });
    f.fita([[-.33, 0, z + .06], [-.4, .03, z + .1], [-.41, -.02, z + .15], [-.37, -.01, z + .13]], .026, escuro);
    const come = o.come || 0, fome = o.fome || 0, hx = .31 + come * .06, hz = z + .1 - come * .2 - fome * .1 + (o.mastiga || 0) * .012;
    f.bola(hx, 0, hz, .185, .19, .175, pele, { id: 2 }); f.bola(hx + .17, 0, hz - .035, .06, .095, .075, escuro, { id: 3 });
    for (const s of [-1, 1]) { olho(f, hx + .165, s * .085, hz + .05, fome); f.bola(hx + .232, s * .033, hz - .035, .008, .016, .024, '#8a5548', { recebe: false }); f.bola(hx - .01 + fome * .02, s * .13, hz + .165 - fome * .06, .035, .075, .085 - fome * .025, escuro, { id: 4, rot: [s * (.45 + fome * .75), 0, 0] }); }
    fim(); };

  // o.asa: asas em cima ou abertas
  M.mvpAbelha = (f, o) => { const fim = virado(f, o); const z = .55 + (o.sobe || 0);
    f.bola(0, 0, z, .14, .105, .1, '#efc65f', { id: 1 }); for (const x of [-.055, .03]) f.bola(x, 0, z, .028, .11, .104, '#5d4c47', { id: 1, recebe: false }); f.bola(.135, 0, z + .01, .07, .075, .072, '#5d4c47', { id: 2 });
    for (const s of [-1, 1]) { f.bola(.19, s * .035, z + .03, .014, .014, .018, '#fbf5e8', { recebe: false }); f.bola(-.02, s * (.09 + (o.asa ? .03 : 0)), z + (o.asa ? .09 : .15), .055, o.asa ? .09 : .05, o.asa ? .025 : .08, '#e3eeee', { id: 3, recebe: false }); }
    fim(); };

  function movel(nome, modelo, area, POSES, sombraDe) { const quadros = [], sequencias = {}; for (const [n, { q, ordem, ...r }] of Object.entries(POSES)) { const dir = {}; for (const d of DIRS) { const l = q.map((o) => quadros.push({ foto: foto(modelo, { ...o, dir: d }, area) }) - 1); dir[d] = ordem ? ordem.map((i) => l[i]) : l; } sequencias[n] = { ...r, dir }; } LISTA[nome] = { modo: 'movel', depois: true, bichos: true, novo: true, quadros, sequencias, area, s: sombraDe }; }
  const andar = [0, 1, 2, 3].map((i) => ({ passo: PI / 4 + i * PI / 2 }));
  const POSES = {
    parada: { msPorQuadro: 800, q: [{}, { mastiga: 1 }] },
    andando: { msPorQuadro: 170, q: andar },
    comendo: { msPorQuadro: 200, q: [{ come: .7 }, { come: 1 }, { come: 1, mastiga: 1 }], ordem: [0, 1, 2, 1, 2, 0] },
    comFome: { msPorQuadro: 900, q: [{ fome: 1 }, { fome: 1, mastiga: 1 }], ordem: [0, 0, 1] },
  };
  movel('movel/vaca', 'mvpVaca', [220, 200, 110, 138], POSES, sombras(casco([...circ(-.1, 0, .28), ...circ(.3, -.12, .2)])));
  movel('movel/porco', 'mvpPorco', [190, 160, 95, 108], POSES, sombras(casco([...circ(-.06, 0, .23), ...circ(.22, -.08, .17)])));
  movel('movel/abelha', 'mvpAbelha', [90, 110, 45, 88], { parada: { msPorQuadro: 90, q: [{}, { asa: 1, sobe: .012 }] } }, sombras(circ(.28, -.12, .07)));

  // ---------- o que fica no lugar ----------
  const fica = (nome, area, d, s, semente = 11) => { LISTA[nome] = { modo: 'parada', depois: true, bichos: true, novo: true, area, quadros: [{ semente, d }], ...(s ? { s } : {}) }; };
  const cx = (t, x, y, z, dx, dy, dz, cor, o) => caixa(t, x, y, z, dx, dy, dz, cor, o);
  const sBloco = (x, y, dx, dy, h) => sombras(casco([P(x, y), P(x + dx, y), P(x + dx, y + dy), P(x, y + dy), P(x + h * .72, y - h * .34), P(x + dx + h * .72, y - h * .34), P(x + dx + h * .72, y + dy - h * .34)]));
  /** Abrigo aberto de duas águas, com palha no chão. */
  function abrigo(t, telha) { t.mancha(bolha(t.r, ...P(0, 0), 120, 56, 12, .1), '#ddcb9c', { trem: .4 });
    for (const [x, y] of [[-.8, -.55], [.8, -.55]]) cx(t, x - .05, y - .05, 0, .1, .1, .82, '#c8a076');
    cx(t, -.82, -.6, 0, 1.64, .06, .46, '#dfc29a');
    for (const [x, y] of [[-.8, .5], [.8, .5]]) cx(t, x - .05, y - .05, 0, .1, .1, .7, '#c8a076');
    const a = [P(-.95, -.72, .86), P(.95, -.72, .86), P(.95, .02, 1.14), P(-.95, .02, 1.14)], b = [P(-.95, .02, 1.14), P(.95, .02, 1.14), P(.95, .68, .72), P(-.95, .68, .72)];
    t.forma(a, { cor: sombra(telha), r: 1.5, w: 2.2 }); t.forma(b, { cor: telha, r: 1.5, w: 2.2 }); for (let i = 1; i < 8; i++) { const u = i / 8, x = -.95 + 1.9 * u; t.linha([P(x, .02, 1.14), P(x, .68, .72)], { w: 1.4 }); } t.linha([P(-.95, .02, 1.14), P(.95, .02, 1.14)], { w: 4 }); }
  fica('cenario/abrigoCurral', [320, 260, 160, 180], (t) => abrigo(t, '#dba283'), sBloco(-.85, -.65, 1.7, 1.2, .7));
  fica('cenario/abrigoChiqueiro', [320, 260, 160, 180], (t) => abrigo(t, '#9bb9c2'), sBloco(-.85, -.65, 1.7, 1.2, .7));
  fica('cenario/lama', [240, 140, 120, 70], (t) => { const p = P(0, 0); t.forma(bolha(t.r, p[0], p[1], 92, 42, 12, .16), { cor: '#a98463', curva: true, w: 2 }); t.mancha(bolha(t.r, p[0] - 8, p[1] - 3, 55, 22, 10, .2), '#8a6a4e', { trem: .3 }); for (const [x, y] of [[20, 8], [-34, 6], [2, -12]]) t.linha(elipse(p[0] + x, p[1] + y, 11, 4.5, 0, PI, 2 * PI), { w: 1.4, cor: '#c8a889' }); });
  for (const cheio of [false, true]) fica('cenario/' + (cheio ? 'cochoCheio' : 'cocho'), [150, 110, 75, 70], (t) => { cx(t, -.34, -.13, 0, .68, .26, .17, '#c8a076'); t.forma([P(-.29, -.08, .17), P(.29, -.08, .17), P(.29, .08, .17), P(-.29, .08, .17)], { cor: '#7d5c44', r: 0, w: 1.4 }); if (cheio) for (let i = 0; i < 9; i++) { const q = P(-.24 + i * .06, (i % 3 - 1) * .045, .19); t.forma(elipse(q[0], q[1], 8, 6), { cor: i % 3 ? '#efc65f' : '#b8c981', r: 0, w: 1.3 }); } }, sBloco(-.34, -.13, .68, .26, .17));
  fica('cenario/colmeia', [130, 140, 65, 100], (t) => { for (const [x, y] of [[-.2, -.18], [.16, -.18], [-.2, .14], [.16, .14]]) cx(t, x, y, 0, .05, .05, .12, '#987252'); cx(t, -.23, -.21, .12, .46, .42, .2, '#efc65f'); cx(t, -.23, -.21, .32, .46, .42, .18, '#f3e5c9'); cx(t, -.27, -.25, .5, .54, .5, .08, '#dba283'); t.forma([P(-.08, .21, .17), P(.08, .21, .17), P(.08, .21, .22), P(-.08, .21, .22)], { cor: '#5d4c47', r: 1, w: 1.4 }); }, sBloco(-.25, -.23, .5, .46, .55));
  fica('cenario/esterqueira', [240, 180, 120, 110], (t) => { t.mancha(bolha(t.r, ...P(0, 0), 84, 40, 11, .12), '#cdb38a', { trem: .3 }); cx(t, -.55, -.4, 0, 1.1, .1, .34, '#c8a076'); cx(t, -.55, -.3, 0, .1, .6, .34, '#c8a076'); const p = P(0, 0); t.forma([[p[0] - 50, p[1] + 4], [p[0] - 34, p[1] - 22], [p[0] - 4, p[1] - 40], [p[0] + 30, p[1] - 24], [p[0] + 50, p[1] + 2], [p[0] + 24, p[1] + 20], [p[0] - 24, p[1] + 20]], { cor: '#7d5c44', curva: true, w: 2.2 }); for (const [x, y] of [[-20, -8], [4, -24], [22, -4], [-4, 6]]) t.linha([[p[0] + x - 6, p[1] + y + 2], [p[0] + x, p[1] + y - 3], [p[0] + x + 7, p[1] + y]], { curva: true, w: 1.4, cor: '#c8a076' }); capim(t, p[0] + 2, p[1] - 38, .55, C.folhaClara); cx(t, .45, -.3, 0, .1, .6, .34, '#c8a076'); }, sBloco(-.55, -.4, 1.1, .8, .34));
  fica('cenario/alojamento', [360, 320, 180, 235], (t) => { cx(t, -.75, -.5, 0, 1.5, 1, .78, '#f3e5c9'); const porta = (x) => t.forma([P(x, .5, 0), P(x + .26, .5, 0), P(x + .26, .5, .5), P(x, .5, .5)], { cor: '#987252', r: 1.5, w: 2 }); porta(-.56); porta(.3); t.forma([P(-.14, .5, .28), P(.14, .5, .28), P(.14, .5, .54), P(-.14, .5, .54)], { cor: '#9bb9c2', r: 1.5, w: 2 }); t.linha([P(0, .5, .28), P(0, .5, .54)], { w: 1.4 }); t.forma([P(.75, .2, .3), P(.75, -.2, .3), P(.75, -.2, .58), P(.75, .2, .58)], { cor: '#7c9fab', r: 1.5, w: 2 });
    t.forma([P(.75, .5, .78), P(.75, -.5, .78), P(.75, 0, 1.22)], { cor: '#e8d8ba', r: 1, w: 2 }); t.forma([P(-.85, -.62, .72), P(.85, -.62, .72), P(.85, 0, 1.24), P(-.85, 0, 1.24)], { cor: sombra('#9bb9c2'), r: 1.5, w: 2.2 }); t.forma([P(-.85, 0, 1.24), P(.85, 0, 1.24), P(.85, .64, .7), P(-.85, .64, .7)], { cor: '#9bb9c2', r: 1.5, w: 2.2 }); for (let i = 1; i < 8; i++) { const x = -.85 + 1.7 * i / 8; t.linha([P(x, 0, 1.24), P(x, .64, .7)], { w: 1.3 }); } cx(t, -.45, -.12, 1.1, .14, .14, .3, '#cf6f5c'); }, sBloco(-.8, -.55, 1.6, 1.1, 1));
  // terra adubada: véu escuro por cima do canteiro, com grãos claros de adubo
  fica('terra/adubado', [160, 100, 80, 50], (t) => { t.c.save(); t.c.globalAlpha = .62; t.mancha([P(-.47, -.47), P(.47, -.47), P(.47, .47), P(-.47, .47)], '#54392b', { r: 8 }); t.c.restore(); for (let i = 0; i < 16; i++) { const q = P(t.r() * .8 - .4, t.r() * .8 - .4); t.mancha(elipse(q[0], q[1], 2.6, 1.8), i % 3 ? '#c8a076' : '#b8c981', { curva: false, r: 0 }); } });

  // ---------- o que vai no cesto ----------
  const colheita = (n, d) => fica('colheita/' + n, [80, 80, 40, 44], d, null, 5);
  colheita('leite', (t) => { t.forma([[-7, -18], [7, -18], [7, -11], [12, -5], [12, 14], [-12, 14], [-12, -5], [-7, -11]], { cor: '#fbf5e8', r: 3, w: 2, sombra: [[[5, -20], [16, -20], [16, 18], [5, 18]]], curvaS: false }); t.forma([[-7.5, -19], [7.5, -19], [7.5, -13], [-7.5, -13]], { cor: '#9bb9c2', r: 1.5, w: 1.6 }); t.forma([[-12, -1], [12, -1], [12, 8], [-12, 8]], { cor: '#c3d6da', r: 0, w: 1.3 }); });
  colheita('trufa', (t) => { t.forma(bolha(t.r, 0, 1, 14, 12, 10, .14), { cor: '#86624a', curva: true, w: 2, sombra: [elipse(8, 7, 11, 9)] }); for (const [x, y] of [[-6, -3], [3, -6], [5, 4], [-3, 6], [-9, 3]]) t.mancha(elipse(x, y, 2, 1.6), '#b39178', { curva: false, r: 0 }); });
  colheita('mel', (t) => { t.forma([[-10, -10], [10, -10], [14, -2], [13, 9], [6, 14], [-6, 14], [-13, 9], [-14, -2]], { cor: '#eda23d', curva: true, w: 2, sombra: [[[5, -14], [18, -14], [18, 18], [5, 18]]], curvaS: false }); t.forma([[-11, -16], [11, -16], [11, -10], [-11, -10]], { cor: '#dfc29a', r: 1.5, w: 1.6 }); t.forma([[-7, -2], [7, -2], [7, 7], [-7, 7]], { cor: '#fbf1da', r: 2, w: 1.3 }); });
})(window);
