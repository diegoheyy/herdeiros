// O ajudante: modelo 3D fotografado, como a galinha e a caminhonete. A frente é +x, que na tela é SE.
// Um corpo só com três roupas; vai em folha à parte (`gente`), que o jogo só baixa quando há ajudante.
(function (g) {
  const { COR: C } = g.CENA; const { sombra, luz, casco } = g.T; const { M, V } = g.MOD3D; const { LISTA, K, circ, sombras } = g.MVP; const PI = Math.PI;
  const GIRO = { SE: 0, SO: -PI / 2, NO: PI, NE: PI / 2 };
  const PELE = '#fbc6b1', BOTA = '#8a6248', PALHA = '#e9c873';
  // camisa, macacão, chapéu e cabelo
  const ROUPAS = [
    { camisa: '#cf6f5c', calca: '#7c9fab', chapeu: 'palha', cor: PALHA, fita: '#cf6f5c', cabelo: '#86624a' },
    { camisa: '#efc65f', calca: '#92a968', chapeu: 'bone', cor: '#7c9fab', fita: '#f3e5c9', cabelo: '#6b4a3a' },
    { camisa: '#9bb9c2', calca: '#b57456', chapeu: 'lenco', cor: '#cf6f5c', fita: '#f3e5c9', cabelo: '#b57456' },
  ];
  const foto = (o, [w, h, ox, oy]) => () => { g.MOD3D.zera(); return { im: g.FOTO.foto([g.FOTO.figura('mvpAjudante', o)], { W: w * K, H: h * K, ox, oy, k: K }), ox: ox * K, oy: oy * K }; };

  // o.passo: fase do andar. o.inc: quanto se curva. o.d, o.e: onde estão as mãos direita e esquerda [x, y, z].
  // o.senta: sentado no chão. o.leva: o que tem na mão. o.fecha: olhos fechados. o.sobe: corpo mais alto ou baixo.
  M.mvpAjudante = (f, o) => {
    const r = ROUPAS[o.roupa], g0 = f.g, raiz = new THREE.Group(), corpo = new THREE.Group(); g0.add(raiz); raiz.add(corpo); raiz.rotation.y = GIRO[o.dir]; f.g = corpo;
    const passo = o.passo ?? null, quica = passo === null ? (o.sobe || 0) : .028 * Math.abs(Math.sin(passo)), quadril = o.senta ? .15 : o.banco || o.cadeira || o.dirige ? .36 : .34 + quica;
    const MAD = '#c8a076';
    if (o.banco) { f.cil(0, 0, .25, .17, .06, '#dfc29a'); for (const [a, b] of [[.11, .11], [-.11, .11], [.11, -.11], [-.11, -.11]]) f.vara([a * .7, b * .7, .25], [a, b, .02], .024, MAD); }
    // cadeira de balanço: a cadeira e quem está nela balançam juntos
    if (o.cadeira) { corpo.rotation.z = o.balanca || 0; for (const b of [-.25, .25]) { f.vara([-.36, b, .1], [-.16, b, .025], .028, MAD); f.vara([-.16, b, .025], [.2, b, .025], .028, MAD); f.vara([.2, b, .025], [.4, b, .1], .028, MAD); f.vara([.17, b, .03], [.17, b, .48], .028, MAD); f.vara([-.17, b, .03], [-.2, b, .86], .032, MAD); f.vara([-.19, b, .5], [.2, b, .48], .026, '#dfc29a'); } f.caixa(-.19, -.25, .27, .4, .5, .05, '#dfc29a'); for (const z of [.56, .7, .84]) f.vara([-.2, -.25, z], [-.2, .25, z], .03, z > .8 ? '#dfc29a' : MAD); }
    if (o.vazio) { f.g = g0; return; }
    for (const s of [-1, 1]) { // pernas e botas
      const y = s * .1, id = s > 0 ? 7 : 8;
      if (o.banco || o.cadeira || o.dirige) { f.vara([0, y, quadril], [.22, y * 1.2, quadril - .02], .088, r.calca, { cap: 1, id }); f.vara([.22, y * 1.2, quadril - .02], [.25, y * 1.25, .1], .08, r.calca, { cap: 1, id }); f.bola(.29, y * 1.25, .07, .11, .085, .065, BOTA, { id }); continue; }
      if (o.senta) { f.vara([0, y, .15], [.27, y * 1.35, .1], .085, r.calca, { cap: 1, id }); f.bola(.33, y * 1.4, .1, .075, .08, .095, BOTA, { id }); continue; }
      const a = passo === null ? 0 : Math.sin(passo) * s * .15, z = passo === null ? 0 : Math.max(0, Math.cos(passo) * s) * .08;
      f.vara([0, y, quadril], [a, y, z + .1], .088, r.calca, { cap: 1, id }); f.bola(a + .04, y, z + .065, .12, .085, .068, BOTA, { id });
    }
    const alto = new THREE.Group(); corpo.add(alto); alto.position.copy(V(0, 0, quadril)); alto.rotation.z = -(o.inc || 0); f.g = alto;
    // tronco gorducho: camisa em cima, macacão embaixo com peitilho e alças
    f.bola(0, 0, .2, .2, .235, .25, r.camisa, { id: 1 }); f.bola(0, 0, .08, .212, .246, .17, r.calca, { id: 1 });
    f.caixa(.16, -.11, .1, .06, .22, .19, r.calca, { id: 1 });
    for (const s of [-1, 1]) { f.vara([.2, s * .1, .27], [.09, s * .14, .41], .022, r.calca, { fino: 1 }); f.bola(.225, s * .085, .27, .018, .018, .018, '#efc65f', { recebe: false }); }
    // cabeça grande, cabelo, rosto
    const hz = .65; f.bola(.02, 0, hz, .215, .215, .2, PELE, { id: 2 }); f.bola(-.055, 0, hz + .03, .2, .23, .19, r.cabelo, { id: 3 });
    f.bola(.055, 0, hz - .005, .2, .195, .185, PELE, { id: 2 });
    for (const s of [-1, 1]) { f.bola(.244, s * .075, hz + .015, .016, .022, o.fecha ? .007 : .03, C.traco, { recebe: false }); f.bola(.222, s * .128, hz - .045, .02, .036, .024, '#eda792', { id: 2, recebe: false }); }
    f.bola(.256, 0, hz - .03, .028, .028, .025, '#eda792', { id: 2, recebe: false });
    if (r.chapeu === 'palha') { f.bola(0, 0, hz + .16, .345, .345, .034, r.cor, { id: 4 }); f.bola(-.01, 0, hz + .2, .185, .185, .14, r.cor, { id: 4 }); f.bola(-.01, 0, hz + .2, .192, .192, .04, r.fita, { id: 5 }); }
    else if (r.chapeu === 'bone') { f.bola(0, 0, hz + .12, .225, .228, .135, r.cor, { id: 4 }); f.bola(.23, 0, hz + .13, .15, .15, .028, r.cor, { id: 4 }); f.bola(0, 0, hz + .255, .035, .035, .025, r.fita, { id: 5 }); }
    else { f.bola(0, 0, hz + .105, .232, .235, .145, r.cor, { id: 4 }); f.bola(-.23, .03, hz + .07, .07, .06, .055, r.cor, { id: 4 }); for (const s of [-1, 1]) f.fita([[-.24, .03, hz + .06], [-.3, .03 + s * .07, hz - .03], [-.31, .03 + s * .1, hz - .1]], .05, r.cor); for (const [x, y, z] of [[.14, .1, hz + .21], [-.02, -.13, hz + .22], [.17, -.08, hz + .19]]) f.bola(x, y, z, .022, .022, .018, r.fita, { recebe: false }); }
    // braços
    const maos = [o.d || [.04, -.3, .07], o.e || [.04, .3, .07]];
    maos.forEach((m, i) => { const s = i ? 1 : -1, ombro = [0, s * .2, .35], meio = [(ombro[0] + m[0]) / 2, (ombro[1] + m[1]) / 2 + s * .035, (ombro[2] + m[2]) / 2], id = i ? 10 : 9;
      f.vara(ombro, meio, .072, r.camisa, { cap: 1, id }); f.vara(meio, m, .054, PELE, { cap: 1, id }); f.bola(m[0], m[1], m[2], .064, .064, .064, PELE, { id }); });
    const [d, e] = maos;
    if (o.leva === 'xicara') { f.cil(d[0] + .06, d[1], d[2] - .03, .055, .09, '#fbf3e0'); f.cil(d[0] + .06, d[1], d[2] + .06, .045, .005, '#86624a'); }
    if (o.leva === 'taco') f.vara(o.taco[0], o.taco[1], .022, '#987252', { r2: .012 });
    if (o.leva === 'foice') { f.vara([d[0] - .04, d[1], d[2] - .03], [d[0] + .1, d[1], d[2] + .05], .026, C.madeira); const l = []; for (let i = 0; i <= 8; i++) { const u = PI * (1.15 - i / 8 * 1.45); l.push([d[0] + .22 + Math.cos(u) * .15, d[1], d[2] + .08 + Math.sin(u) * .14]); } f.fita(l, .06, '#c3d6da'); }
    if (o.leva === 'saco') { f.bola(e[0] + .02, e[1], e[2] - .06, .09, .085, .1, '#dfc29a'); f.bola(e[0] + .02, e[1], e[2] + .045, .055, .052, .035, '#c8a076'); if (o.solta) for (const [a, b, c] of [[.1, .02, -.1], [.14, -.04, -.19], [.08, .05, -.27]]) f.bola(d[0] + a, d[1] + b, d[2] + c, .024, .024, .024, o.solta, { recebe: false }); }
    if (o.leva === 'cesto') { const c = [(d[0] + e[0]) / 2 + .05, 0, (d[2] + e[2]) / 2 - .02]; f.bola(c[0], 0, c[2] - .05, .14, .2, .1, '#c8a076'); f.bola(c[0], 0, c[2] + .03, .155, .215, .032, '#dfc29a'); for (const [x, y] of [[.03, .08], [-.04, -.07], [.04, -.03]]) f.bola(c[0] + x, y, c[2] + .075, .065, .065, .06, C.folhaClara); }
    if (o.leva === 'caixa') { const x = (d[0] + e[0]) / 2 - .02, z = (d[2] + e[2]) / 2 - .06; f.caixa(x, -.21, z, .24, .42, .17, '#dfc29a'); f.caixa(x - .01, -.22, z + .06, .26, .44, .03, '#987252'); for (const [a, b] of [[.07, -.1], [.15, .04], [.08, .12]]) f.bola(x + a, b, z + .2, .065, .065, .06, C.cenoura); }
    f.g = g0;
  };

  const andar = (i) => PI / 4 + i * PI / 2;
  const POSES = {
    parada: { msPorQuadro: 800, q: [{}, { sobe: -.012, d: [.05, -.3, .06] }] },
    andando: { msPorQuadro: 140, q: [0, 1, 2, 3].map((i) => ({ passo: andar(i), d: [.04 - Math.sin(andar(i)) * .14, -.3, .09], e: [.04 + Math.sin(andar(i)) * .14, .3, .09] })) },
    // levando para a caminhonete
    vender: { msPorQuadro: 140, q: [0, 1, 2, 3].map((i) => ({ passo: andar(i), leva: 'caixa', d: [.3, -.22, .14], e: [.3, .22, .14] })) },
    limpar: { msPorQuadro: 150, q: [{ inc: .25, leva: 'foice', d: [.06, -.42, .34], e: [.2, .26, .14] }, { inc: .5, leva: 'foice', d: [.34, -.3, .08], e: [.18, .28, .1] }, { inc: .55, leva: 'foice', d: [.4, .04, .02], e: [.1, .3, .12] }], ordem: [0, 0, 1, 2, 2, 1] },
    plantar: { msPorQuadro: 190, q: [{ inc: .2, leva: 'saco', d: [.14, .14, .2], e: [.2, .24, .18] }, { inc: .55, leva: 'saco', d: [.36, -.18, .1], e: [.2, .26, .16] }, { inc: .5, leva: 'saco', solta: '#987252', d: [.38, -.28, .14], e: [.2, .26, .16] }], ordem: [0, 1, 2, 2, 1, 0] },
    colher: { msPorQuadro: 190, q: [{ inc: .7, leva: 'cesto', d: [.34, -.18, -.06], e: [.28, .2, .02] }, { inc: .95, leva: 'cesto', d: [.38, -.16, -.12], e: [.3, .2, -.04] }, { inc: .15, leva: 'cesto', d: [.28, -.2, .2], e: [.28, .2, .2] }], ordem: [0, 1, 1, 0, 2, 2] },
    galinhas: { msPorQuadro: 190, q: [{ leva: 'saco', d: [.12, .12, .2], e: [.18, .24, .16] }, { inc: .15, leva: 'saco', d: [.34, -.24, .3], e: [.18, .26, .16] }, { inc: .2, leva: 'saco', solta: '#efc65f', d: [.36, -.34, .22], e: [.18, .26, .16] }], ordem: [0, 1, 2, 2, 1] },
    descansando: { msPorQuadro: 1100, q: [{ senta: true, fecha: true, inc: -.12, d: [.17, -.24, .03], e: [.17, .24, .03] }, { senta: true, fecha: true, inc: -.05, d: [.17, -.24, .03], e: [.17, .24, .03] }] },
  };
  const DIRS = ['SE', 'SO', 'NO', 'NE']; const area = [150, 170, 75, 130];
  // ---------- descanso: café no banco, sinuca e cadeira de balanço ----------
  const SOME = { banco: true, leva: 'xicara' };
  const DESCANSO = {
    // em pé, apoiado no taco, esperando a vez
    parada: { msPorQuadro: 900, de: { SE: 'SE', SO: 'SE', NO: 'NO', NE: 'NO' }, q: [{ leva: 'taco', d: [.2, -.25, .3], e: [.04, .3, .07], taco: [[.24, -.26, -.3], [.18, -.24, .78]] }, { sobe: -.012, leva: 'taco', d: [.2, -.25, .29], e: [.04, .3, .06], taco: [[.24, -.26, -.3], [.18, -.24, .77]] }] },
    sinuca: { msPorQuadro: 260, de: { SE: 'SE', SO: 'SE', NO: 'NO', NE: 'NO' }, q: [0, -.09, .14].map(v => ({ inc: .42, leva: 'taco', d: [.12 + v, -.19, .17], e: [.46, -.02, .15], taco: [[-.02 + v, -.23, .18], [.82 + v, .08, .13]] })), ordem: [0, 1, 0, 1, 2, 2, 0, 0, 0] },
    cafe: { msPorQuadro: 620, q: [{ ...SOME, d: [.22, -.17, .14], e: [.22, .2, .1] }, { ...SOME, inc: -.08, fecha: true, d: [.25, -.07, .46], e: [.22, .2, .1] }], ordem: [0, 0, 0, 1, 1, 0] },
    balanco: { msPorQuadro: 260, de: { SE: 'SO', SO: 'SO', NO: 'SO', NE: 'SO' }, q: [-.13, -.04, .09, .02].map(b => ({ cadeira: true, balanca: b, fecha: true, inc: -.2, d: [.16, -.24, .14], e: [.16, .24, .14] })) },
  };
  for (const [nome, o] of [['cenario/banquinho', { banco: true, dir: 'SE' }], ['cenario/cadeiraBalanco', { cadeira: true, dir: 'SO' }]]) LISTA[nome] = { modo: 'parada', depois: true, grupo: 'descanso', novo: true, area: [220, 220, 110, 165], quadros: [{ foto: foto({ ...o, roupa: 0, vazio: true }, [220, 220, 110, 165]) }], s: sombras(casco(circ(0, 0, o.cadeira ? .3 : .15))) };
  ROUPAS.forEach((_, roupa) => {
    const quadros = [], sequencias = {}, area = [220, 220, 110, 165];
    for (const [n, { q, ordem, de, ...resto }] of Object.entries(DESCANSO)) { const feitas = {}, dir = {}; for (const d of DIRS) { const olha = de ? de[d] : d; const l = feitas[olha] ||= q.map((o) => quadros.push({ foto: foto({ ...o, roupa, dir: olha }, area) }) - 1); dir[d] = ordem ? ordem.map((i) => l[i]) : l; } sequencias[n] = { ...resto, dir }; }
    LISTA['movel/descanso' + (roupa + 1)] = { modo: 'movel', depois: true, grupo: 'descanso', novo: true, quadros, sequencias, area, s: sombras(casco([...circ(0, 0, .26), ...circ(.3, -.15, .2)])) };
  });
  ROUPAS.forEach((_, roupa) => {
    const quadros = [], sequencias = {};
    for (const [n, { q, ordem, ...resto }] of Object.entries(POSES)) { const dir = {}; for (const d of DIRS) { const l = q.map((o) => quadros.push({ foto: foto({ ...o, roupa, dir: d }, area) }) - 1); dir[d] = ordem ? ordem.map((i) => l[i]) : l; } sequencias[n] = { ...resto, dir }; }
    LISTA['movel/ajudante' + (roupa + 1)] = { modo: 'movel', depois: true, gente: true, novo: true, quadros, sequencias, area, s: sombras(casco([...circ(0, 0, .24), ...circ(.3, -.15, .2)])) };
  });
})(window);
