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

  // ---------- caminhonete e caminhão ----------
  const CAMINHAO = { mais: .45 };
  const eixos = caminhao => caminhao ? [.66, 2.36 + CAMINHAO.mais] : [.55, 2.36];
  // o.volta: quanto já virou, em voltas no sentido do relógio a partir de SE; o.esterco: roda da frente virada; o.tomba: carroceria inclinada
  M.mvpCaminhonete = (f, o) => { const az = '#8fb0ba', w = 1.25, cl = luz(az, .4), esc = sombra(az, .55), D = o.caminhao ? CAMINHAO.mais : 0, L = 2.86 + D, EIXOS = eixos(o.caminhao);
    dentroDe(f, o.volta === undefined ? GIRO[o.dir] : -o.volta * 2 * PI, -L / 2, -w / 2, corpo => {
      const roda = (a, b) => { const deita = m => { m.rotation.x = PI / 2; return m; }, s = b > .6 ? 1 : -1; deita(f.cil(a, b, 0, .3, .2, C.pneu)).position.copy(V(a, b, .3)); deita(f.cil(a, b, 0, .18, .02, '#efe4cd')).position.copy(V(a, b + s * .11, .3)); deita(f.cil(a, b, 0, .065, .03, C.cinza)).position.copy(V(a, b + s * .125, .3));
        // girando: cinco furos na calota e uma marca clara no pneu, que é o que o olho segue
        if (o.passo !== undefined) for (let i = 0; i < 5; i++) { const u = -o.passo + i * PI * .4, em1 = (r, d) => V(a + Math.cos(u) * r, b + s * d, .3 + Math.sin(u) * r); const furo = f.p(new THREE.BoxGeometry(.075, .05, .014), '#8a7a70', { liso: 1, sombra: false }); furo.position.copy(em1(.122, .122)); furo.rotation.z = u; const risco = f.p(new THREE.BoxGeometry(.075, .022, .014), '#a5a2a8', { liso: 1, sombra: false }); risco.position.copy(em1(.243, .102)); risco.rotation.z = u; } };
      const virada = (a, b) => { const g0 = f.g, s = new THREE.Group(), q = new THREE.Group(); g0.add(s); s.add(q); s.position.copy(V(a, b, 0)); s.rotation.y = -o.esterco; q.position.copy(V(-a, -b, 0)); f.g = q; roda(a, b); f.g = g0; };
      for (const a of EIXOS) for (const b of [w - .07, .07]) if (o.esterco && a > 1) virada(a, b); else roda(a, b);
      // tombada: só a carroceria inclina, em volta do eixo do comprimento, na altura das rodas
      if (o.tomba) { const s = new THREE.Group(), q = new THREE.Group(); f.g.add(s); s.add(q); s.position.copy(V(0, w / 2, .3)); s.rotation.x = o.tomba; q.position.copy(V(0, -w / 2, -.27)); f.g = q; }
      const e = .06;
      if (o.caminhao) carroceriaDeMadeira(f, o, D, w); else {
      // caçamba
      f.caixa(0, 0, .3, 1.25, w, .16, esc); for (const b of [0, w - e]) f.caixa(0, b, .4, 1.25, e, .44, az); f.caixa(0, 0, .4, e, w, .44, az); f.caixa(1.19, 0, .4, e, w, .44, az); for (const b of [-.02, w - e]) f.caixa(-.02, b, .83, 1.27, e + .02, .05, cl); f.caixa(-.03, -.02, .83, e + .03, w + .04, .05, cl); f.caixa(e, e, .46, 1.13, w - 2 * e, .03, C.madeira);
      // traseira: tampa com vinco, trinco, lanterna e para-choque
      f.caixa(-.012, .2, .48, .012, w - .4, .27, luz(az, .18)); f.caixa(-.03, w / 2 - .09, .74, .02, .18, .04, C.cinza); for (const b of [.05, w - .15]) f.caixa(-.025, b, .5, .03, .1, .15, C.vermelho); f.caixa(-.09, -.02, .26, .1, w + .04, .1, '#ddd8cc'); f.caixa(-.095, w / 2 - .15, .37, .02, .3, .1, '#f4ecd6');
      for (const a of [.4, .82]) for (const b of [-.006, w - .006]) f.caixa(a, b, .44, .012, .012, .38, sombra(az, 1.5), { sombra: false });
      }
      // no caminhão, a cabine e a frente são as mesmas, mais à frente
      const antes = f.g, frente = new THREE.Group(); antes.add(frente); frente.position.copy(V(D, 0, 0)); f.g = frente;
      // capô e cabine
      f.perfil([[1.25, .3], [1.25, .88], [2.08, .88], [2.66, .81], [2.8, .7], [2.82, .3]], 0, w, az, { b: .035 });
      f.perfil([[1.29, .87], [2.05, .87], [1.93, 1.36], [1.36, 1.36]], .06, w - .06, C.creme, { b: .03 }); f.perfil([[1.3, 1.34], [1.97, 1.34], [1.93, 1.43], [1.37, 1.43]], .04, w - .04, luz(C.creme, .5), { b: .03 });
      for (const [b0, b1, b2, b3] of [[w - .07, w - .045, w - .046, w - .043], [.045, .07, .043, .046]]) { f.perfil([[1.42, .93], [1.94, .93], [1.85, 1.28], [1.45, 1.28]], b0, b1, C.azulClaro); f.perfil([[1.5, .93], [1.63, .93], [1.68, 1.28], [1.55, 1.28]], b2, b3, '#eef3e6', { id: 4, sombra: false }); }
      { const vidro = (x, z, lw, lh, inc, cor, o2) => { const m = f.caixa(0, 0, 0, .02, lw, lh, cor, o2); m.position.copy(V(x, w / 2 + (o2?.dy || 0), z)); m.rotation.z = inc; return m; }; vidro(2.0, 1.12, w - .3, .36, .24, '#a8c0c8'); vidro(2.006, 1.12, .14, .36, .24, '#d5e2df', { id: 4, sombra: false, dy: .1 }); vidro(1.315, 1.13, w - .42, .26, -.13, '#a8c0c8'); vidro(1.31, 1.13, .12, .26, -.13, '#d5e2df', { id: 4, sombra: false, dy: .16 }); }
      // frente
      f.caixa(2.81, .36, .42, .025, w - .72, .2, '#6d6a70'); for (const z of [.46, .52, .57]) f.caixa(2.835, .4, z, .008, w - .8, .018, '#e2dcca', { sombra: false }); for (const b of [.19, w - .19]) { const m = f.cil(0, 0, 0, .12, .05, '#fdf0bf'); m.rotation.z = PI / 2; m.position.copy(V(2.84, b, .54)); } f.caixa(2.8, -.02, .24, .1, w + .04, .11, '#ddd8cc'); f.caixa(2.9, w / 2 - .15, .25, .015, .3, .1, '#f4ecd6');
      // os dois lados: para-lama, porta, maçaneta, estribo e retrovisor
      for (const s of [0, 1]) { const y = s ? w : 0, fora = s ? 1 : -1; for (const a of [EIXOS[0] - D, 2.36]) f.p(new THREE.TorusGeometry(.35, .045, 8, 20, PI), cl).position.copy(V(a, y, .31)); f.caixa(1.42, y - (s ? 0 : .02), .72, .15, .02, .03, C.cinza); for (const a of [1.31, 2.02]) f.caixa(a, y - .006, .36, .012, .012, .5, sombra(az, 1.6), { sombra: false }); f.caixa(1.0, y - (s ? .02 : .06), .26, .95, .08, .05, '#ddd8cc'); f.vara([1.98, y - fora * .05, .92], [2.0, y + fora * .09, .98], .014, C.cinza); f.bola(2.0, y + fora * .11, 1.01, .03, .06, .08, C.cinza); }
      f.g = antes;
      if (o.caminhao) { if (!o.vazia) cargaDeCaminhao(f, D, w); return; }
      if (o.vazia) { for (const y of [.33, .6, .87]) f.caixa(e, y, .49, 1.13, .012, .006, sombra(C.madeira, 1.5), { sombra: false, liso: 1 }); for (const y of [e, w - e - .16]) f.caixa(.2, y, .47, .7, .16, .15, az); return; }   // caixa de roda: sem carga, ela aparece
      // carga
      const sub = (nome, x, y, z, q) => { const g0 = f.g, s = new THREE.Group(); g0.add(s); s.position.copy(V(x, y, z)); f.g = s; M[nome](f, q); f.g = g0; }; for (const [a, b, i] of [[.32, .36, 1], [.82, .86, 2], [.93, .36, 5], [.34, .88, 3]]) sub('alface', a, b, .6, { i, k: 1.15 });
      for (const [a, b] of [[.6, .55], [.66, .68], [.56, .74]]) { f.vara([a, b, .55], [a, b, .84], .02, C.cenoura, { r2: .065 }); for (const u of [2.4, 5.5]) f.fita([0, .25, .5, .75, 1].map(q => [a + Math.cos(u) * .12 * q, b + Math.sin(u) * .12 * q, .84 + .27 * q - .06 * q * q]), .045, u < 3 ? C.folha : C.folhaClara); } }); };
  /** A carroceria do caminhão: chão e tábuas de madeira, com os fueiros. */
  function carroceriaDeMadeira(f, o, D, w) {
    const e = .07, C1 = 1.25 + D, m = '#c8a076', mc = C.madeiraClara, me = '#987252';
    f.caixa(0, .08, .3, C1, w - .16, .14, '#6d5a52'); f.caixa(0, 0, .44, C1, w, .08, me); f.caixa(e, e, .52, C1 - 2 * e, w - 2 * e, .02, C.madeira);
    for (const y of [.36, .62, .88]) f.caixa(e, y, .545, C1 - 2 * e, .012, .004, sombra(C.madeira, 1.5), { sombra: false, liso: 1 });
    for (const z of [.6, .79, .98]) { for (const y of [0, w - .05]) f.caixa(.02, y, z, C1 - .04, .05, .13, z > .9 ? mc : m); for (const x of [0, C1 - .05]) f.caixa(x, .03, z, .05, w - .06, .13, z > .9 ? mc : m); }
    for (let i = 0; i < 4; i++) { const x = .02 + i * (C1 - .12) / 3; for (const y of [-.015, w - .045]) f.caixa(x, y, .46, .08, .06, .72, me); }
    for (const b of [.05, w - .15]) f.caixa(-.025, b, .34, .03, .1, .09, C.vermelho); f.caixa(-.06, -.02, .24, .08, w + .04, .09, '#ddd8cc');
  }
  function cargaDeCaminhao(f, D, w) {
    const sub = (nome, x, y, z, q) => { const g0 = f.g, s = new THREE.Group(); g0.add(s); s.position.copy(V(x, y, z)); f.g = s; M[nome](f, q); f.g = g0; };
    for (const [x, y] of [[.14, .12], [.14, .66], [.66, .12], [.66, .66], [1.16, .12], [1.16, .66]]) { f.caixa(x, y, .54, .44, .46, .3, '#dfc29a'); f.caixa(x - .008, y - .008, .66, .456, .476, .04, '#987252'); }
    for (const [a, b, i] of [[.36, .35, 1], [1.38, .9, 2], [.88, .35, 5], [.36, .9, 3], [1.38, .35, 4]]) sub('alface', a, b, .84, { i, k: 1.25 });
    for (const [a, b] of [[.84, .84], [.94, .92], [.82, .98]]) { f.vara([a, b, .84], [a, b, 1.16], .025, C.cenoura, { r2: .075 }); for (const u of [2.4, 5.5]) f.fita([0, .25, .5, .75, 1].map(q => [a + Math.cos(u) * .13 * q, b + Math.sin(u) * .13 * q, 1.16 + .3 * q - .07 * q * q]), .05, u < 3 ? C.folha : C.folhaClara); }
    for (const [a, b] of [[.62, .62], [1.14, .6]]) f.bola(a, b, 1.0, .17, .16, .2, '#dfc29a');
  }
  // ---------- cavalo de pau: meia volta, sem carga ----------
  /** Sombra do carro em qualquer ângulo. */
  function sombraVirada(volta, D) { const L = 2.86 + D, w = 1.25, u = volta * 2 * PI, bloco = (a0, a1, b0, b1, ...zs) => casco(zs.flatMap(z => [a0, a1].flatMap(a => [b0, b1].map(b => { const x = (a - L / 2), y = (b - w / 2); return P(x * Math.cos(u) - y * Math.sin(u) + z * SOMBRA[0], x * Math.sin(u) + y * Math.cos(u) + z * SOMBRA[1]); })))); return sombras(bloco(0, L, 0, w, .05, .78), bloco(1.05 + D, 1.81 + D, .05, w - .05, .4, 1.42)); }
  const PASSOS = 24;                                             // de NO a SE, passando por SO: 7,5 graus por quadro
  // marca das rodas de trás, com o apoio na vaga; e a poeira que elas levantam
  { const riscos = [-.55, .55].map(b => { const l = []; for (let i = 0; i <= 90; i++) { const m = g.CONTRATO.cavaloDePau(i / 90), u = m.volta * 2 * PI, a = -.88; l.push(P(m.x + a * Math.cos(u) - b * Math.sin(u), m.y + a * Math.sin(u) + b * Math.cos(u))); } return l; });
    LISTA['cenario/marcaDePneu'] = { modo: 'parada', depois: true, novo: true, area: [620, 380, 280, 190], quadros: [{ semente: 3, d: t => { for (const l of riscos) t.linha(l, { w: 9, cor: '#b28d6b', trem: .35 }); for (const l of riscos) t.linha(l, { w: 3, cor: '#9b775a', trem: .35 }); } }] };
    LISTA['cenario/poeira'] = { modo: 'variada', depois: true, novo: true, area: [130, 110, 65, 75], quadros: [0, 1, 2].map(v => ({ semente: 51 + v, d: t => { const f = [[-20, -17, 16], [18, -19, 18], [-3, -32, 19], [1, -13, 17]].map(([x, y, r], i) => elipse(x + (v - 1) * (i % 2 ? 4 : -4), y - v * i, r, r * .88)); t.uniao(f, { cor: '#f1e4ca', r: 0, w: 1.8, traco: '#b59a7c' }); t.linha([[-14 - v * 3, -30], [-9 - v * 3, -37], [-1 - v * 3, -38]], { curva: true, w: 1.6, cor: '#cdb593' }); t.linha([[13, -10], [21, -10], [27, -16]], { curva: true, w: 1.6, cor: '#cdb593' }); } })) }; }
  for (const [nome, caminhao, area] of [['movel/caminhoneteGirando', false, [460, 400, 230, 225]], ['movel/caminhaoGirando', true, [540, 460, 270, 265]]]) LISTA[nome] = { modo: 'animada', ms: 40, depois: true, novo: true, ...(caminhao ? { grupo: 'giro' } : {}), area, quadros: Array.from({ length: (caminhao ? 16 : PASSOS) + 1 }, (_, i) => { const n = caminhao ? 16 : PASSOS; const volta = .5 * (1 - i / n), forca = Math.sin(Math.min(1, i / n * 1.6) * PI / 2); return { foto: foto('mvpCaminhonete', { volta, caminhao, vazia: true, esterco: .5 * forca || .001, tomba: .09 * forca || .001, passo: i * .5 }, area), s: sombraVirada(volta, caminhao ? CAMINHAO.mais : 0) }; }) };

  // a cabine entra no meio: assim ida e volta usam a mesma sombra e ela ocupa um lugar só na folha
  function sombraCarro(d, D) { const L = 2.86 + D, w = 1.25, giro = GIRO[{ NO: 'SE', NE: 'SO' }[d] || d], pt = []; const poe = (a0, a1, b0, b1, z) => { for (const a of [a0, a1]) for (const b of [b0, b1]) { const [x, y] = gira(a - L / 2, b - w / 2, giro); pt.push(P(x + z * SOMBRA[0], y + z * SOMBRA[1])); } }; poe(0, L, 0, w, .05); poe(0, L, 0, w, .78); const baixo = casco(pt); pt.length = 0; poe(1.05 + D, 1.81 + D, .05, w - .05, .4); poe(1.13 + D, 1.73 + D, .05, w - .05, 1.42); return sombras(baixo, casco(pt)); }
  for (const [nome, caminhao, area] of [['movel/caminhonete', false, [440, 380, 215, 215]], ['movel/caminhao', true, [520, 440, 255, 260]]]) { const D = caminhao ? CAMINHAO.mais : 0, L0 = 2.86 + D, w0 = 1.25; const quadros = [...DIRS.map(d => ({ foto: foto('mvpCaminhonete', { dir: d, caminhao }, area), s: sombraCarro(d, D) })), ...DIRS.map(d => ({ foto: foto('mvpCaminhonete', { dir: d, caminhao, vazia: true }, area), s: sombraCarro(d, D), novo: true }))];
    // Andando: a figura parada, um pouco mais alta ou mais baixa, com as rodas girando por cima. Assim só a roda ocupa folha.
    const NP = 4, SOBE = [0, .6, 1.2, .6], cheia = {}, vazia = {};
    /** As duas rodas que se veem, recortadas da foto do carro com a roda no passo i. */
    const rodas = (d, i) => () => { const { im, ox, oy } = foto('mvpCaminhonete', { dir: d, caminhao, vazia: true, passo: i / NP * PI * .4 }, area)(), giro = GIRO[d], lado = d === 'SE' || d === 'NE' ? 1 : -1; const l = [];
      for (const a of eixos(caminhao)) { const b = lado * (w0 / 2 - .07 + .1), aro = Array.from({ length: 40 }, (_, k) => { const u = k / 40 * 2 * PI, [x, y] = gira(a - L0 / 2 + Math.cos(u) * .285, b, giro), p = P(x, y, .3 + Math.sin(u) * .285); return [p[0] * K + ox, p[1] * K + oy]; }); const c = g.MVP.tela(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true }); x.beginPath(); aro.forEach(p => x.lineTo(...p)); x.closePath(); x.clip(); x.drawImage(im, 0, 0); const r = g.MVP.apara(c); l.push({ im: r.im, apoio: { x: ox - r.x, y: oy - r.y } }); } return l; };
    DIRS.forEach((d, i) => { cheia[d] = []; vazia[d] = []; for (let n = 0; n < NP; n++) { let r = null; const sobre = () => r ||= rodas(d, n)(); for (const [onde, base] of [[cheia, i], [vazia, i + 4]]) onde[d].push(quadros.push({ base, sobe: SOBE[n], sobre, novo: true }) - 1); } });
    LISTA[nome] = { modo: 'movel', area, ...(caminhao ? { depois: true, grupo: 'sede', novo: true } : { muda: true }), quadros, sequencias: { parada: { msPorQuadro: 1000, dir: Object.fromEntries(DIRS.map((d, i) => [d, [i]])) }, andando: { msPorQuadro: 70, dir: cheia }, paradaVazia: { msPorQuadro: 1000, dir: Object.fromEntries(DIRS.map((d, i) => [d, [i + 4]])) }, andandoVazia: { msPorQuadro: 70, dir: vazia } } }; }
})(window);
