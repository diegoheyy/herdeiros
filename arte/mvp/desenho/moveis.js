// O que anda ou vira: modelo 3D fotografado (arte/prova/v2-modelo3d). A frente do modelo é +x, que na tela é SE.
(function (g) {
  const { COR: C, P, SOMBRA } = g.CENA; const { sombra, luz, casco, elipse } = g.T; const { M, V } = g.MOD3D; const { LISTA, K, circ, sombras } = g.MVP; const PI = Math.PI;
  const GIRO = { SE: 0, SO: -PI / 2, NO: PI, NE: PI / 2 };          // direções do contrato
  const gira = (x, y, giro) => [x * Math.cos(giro) + y * Math.sin(giro), -x * Math.sin(giro) + y * Math.cos(giro)];
  function foto(nome, o, [w, h, ox, oy]) { return () => { g.MOD3D.zera(); return { im: g.FOTO.foto([g.FOTO.figura(nome, o)], { W: w * K, H: h * K, ox, oy, k: K }), ox: ox * K, oy: oy * K }; }; }
  const dentroDe = (f, giro, x, y, faz) => { const s0 = f.g, s = new THREE.Group(), q = new THREE.Group(); s0.add(s); s.add(q); s.rotation.y = giro; q.position.copy(V(x, y, 0)); f.g = q; faz(q); f.g = s0; };

  // ---------- galinha ----------
  // o.passo: fase do andar; o.pesco: cabeça para a frente; o.bica: 0 a 1, cabeça no chão; o.cisca: pé que risca o chão
  // o.grao: milho no bico; o.fome: murcha (rabo e asa caídos, crista tombada, olho meio fechado)
  M.mvpGalinha = (f, o) => { const c = '#fbf3e2', ca = '#e8d8ba', pe = '#d9914a'; dentroDe(f, GIRO[o.dir], 0, 0, corpo => {
      const passo = o.passo ?? null, sobe = passo === null ? 0 : .012 * Math.abs(Math.sin(passo));
      for (const s of [-1, 1]) { const y = s * .07, a = passo === null ? 0 : Math.sin(passo) * s * .085, z = passo === null ? 0 : Math.max(0, Math.cos(passo) * s) * .045, r = s > 0 && o.cisca ? o.cisca : 0, x = a - r, id = s > 0 ? 7 : 8; f.vara([0, y, .13], [x, y, z + .02], .02, pe, { id, fino: 1 }); for (const u of [-.75, .75]) f.vara([x - .01, y, z + .018], [x + .085 * Math.cos(u), y + .07 * Math.sin(u), z + .018], .021, pe, { cap: 1, id, fino: 1 }); }
      const b = o.bica || 0, inc = b * .42, g1 = new THREE.Group(); corpo.add(g1); f.g = g1; g1.position.y = .17 + sobe - (o.fome ? .025 : 0); g1.rotation.z = -inc;
      const pena = { id: 1, recebe: false }; f.bola(0, 0, .09, .2, .155, .155, c, pena); f.bola(-.1, 0, .14, .13, .11, .12, c, pena); const px = .14 + (o.pesco || 0) * .05, hz = .32 - b * .21 - (o.fome || 0) * .05, hx = px + .07 + b * .1; f.vara([.1, 0, .12], [hx - .02, 0, hz - .04], .086, c, { cap: 1, ...pena }); f.bola(hx, 0, hz, .092, .084, .088, c, pena);
      const bico = f.p(new THREE.ConeGeometry(.036, .09, 10), '#ecb14e'); bico.position.copy(V(hx + .11, 0, hz - .015 - b * .02)); bico.rotation.z = -PI / 2 - b * .5; if (o.grao) f.bola(hx + .155, 0, hz - .02 - b * .02, .026, .026, .022, C.milho); const tomba = o.fome ? .05 : 0; for (const [x, z, r] of [[.055, .085, .034], [.0, .105, .04], [-.055, .085, .034]]) f.bola(hx + x, tomba, hz + z - tomba * .2, r, .022 + tomba * .25, r * (o.fome ? .85 : 1.15), o.fome ? '#c98074' : C.vermelho, { id: 3 }); f.bola(hx + .07, 0, hz - .085, .025, .022, .04, C.vermelho);
      for (const s of [-1, 1]) { if (o.fome) f.bola(hx + .045, s * .07, hz + .008, .02, .011, .008, C.traco, { recebe: false }); else f.bola(hx + .045, s * .068, hz + .018, .015, .011, .019, C.traco, { recebe: false }); f.bola(-.02, s * .14, .1 - (o.fome || 0) * .035, .13, .035, .085, ca, { recebe: false, rot: [0, 0, .2 + (o.asa || 0) + (o.fome || 0) * .42] }); f.bola(-.07, s * .15, .075 - (o.fome || 0) * .04, .08, .03, .05, c, { recebe: false, rot: [0, 0, .2 + (o.asa || 0) + (o.fome || 0) * .42] }); }
      for (const [i, u] of [[-1, 0], [0, .05], [1, 0]]) f.fita(o.fome ? [[-.14, i * .012, .14], [-.25, i * .018, .13 + u * .3], [-.34, i * .03, .02 + u * .2]] : [[-.16, i * .025, .14], [-.27, i * .06, .27 + u], [-.29, i * .1, .4 + u]], .066, ca); f.g = corpo; }); };
  const areaG = [130, 130, 65, 96]; const DIRS = ['SE', 'SO', 'NO', 'NE'];
  const POSES = { parada: { msPorQuadro: 700, q: [{}, { pesco: .6 }] }, andando: { msPorQuadro: 130, q: [0, 1, 2, 3].map(i => ({ passo: PI / 4 + i * PI / 2, pesco: i % 2 ? 1 : -.4 })) }, ciscando: { msPorQuadro: 170, q: [{ bica: .35 }, { bica: 1 }, { bica: .25, cisca: .11, asa: .1 }], ordem: [0, 1, 0, 1, 0, 2, 0, 2] },
    // come no cocho: bica duas vezes, levanta a cabeça e engole
    comendo: { msPorQuadro: 160, novo: true, q: [{ bica: .4 }, { bica: .74 }, { bica: .05, pesco: .5, grao: 1 }, { bica: 0, pesco: -.2 }], ordem: [0, 1, 0, 1, 0, 2, 2, 3] },
    comFome: { msPorQuadro: 850, novo: true, q: [{ fome: 1 }, { fome: 1, bica: .3 }], ordem: [0, 0, 1, 1] } };
  { const quadros = [], sequencias = {}; for (const [n, { q, ordem, novo, ...r }] of Object.entries(POSES)) { const dir = {}; for (const d of DIRS) { const l = q.map(o => quadros.push({ foto: foto('mvpGalinha', { ...o, dir: d }, areaG), novo }) - 1); dir[d] = ordem ? ordem.map(i => l[i]) : l; } sequencias[n] = { ...r, dir }; }
    LISTA['movel/galinha'] = { modo: 'movel', quadros, sequencias, area: areaG, s: sombras(casco([...circ(0, 0, .15), ...circ(.2, -.1, .13)])) }; }

  // ---------- caminhonete ----------
  M.mvpCaminhonete = (f, o) => { const az = '#8fb0ba', w = 1.25, cl = luz(az, .4), esc = sombra(az, .55), L = 2.86;
    dentroDe(f, GIRO[o.dir], -L / 2, -w / 2, corpo => {
      const roda = (a, b) => { const deita = m => { m.rotation.x = PI / 2; return m; }, s = b > .6 ? 1 : -1; deita(f.cil(a, b, 0, .3, .2, C.pneu)).position.copy(V(a, b, .3)); deita(f.cil(a, b, 0, .18, .02, '#efe4cd')).position.copy(V(a, b + s * .11, .3)); deita(f.cil(a, b, 0, .065, .03, C.cinza)).position.copy(V(a, b + s * .125, .3)); };
      for (const a of [.55, 2.36]) { roda(a, w - .07); roda(a, .07); }
      // caçamba
      const e = .06; f.caixa(0, 0, .3, 1.25, w, .16, esc); for (const b of [0, w - e]) f.caixa(0, b, .4, 1.25, e, .44, az); f.caixa(0, 0, .4, e, w, .44, az); f.caixa(1.19, 0, .4, e, w, .44, az); for (const b of [-.02, w - e]) f.caixa(-.02, b, .83, 1.27, e + .02, .05, cl); f.caixa(-.03, -.02, .83, e + .03, w + .04, .05, cl); f.caixa(e, e, .46, 1.13, w - 2 * e, .03, C.madeira);
      // traseira: tampa com vinco, trinco, lanterna e para-choque
      f.caixa(-.012, .2, .48, .012, w - .4, .27, luz(az, .18)); f.caixa(-.03, w / 2 - .09, .74, .02, .18, .04, C.cinza); for (const b of [.05, w - .15]) f.caixa(-.025, b, .5, .03, .1, .15, C.vermelho); f.caixa(-.09, -.02, .26, .1, w + .04, .1, '#ddd8cc'); f.caixa(-.095, w / 2 - .15, .37, .02, .3, .1, '#f4ecd6');
      for (const a of [.4, .82]) for (const b of [-.006, w - .006]) f.caixa(a, b, .44, .012, .012, .38, sombra(az, 1.5), { sombra: false });
      // capô e cabine
      f.perfil([[1.25, .3], [1.25, .88], [2.08, .88], [2.66, .81], [2.8, .7], [2.82, .3]], 0, w, az, { b: .035 });
      f.perfil([[1.29, .87], [2.05, .87], [1.93, 1.36], [1.36, 1.36]], .06, w - .06, C.creme, { b: .03 }); f.perfil([[1.3, 1.34], [1.97, 1.34], [1.93, 1.43], [1.37, 1.43]], .04, w - .04, luz(C.creme, .5), { b: .03 });
      for (const [b0, b1, b2, b3] of [[w - .07, w - .045, w - .046, w - .043], [.045, .07, .043, .046]]) { f.perfil([[1.42, .93], [1.94, .93], [1.85, 1.28], [1.45, 1.28]], b0, b1, C.azulClaro); f.perfil([[1.5, .93], [1.63, .93], [1.68, 1.28], [1.55, 1.28]], b2, b3, '#eef3e6', { id: 4, sombra: false }); }
      { const vidro = (x, z, lw, lh, inc, cor, o2) => { const m = f.caixa(0, 0, 0, .02, lw, lh, cor, o2); m.position.copy(V(x, w / 2 + (o2?.dy || 0), z)); m.rotation.z = inc; return m; }; vidro(2.0, 1.12, w - .3, .36, .24, '#a8c0c8'); vidro(2.006, 1.12, .14, .36, .24, '#d5e2df', { id: 4, sombra: false, dy: .1 }); vidro(1.315, 1.13, w - .42, .26, -.13, '#a8c0c8'); vidro(1.31, 1.13, .12, .26, -.13, '#d5e2df', { id: 4, sombra: false, dy: .16 }); }
      // frente
      f.caixa(2.81, .36, .42, .025, w - .72, .2, '#6d6a70'); for (const z of [.46, .52, .57]) f.caixa(2.835, .4, z, .008, w - .8, .018, '#e2dcca', { sombra: false }); for (const b of [.19, w - .19]) { const m = f.cil(0, 0, 0, .12, .05, '#fdf0bf'); m.rotation.z = PI / 2; m.position.copy(V(2.84, b, .54)); } f.caixa(2.8, -.02, .24, .1, w + .04, .11, '#ddd8cc'); f.caixa(2.9, w / 2 - .15, .25, .015, .3, .1, '#f4ecd6');
      // os dois lados: para-lama, porta, maçaneta, estribo e retrovisor
      for (const s of [0, 1]) { const y = s ? w : 0, fora = s ? 1 : -1; for (const a of [.55, 2.36]) f.p(new THREE.TorusGeometry(.35, .045, 8, 20, PI), cl).position.copy(V(a, y, .31)); f.caixa(1.42, y - (s ? 0 : .02), .72, .15, .02, .03, C.cinza); for (const a of [1.31, 2.02]) f.caixa(a, y - .006, .36, .012, .012, .5, sombra(az, 1.6), { sombra: false }); f.caixa(1.0, y - (s ? .02 : .06), .26, .95, .08, .05, '#ddd8cc'); f.vara([1.98, y - fora * .05, .92], [2.0, y + fora * .09, .98], .014, C.cinza); f.bola(2.0, y + fora * .11, 1.01, .03, .06, .08, C.cinza); }
      // carga
      const sub = (nome, x, y, z, q) => { const g0 = f.g, s = new THREE.Group(); g0.add(s); s.position.copy(V(x, y, z)); f.g = s; M[nome](f, q); f.g = g0; }; for (const [a, b, i] of [[.32, .36, 1], [.82, .86, 2], [.93, .36, 5], [.34, .88, 3]]) sub('alface', a, b, .6, { i, k: 1.15 });
      for (const [a, b] of [[.6, .55], [.66, .68], [.56, .74]]) { f.vara([a, b, .55], [a, b, .84], .02, C.cenoura, { r2: .065 }); for (const u of [2.4, 5.5]) f.fita([0, .25, .5, .75, 1].map(q => [a + Math.cos(u) * .12 * q, b + Math.sin(u) * .12 * q, .84 + .27 * q - .06 * q * q]), .045, u < 3 ? C.folha : C.folhaClara); } }); };
  // a cabine entra no meio: assim ida e volta usam a mesma sombra e ela ocupa um lugar só na folha
  function sombraCarro(d) { const L = 2.86, w = 1.25, giro = GIRO[{ NO: 'SE', NE: 'SO' }[d] || d], pt = []; const poe = (a0, a1, b0, b1, z) => { for (const a of [a0, a1]) for (const b of [b0, b1]) { const [x, y] = gira(a - L / 2, b - w / 2, giro); pt.push(P(x + z * SOMBRA[0], y + z * SOMBRA[1])); } }; poe(0, L, 0, w, .05); poe(0, L, 0, w, .78); const baixo = casco(pt); pt.length = 0; poe(1.05, 1.81, .05, w - .05, .4); poe(1.13, 1.73, .05, w - .05, 1.42); return sombras(baixo, casco(pt)); }
  { const area = [440, 380, 215, 215]; LISTA['movel/caminhonete'] = { modo: 'movel', area, quadros: DIRS.map(d => ({ foto: foto('mvpCaminhonete', { dir: d }, area), s: sombraCarro(d) })), sequencias: { parada: { msPorQuadro: 1000, dir: Object.fromEntries(DIRS.map((d, i) => [d, [i]])) } } }; }
})(window);
