// Etapa 5: trator, carreta, estrada do jogador, pomar e os abrigos e a esterqueira maiores.
// Vai em folha à parte (grupo `campo`), que o jogo só baixa quando a fazenda usa. Nomes provisórios.
(function (g) {
  const { P, COR: C, SOMBRA, rng } = g.CENA; const { sombra, luz, casco, elipse, varia } = g.T; const { M, V } = g.MOD3D; const { LISTA, K, circ, sombras, sOval, bolha, chapa, capim, em } = g.MVP; const PI = Math.PI;
  const GIRO = { SE: 0, SO: -PI / 2, NO: PI, NE: PI / 2 }, DIRS = ['SE', 'SO', 'NO', 'NE'];
  const gira = (x, y, giro) => [x * Math.cos(giro) + y * Math.sin(giro), -x * Math.sin(giro) + y * Math.cos(giro)];
  const daqui = o => ({ depois: true, grupo: 'campo', novo: true, ...o });

  // ---------- os dois veículos ----------
  // L e w: o chão que ocupam. rodas: [a, R] de cada eixo (os dois lados). blocos: o que faz sombra.
  const TRATOR = { L: 2.3, w: 1.25, rodas: [[.55, .46], [1.95, .27]], blocos: [[.1, 2.25, .05, 1.2, .1, .8], [.35, .9, .25, 1, .8, 1.5]] };
  const CARRETA = { L: 4.75, w: 1.36, rodas: [[.45, .33], [1.2, .33], [3.05, .33], [4.3, .33]], blocos: [[0, 4.75, 0, 1.36, .05, 1.2], [3.55, 4.68, .05, 1.31, .7, 1.95]] };

  function roda(f, a, b, R, R0, w, passo, cubo) { const deita = m => { m.rotation.x = PI / 2; return m; }, s = b > w / 2 ? 1 : -1, k = R / .3;
    deita(f.cil(a, b, 0, R, R > .4 ? .26 : .2, C.pneu)).position.copy(V(a, b, R)); deita(f.cil(a, b, 0, .18 * k, .02, cubo)).position.copy(V(a, b + s * (R > .4 ? .14 : .11), R)); deita(f.cil(a, b, 0, .065 * k, .03, C.cinza)).position.copy(V(a, b + s * (R > .4 ? .155 : .125), R));
    if (passo !== undefined) for (let i = 0; i < 5; i++) { const u = -passo + i * PI * .4, em1 = (r, d) => V(a + Math.cos(u) * r * k, b + s * d, R + Math.sin(u) * r * k), d = R > .4 ? .03 : 0;
      const furo = f.p(new THREE.BoxGeometry(.075 * k, .05, .014), '#8a7a70', { liso: 1, sombra: false }); furo.position.copy(em1(.122, .122 + d)); furo.rotation.z = u;
      const risco = f.p(new THREE.BoxGeometry(.075 * k, .022, .014), '#a5a2a8', { liso: 1, sombra: false }); risco.position.copy(em1(.243, .105 + d)); risco.rotation.z = u; } }
  /** O ajudante sentado, com as mãos para a frente. (x, y, z) é o assento. */
  function motorista(f, x, y, z) { const g0 = f.g, s = new THREE.Group(); g0.add(s); s.position.copy(V(x, y, z - .28)); f.g = s; M.mvpAjudante(f, { roupa: 0, dir: 'SE', dirige: true, d: [.3, -.14, .2], e: [.3, .14, .2] }); f.g = g0; }
  function virado(f, o, L, w) { const s0 = f.g, s = new THREE.Group(), q = new THREE.Group(); s0.add(s); s.add(q); s.rotation.y = GIRO[o.dir]; q.position.copy(V(-L / 2, -w / 2, 0)); f.g = q; return () => { f.g = s0; }; }

  M.mvpTrator = (f, o) => { const { L, w } = TRATOR, verde = '#7fa05f', cl = luz(verde, .35), esc = sombra(verde, .55), fim = virado(f, o, L, w);
    for (const [a, R] of TRATOR.rodas) for (const b of (R > .4 ? [.06, w - .06] : [.2, w - .2])) roda(f, a, b, R, R, w, o.passo, '#efc65f');
    f.caixa(.3, .22, .36, 1.75, w - .44, .18, '#5d4a44');
    // capô comprido na frente, com grade e faróis
    f.perfil([[1.12, .5], [1.12, 1.0], [2.12, .92], [2.24, .82], [2.24, .5]], .34, w - .34, verde, { b: .04 });
    f.caixa(2.22, .42, .55, .03, w - .84, .26, '#6d6a70'); for (const z of [.6, .67, .74]) f.caixa(2.25, .45, z, .008, w - .9, .02, '#e2dcca', { sombra: false });
    for (const b of [.4, w - .4]) f.bola(2.21, b, .86, .04, .055, .055, '#fdf0bf');
    f.vara([1.62, .42, .95], [1.62, .42, 1.55], .045, C.cinza); f.vara([1.62, .42, 1.55], [1.56, .42, 1.62], .05, '#5d4a44');
    // plataforma, para-lamas grandes, assento e volante
    f.caixa(.2, .24, .5, .95, w - .48, .08, esc);
    for (const b of [-.04, w - .22]) { f.caixa(.2, b, .96, .72, .26, .07, cl); f.caixa(.14, b, .72, .1, .26, .3, verde); f.caixa(.88, b, .72, .1, .26, .3, verde); }
    f.caixa(.3, w / 2 - .2, .58, .34, .4, .14, '#5d4a44'); f.caixa(.24, w / 2 - .2, .7, .08, .4, .38, '#5d4a44');
    motorista(f, .48, w / 2, .72);
    f.vara([1.1, w / 2, .9], [.9, w / 2, 1.04], .025, C.cinza); f.p(new THREE.TorusGeometry(.14, .024, 8, 18), '#5d4a44').position.copy(V(.88, w / 2, 1.05));
    // santantônio e a grade atrás
    for (const b of [.12, w - .12]) f.vara([.16, b, .9], [.12, b, 1.62], .03, C.creme); f.vara([.12, .12, 1.62], [.12, w - .12, 1.62], .03, C.creme);
    f.caixa(-.22, .06, .28, .2, w - .12, .1, '#cf6f5c'); for (const b of [.1, .34, .58, .82, 1.06]) f.caixa(-.18, b, .04, .1, .06, .26, C.cinza); f.vara([0, w / 2, .36], [.3, w / 2, .46], .035, C.cinza);
    fim(); };

  M.mvpCarreta = (f, o) => { const { L, w } = CARRETA, am = '#e9b95a', cl = luz(am, .4), m = '#c8a076', me = '#987252', fim = virado(f, o, L, w);
    for (const [a, R] of CARRETA.rodas) for (const b of [.07, w - .07]) roda(f, a, b, R, R, w, o.passo, '#efe4cd');
    // o reboque: chassi, piso, grades e carga
    f.caixa(.02, .16, .4, 3.3, w - .32, .2, '#5d4a44'); f.caixa(.02, 0, .68, 3.3, w, .1, me); f.caixa(.07, .07, .78, 3.2, w - .14, .02, C.madeira);
    for (const z of [.86, 1.08]) { for (const y of [0, w - .05]) f.caixa(.04, y, z, 3.26, .05, .15, m); for (const x of [.02, 3.27]) f.caixa(x, .03, z, .05, w - .06, .15, m); }
    for (let i = 0; i < 6; i++) for (const y of [-.015, w - .045]) f.caixa(.04 + i * .638, y, .7, .08, .06, .6, me);
    for (const b of [.06, w - .18]) f.caixa(-.02, b, .46, .03, .12, .12, C.vermelho); f.caixa(-.06, -.02, .34, .09, w + .04, .1, '#ddd8cc');
    if (!o.vazia) { const caixote = (x, y, z) => { f.caixa(x, y, z, .5, .52, .36, '#dfc29a'); f.caixa(x - .008, y - .008, z + .15, .516, .536, .04, me); f.caixa(x - .008, y - .008, z + .34, .516, .536, .04, me); };
      for (let i = 0; i < 5; i++) for (const y of [.13, .71]) caixote(.14 + i * .6, y, .8); for (const [x, y] of [[.3, .2], [.95, .62], [1.6, .2], [2.25, .66]]) caixote(x, y, 1.18);
      for (const [a, b] of [[.55, .46], [1.2, .9], [1.85, .46], [2.5, .92], [2.75, .42]]) for (const [u, v] of [[0, 0], [.14, .08], [-.05, .15]]) f.bola(a + u, b + v, 1.6, .1, .1, .09, a > 1.5 ? '#eda23d' : C.folhaClara); }
    // o cavalo: cabine reta, com a janela aberta e o ajudante nela
    f.caixa(3.3, .16, .4, 1.3, w - .32, .2, '#5d4a44'); f.cil(3.45, w / 2, .6, .2, .08, C.cinza);
    const x0 = 3.6, x1 = 4.68;
    f.perfil([[x0, .5], [x0, 1.98], [x1 - .12, 1.98], [x1, 1.82], [x1, .5]], 0, w, am, { b: .04 });
    f.caixa(x0 - .02, -.02, 1.96, x1 - x0 - .06, w + .04, .1, C.creme); f.caixa(x0 + .1, .1, 2.05, x1 - x0 - .34, w - .2, .06, luz(C.creme, .5)); f.caixa(x0 - .02, -.015, 1.2, x1 - x0 + .04, w + .03, .07, C.creme);
    for (const y of [.09, w / 2 + .04]) f.caixa(x1, y, 1.36, .012, w / 2 - .13, .44, '#a8c0c8'); f.caixa(x1 + .012, .2, 1.36, .004, .12, .44, '#d5e2df', { sombra: false });
    f.caixa(x1, .3, .66, .025, w - .6, .42, '#6d6a70'); for (const z of [.72, .82, .92, 1.0]) f.caixa(x1 + .025, .34, z, .008, w - .68, .03, '#e2dcca', { sombra: false });
    for (const b of [.16, w - .16]) f.bola(x1 + .02, b, .8, .05, .11, .11, '#fdf0bf');
    f.caixa(x1 - .02, -.04, .36, .14, w + .08, .18, '#ddd8cc');
    for (const s of [0, 1]) { const y = s ? w : 0, fora = s ? 1 : -1, face = s ? w : -.012;
      f.caixa(x0 + .2, face, 1.34, .66, .012, .48, '#5d5158');
      // a cabeça dele na janela, de chapéu
      const hy = y + fora * .03, hx = x0 + .55; f.bola(hx, hy, 1.5, .15, .09, .15, '#fbc6b1', { id: 21 }); f.bola(hx, hy, 1.65, .25, .15, .035, '#e9c873', { id: 22 }); f.bola(hx - .01, hy, 1.69, .14, .1, .1, '#e9c873', { id: 22 }); f.bola(hx + .14, hy + fora * .03, 1.52, .016, .016, .026, C.traco, { recebe: false });
      f.caixa(x0 + .16, y - (s ? 0 : .02), 1.26, .74, .02, .09, am);
      for (const a of [x0 + .12, x0 + .98]) f.caixa(a, y - .006, .62, .014, .012, .66, sombra(am, 1.6), { sombra: false });
      f.caixa(x0 + .22, y - (s ? 0 : .02), 1.06, .16, .02, .035, C.cinza);
      f.p(new THREE.TorusGeometry(.4, .055, 8, 20, PI), cl).position.copy(V(CARRETA.rodas[3][0], y, .33));
      f.vara([x1 - .06, y, 1.68], [x1 + .02, y + fora * .14, 1.66], .016, C.cinza); f.caixa(x1 - .02, y + fora * .14 - .04, 1.38, .05, .08, .32, C.cinza); }
    f.vara([x0 - .09, .1, .5], [x0 - .09, .1, 2.2], .055, C.cinza);
    fim(); };

  const foto = (nome, o, [wd, h, ox, oy]) => () => { g.MOD3D.zera(); return { im: g.FOTO.foto([g.FOTO.figura(nome, o)], { W: wd * K, H: h * K, ox, oy, k: K }), ox: ox * K, oy: oy * K }; };
  const sombraDoVeiculo = (d, { L, w, blocos }) => sombras(...blocos.map(([a0, a1, b0, b1, z0, z1]) => casco([z0, z1].flatMap(z => [a0, a1].flatMap(a => [b0, b1].map(b => { const [x, y] = gira(a - L / 2, b - w / 2, GIRO[d]); return P(x + z * SOMBRA[0], y + z * SOMBRA[1]); }))))));
  /** Parado é a foto; andando, a mesma um pouco mais alta ou mais baixa, com as rodas que se veem girando por cima. */
  function veiculo(nome, modelo, medidas, area, comCarga) {
    const { L, w, rodas } = medidas, NP = 4, SOBE = [0, .6, 1.2, .6];
    const cargas = comCarga ? [{ parada: 'parada', andando: 'andando', o: {} }, { parada: 'paradaVazia', andando: 'andandoVazia', o: { vazia: true } }] : [{ parada: 'parada', andando: 'andando', o: {} }];
    const quadros = [], sequencias = {};
    for (const c of cargas) { const parada = {}, andando = {};
      for (const d of DIRS) { const base = quadros.push({ foto: foto(modelo, { dir: d, ...c.o }, area), s: sombraDoVeiculo(d, medidas) }) - 1; parada[d] = [base];
        const giradas = i => () => { const { im, ox, oy } = foto(modelo, { dir: d, ...c.o, passo: i / NP * PI * .4 }, area)(), giro = GIRO[d], lado = d === 'SE' || d === 'NE' ? 1 : -1;
          return rodas.map(([a, R]) => { const b = lado * (w / 2 - .07 + .13), aro = Array.from({ length: 40 }, (_, k) => { const u = k / 40 * 2 * PI, [x, y] = gira(a - L / 2 + Math.cos(u) * (R - .015), b, giro), p = P(x, y, R + Math.sin(u) * (R - .015)); return [p[0] * K + ox, p[1] * K + oy]; });
            const t = g.MVP.tela(im.width, im.height), x = t.getContext('2d', { willReadFrequently: true }); x.beginPath(); aro.forEach(p => x.lineTo(...p)); x.closePath(); x.clip(); x.drawImage(im, 0, 0); const r = g.MVP.apara(t); return { im: r.im, apoio: { x: ox - r.x, y: oy - r.y } }; }); };
        andando[d] = Array.from({ length: NP }, (_, n) => { let r = null; const g1 = giradas(n); return quadros.push({ base, sobe: SOBE[n], sobre: () => r ||= g1() }) - 1; }); }
      sequencias[c.parada] = { msPorQuadro: 1000, dir: parada }; sequencias[c.andando] = { msPorQuadro: 90, dir: andando }; }
    LISTA[nome] = daqui({ modo: 'movel', area, quadros, sequencias });
  }
  veiculo('movel/trator', 'mvpTrator', TRATOR, [380, 360, 190, 225], false);
  veiculo('movel/carreta', 'mvpCarreta', CARRETA, [760, 700, 380, 420], true);

  // ---------- a estrada do jogador: um quadrado de largura, na cor da que já existe ----------
  // 16 quadros: o número é a soma de para onde continua: 1 = +x, 2 = +y, 4 = -x, 8 = -y.
  const U = (u, v) => P(u - .5, v - .5);
  const LADOS = [[1, .5], [.5, 1], [0, .5], [.5, 0]];
  function trilha(t, n) {
    const r = rng(n * 131 + 7), com = [0, 1, 2, 3].filter(i => n & (1 << i));
    // o chão: cheio até a beira nos lados que continuam, e um pouco recolhido (com a grama de baixo) nos outros
    const M0 = .09, lim = i => (n & (1 << i)) ? -.035 : M0, [a1, b1, a0, b0] = [1 - lim(0), 1 - lim(1), lim(2), lim(3)];
    const passos = (p, q) => Array.from({ length: 9 }, (_, i) => { const k = i / 9, j = (r() - .5) * .03; return U(p[0] + (q[0] - p[0]) * k + (p[0] === q[0] ? j : 0), p[1] + (q[1] - p[1]) * k + (p[1] === q[1] ? j : 0)); });
    t.forma([...passos([a0, b0], [a1, b0]), ...passos([a1, b0], [a1, b1]), ...passos([a1, b1], [a0, b1]), ...passos([a0, b1], [a0, b0])], { cor: C.estrada, curva: true, r: 0, w: 0, trem: 0 });
    for (const i of [0, 1, 2, 3]) if (!(n & (1 << i))) { const l = [[[1 - M0, b0], [1 - M0, b1]], [[a0, 1 - M0], [a1, 1 - M0]], [[M0, b0], [M0, b1]], [[a0, M0], [a1, M0]]][i]; t.linha([U(...l[0]), U((l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2), U(...l[1])], { curva: true, w: 1.6, cor: '#b29a72' }); }
    // as duas marcas de roda, claras, de cada lado que continua até o meio (na curva, em volta do canto)
    const risco = pts => t.linha(pts.map(p => U(...p)), { curva: true, w: 9, cor: '#e8d6b3', trem: .4 });
    const fora = .035;
    if (com.length === 2 && (com[1] - com[0]) % 2 === 1) { const [i, j] = com, c = [LADOS[i][0] + LADOS[j][0] - .5, LADOS[i][1] + LADOS[j][1] - .5];
      for (const raio of [.3, .68]) { const de = Math.atan2(LADOS[i][1] - c[1], LADOS[i][0] - c[0]), ate = Math.atan2(LADOS[j][1] - c[1], LADOS[j][0] - c[0]); let d = ate - de; if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI;
        risco(Array.from({ length: 9 }, (_, k) => [c[0] + Math.cos(de + d * k / 8) * raio, c[1] + Math.sin(de + d * k / 8) * raio])); } }
    else if (com.length === 2) for (const s of [.31, .69]) risco(com[0] === 0 ? [[-fora, s], [.5, s + .012], [1 + fora, s]] : [[s, -fora], [s + .012, .5], [s, 1 + fora]]);
    else for (const i of com) for (const s of [.31, .69]) { const [x, y] = LADOS[i], dx = x - .5, dy = y - .5; risco([[x + dx * .07 + (dy ? s - .5 : 0), y + dy * .07 + (dx ? s - .5 : 0)], [.5 + dx * .3 + (dy ? s - .5 : 0), .5 + dy * .3 + (dx ? s - .5 : 0)]]); }
    if (!com.length) for (const s of [.34, .66]) risco([[.25, s], [.75, s]]);
    const p = U(.4 + r() * .2, .45 + r() * .1); t.forma(bolha(r, p[0], p[1], 4, 2.6, 7, .12), { cor: '#ddd2bd', curva: true, w: 1.1, traco: '#a48b68', trem: .2 });
  }
  LISTA['terra/trilha'] = daqui({ modo: 'variada', area: [300, 180, 150, 90], quadros: Array.from({ length: 16 }, (_, n) => ({ semente: 140 + n, d: t => trilha(t, n) })) });

  // ---------- pomar: 2 x 2 quadrados, em quatro fases ----------
  const fica = (nome, area, d, s, semente = 17) => { LISTA[nome] = daqui({ modo: 'parada', area, quadros: [{ semente, d }], ...(s ? { s } : {}) }); };
  const AREA = [360, 380, 180, 280];
  const covinha = (t, rx) => t.mancha(bolha(t.r, 0, 0, rx, rx * .46, 11, .12), '#b38c69', { trem: .3 });
  function copa(t, cx, cy, r, tom) { const bolas = [[0, 0, 1], [-.72, .2, .68], [.72, .18, .7], [-.4, -.5, .66], [.42, -.52, .64], [0, .42, .7]]; t.uniao(bolas.map(([x, y, k]) => bolha(t.r, cx + x * r, cy + y * r, r * k, r * k * .82, 11, .08)), { cor: tom, r: 0, w: 2.4, trem: .3 }); t.mancha(bolha(t.r, cx + r * .4, cy + r * .42, r * .72, r * .42, 9, .14), sombra(tom, .6), { trem: .3 }); for (let i = 0; i < 26; i++) { const u = t.r() * 2 * PI, q = Math.sqrt(t.r()) * r * 1.05; t.folha(cx + Math.cos(u) * q, cy + Math.sin(u) * q * .7, u, r * .2, r * .09, varia(luz(tom, i % 2 ? .25 : .05), t.r, 8), { w: 1, nervura: false }); } }
  const bolinha = (t, x, y, raio, cor) => { t.forma(elipse(x, y, raio, raio), { cor, r: 0, w: 1.4, trem: .2 }); t.mancha(elipse(x - raio * .35, y - raio * .35, raio * .28, raio * .26), luz(cor, .65), chapa); };
  const flor = (t, x, y) => { for (let i = 0; i < 5; i++) { const q = i / 5 * 2 * PI; t.forma(elipse(x + Math.cos(q) * 3.4, y + Math.sin(q) * 3, 2.8, 2.5), { cor: '#fbf5e8', r: 0, w: .9 }); } t.forma(elipse(x, y, 1.8, 1.8), { cor: C.milho, r: 0, w: .7 }); };
  const tronco = (t, h, w) => t.forma([[-w, 2], [-w * .6, -h * .5], [-w * .8, -h], [w * .8, -h], [w * .6, -h * .5], [w * 1.1, 2], [0, 5]], { cor: '#a98468', r: 2, w: 2.2, sombra: [[[w * .1, -h - 5], [w * 2, -h - 5], [w * 2, 8], [w * .1, 8]]], curvaS: false });
  const VERDE = '#7f9d5a';
  function laranjeira(t, fase) {
    covinha(t, [34, 40, 48, 48][fase]);
    if (fase === 0) { t.linha([[0, 0], [1, -30]], { w: 3.4, cor: '#7f9a5c' }); for (const u of [-1, -.2, .9]) t.folha(1, -24 - u * 4, -PI / 2 + u * 1.2, 18, 7, '#9db872', { w: 1.3 }); t.linha([[13, 4], [13, -34]], { w: 3, cor: '#987252' }); return; }
    if (fase === 1) { tronco(t, 44, 6); copa(t, 0, -66, 30, '#93ae68'); return; }
    tronco(t, 66, 11); copa(t, 0, -112, 62, VERDE);
    const onde = [[-48, -112], [-22, -146], [16, -138], [46, -118], [-28, -100], [6, -108], [30, -86], [-4, -80], [-52, -86], [22, -164]];
    for (const [x, y] of onde) if (fase === 2) flor(t, x, y); else bolinha(t, x, y, 9, '#eda23d');
  }
  function bananeira(t, fase) {
    covinha(t, [34, 42, 52, 52][fase]);
    const pe = (x, y, h, k, cacho) => { t.forma([[x - 8 * k, y], [x - 5 * k, y - h], [x + 5 * k, y - h], [x + 8 * k, y], [x, y + 4]], { cor: '#a9b56c', r: 2, w: 2, sombra: [[[x + 1, y - h - 5], [x + 14, y - h - 5], [x + 14, y + 8], [x + 1, y + 8]]], curvaS: false });
      for (const [u, l, c] of [[-1.5, 66, '#86a266'], [1.45, 68, '#7f9d5a'], [-.75, 62, '#9db872'], [.7, 60, '#86a266'], [-.1, 52, '#b8c981']]) t.folha(x, y - h + 4, -PI / 2 + u, l * k, 17 * k, varia(c, t.r, 7), { k: u * .3, cai: Math.abs(u) * .26, w: 1.6 });
      if (cacho) { t.linha([[x, y - h + 4], [x + 16, y - h + 6], [x + 18, y - h + 26]], { curva: true, w: 3, cor: '#7f9a5c' }); for (let i = 0; i < 4; i++) for (const s of [-1, 0, 1]) { const bx = x + 18 + s * (9 - i), by = y - h + 22 + i * 9; t.forma([[bx - 3, by], [bx + 3, by], [bx + 4 + s * 3, by + 9], [bx + s * 3, by + 12], [bx - 3 + s * 2, by + 7]], { cor: '#f4c74f', curva: true, w: 1.3, trem: .2 }); } t.forma([[x + 14, y - h + 60], [x + 22, y - h + 60], [x + 18, y - h + 73]], { cor: '#8a5670', curva: true, w: 1.4 }); } };
    if (fase === 0) { pe(0, 0, 18, .34); t.linha([[15, 4], [15, -30]], { w: 3, cor: '#987252' }); return; }
    if (fase === 1) { pe(0, 0, 42, .68); return; }
    pe(-34, -10, 72, .82); pe(30, -16, 60, .74); pe(0, 8, 92, 1, fase === 3);
    if (fase === 2) { t.linha([[0, -84], [15, -82], [17, -66]], { curva: true, w: 3, cor: '#7f9a5c' }); t.forma([[10, -68], [24, -68], [17, -48]], { cor: '#8a5670', curva: true, w: 1.6 }); }
  }
  for (const [nome, d, largo] of [['laranja', laranjeira, [14, 30, 62, 62]], ['banana', bananeira, [16, 36, 66, 66]]]) for (let f = 0; f < 4; f++) fica(`cenario/${nome}${f}`, AREA, t => d(t, f), sombras(sOval(.18, -.09, largo[f], largo[f] * .42)));

  // ---------- currais e esterqueira maiores ----------
  const dobra = (nome) => LISTA[nome].quadros[0];
  for (const [nome, de] of [['abrigoCurralGrande', 'abrigoCurral'], ['abrigoChiqueiroGrande', 'abrigoChiqueiro']]) {
    const q = dobra('cenario/' + de), s = LISTA['cenario/' + de].s;
    fica('cenario/' + nome, [440, 360, 220, 250], t => { em(t, 0, 0, 0, () => q.d(t), 1.3); for (const [x, y, k] of [[112, 20, 1], [128, -2, .8]]) { t.forma(bolha(t.r, x, y - 12 * k, 20 * k, 17 * k, 11, .1), { cor: '#e8c873', curva: true, w: 2 }); for (const v of [-6, 2, 10]) t.linha([[x - 13 * k, y - 12 * k + v * k], [x + 13 * k, y - 14 * k + v * k]], { w: 1, cor: '#b98a38' }); } }, ts => em(ts, 0, 0, 0, () => s(ts), 1.3), q.semente);
  }
  { const q = dobra('cenario/esterqueira'), s = LISTA['cenario/esterqueira'].s;
    fica('cenario/esterqueiraGrande', [340, 260, 170, 160], t => { em(t, 0, 0, 0, () => q.d(t), 1.4); const p = [[52, -22], [70, -30]]; for (const [x, y] of p) { t.linha([[x, y + 30], [x + 12, y - 34]], { w: 5, cor: '#987252' }); } for (const u of [-6, 0, 6]) t.linha([[64 + u, -52], [66 + u * 1.3, -66]], { w: 2.4, cor: '#8f979c' }); }, ts => em(ts, 0, 0, 0, () => s(ts), 1.4), q.semente); }

  // ---------- o que vai no cesto e no paiol ----------
  fica('colheita/laranja', [80, 80, 40, 44], t => { bolinha(t, 0, 0, 15, '#eda23d'); t.folha(2, -14, -.4, 15, 7, '#86a266', { w: 1.3 }); }, null, 5);
  fica('colheita/banana', [80, 80, 40, 44], t => { for (const [dx, dy] of [[-6, -4], [3, 4]]) t.forma([[-14 + dx, -8 + dy], [-8 + dx, -10 + dy], [-2 + dx, 2 + dy], [14 + dx, 3 + dy], [15 + dx, 8 + dy], [-1 + dx, 12 + dy], [-12 + dx, 3 + dy]], { cor: '#f4c74f', curva: true, w: 1.8, trem: .2 }); }, null, 5);
})(window);
