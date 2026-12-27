// Cenário da etapa 1: cercas, porteira, casinha, placa e fumaça. A casinha é a da prova; o resto parte dela.
(function (g) {
  const { P, COR: C, ZH, rng } = g.CENA; const { sombra, luz, varia, mistura, elipse } = g.T; const { LISTA, chapa, bolha, sombras, sCaixa, em, capim } = g.MVP; const { F, S } = g.FIG1; const PI = Math.PI;
  // ---------- cerca: um tramo por quadrado, com mourão nas duas pontas (o do vizinho cai em cima, igual) ----------
  function ripa(t, a, b, za, zb, h, cor, o = {}) { const A = P(...a), B = P(...b), q = [[A[0], A[1] - za * ZH], [B[0], B[1] - zb * ZH], [B[0], B[1] - (zb - h) * ZH], [A[0], A[1] - (za - h) * ZH]];
    t.forma(q, { cor, r: 1.5, w: 2, dentro: () => { t.linha([[q[0][0], q[0][1] + 2.6], [q[1][0], q[1][1] + 2.6]], { w: 2.4, cor: luz(cor, .7) }); if (o.mancha) t.mancha(bolha(t.r, q[0][0] + (q[1][0] - q[0][0]) * o.mancha, q[0][1] + (q[1][1] - q[0][1]) * o.mancha + 5, 8, 4), o.velha ? '#a9ad83' : '#dccaa4', { trem: .2 }); } });
    t.linha([[q[0][0] + (q[1][0] - q[0][0]) * .2, q[0][1] + (q[1][1] - q[0][1]) * .2 + 6], [q[0][0] + (q[1][0] - q[0][0]) * .72, q[0][1] + (q[1][1] - q[0][1]) * .72 + 6]], { w: 1, cor: sombra(cor, 1.4), falha: .06 }); }
  function mourao(t, x, y, h, w, cor, o = {}) { const [X, Y] = P(x, y), H = h * ZH, i = (o.inc || 0) * H; t.forma([[X - w, Y], [X - w + i, Y - H + 2], [X + i, Y - H - 5], [X + w + i, Y - H + 2], [X + w, Y], [X, Y + 3.5]], { cor, r: 1.5, dentro: () => { t.mancha([[X + 1, Y + 6], [X + 1 + i, Y - H - 8], [X + w * 2 + i, Y - H - 6], [X + w * 2, Y + 6]], sombra(cor), chapa); t.linha([[X - w * .5 + i * .9, Y - H + 6], [X - w * .5 + i * .3, Y - H * .35]], { w: 2.2, cor: luz(cor, .75) }); if (o.velha) t.mancha(bolha(t.r, X - 2, Y - 5, w, 6), '#a3ad78', { trem: .2 }); } });
    if (o.racha) t.linha([[X - 2 + i * .8, Y - H * .8], [X - 1 + i * .5, Y - H * .45]], { w: 1.1 }); }
  function cerca(eixo, velha) {
    const pt = a => eixo === 'x' ? [a, 0] : [0, a], mad = '#f3e4c6', cor = velha ? C.madeiraVelha : eixo === 'x' ? '#f6ead0' : '#ecdcbc';
    const quadros = (velha ? [0, 1, 2] : [0]).map(v => ({ semente: 40 + v, d: t => {
      const poste = a => { t.semente(77); mourao(t, ...pt(a), velha ? .6 : .68, 7, velha ? '#b8a894' : mad, { velha, inc: velha ? .1 : 0, racha: velha }); };
      if (velha) { poste(-.5); const [z1, z2] = [[[.46, .4], [.24, .26]], [[.5, .16], [.2, .24]], [null, [.27, .22]]][v]; if (z1) ripa(t, pt(-.5), pt(.5), z1[0], z1[1], .12, varia(cor, t.r, 8), { velha, mancha: .3 }); ripa(t, pt(-.5), pt(.5), z2[0], z2[1], .12, varia(cor, t.r, 8), { velha, mancha: .7 }); poste(.5); if (v === 2) { const p = P(...pt(.1)); em(t, p[0], p[1] + 3, eixo === 'x' ? .2 : -.2, () => t.forma([[-24, -4], [22, -4], [18, 0], [23, 4], [-24, 4], [-20, 0]], { cor, r: 1, w: 2 })); } }
      else { poste(-.5); ripa(t, pt(-.5), pt(.5), .52, .52, .12, cor, { mancha: .72 }); ripa(t, pt(-.5), pt(.5), .28, .28, .12, cor); poste(.5); } } }));
    const s = sombras(...[-.5, .5].map(a => sCaixa(pt(a)[0] - .04, pt(a)[1] - .04, .08, .08, .6)), eixo === 'x' ? sCaixa(-.5, -.02, 1, .04, .1, .42) : sCaixa(-.02, -.5, .04, 1, .1, .42));
    return { modo: quadros.length > 1 ? 'variada' : 'parada', area: [260, 220, 130, 130], s, quadros };
  }
  // a do contrato é a velha, do lote à venda; a nova é a mais, para o lote do jogador e a sede
  LISTA['cenario/cercaX'] = cerca('x', true); LISTA['cenario/cercaY'] = cerca('y', true); LISTA['cenario/cercaNovaX'] = cerca('x', false); LISTA['cenario/cercaNovaY'] = cerca('y', false);

  // ---------- porteira: vão de 2 quadrados numa linha de cercaY, folha aberta para fora ----------
  const mad = '#c99f73';
  LISTA['cenario/porteira'] = { modo: 'parada', area: [420, 360, 140, 180], quadros: [{ semente: 8, d: t => {
    const y0 = -1, L = 1.8, q = (a, z) => P(a, y0, z);
    const poste = y => { mourao(t, 0, y, 1.12, 11, '#c79b6e', { racha: true }); const p = P(0, y, 1.12); t.forma([[p[0] - 15, p[1] - 1], [p[0], p[1] - 10], [p[0] + 15, p[1] - 1], [p[0] + 13, p[1] + 5], [p[0], p[1] + 9], [p[0] - 13, p[1] + 5]], { cor: C.madeiraClara, r: 2.5, w: 2.2, sombra: [[[p[0], p[1] - 12], [p[0] + 20, p[1] - 4], [p[0] + 18, p[1] + 10], [p[0], p[1] + 12]]], curvaS: false }); };
    poste(y0);
    { const A = q(.14, .2), B = q(L - .1, .72); t.forma([[A[0], A[1] - 6], [B[0], B[1] - 6], [B[0], B[1] + 5], [A[0], A[1] + 5]], { cor: sombra(mad, .5), r: 1, w: 2 }); }
    for (const z of [.27, .53, .8]) { ripa(t, [.1, y0], [L, y0], z, z, .13, mad, { mancha: 0 }); }
    for (const a of [.14, L]) { const p = q(a, 0); t.forma([[p[0] - 5.5, p[1] - .05 * ZH], [p[0] + 5.5, p[1] - .05 * ZH], [p[0] + 5.5, p[1] - .87 * ZH], [p[0] - 5.5, p[1] - .87 * ZH]], { cor: luz(mad, .2), r: 1.5, w: 2.1, sombra: [[[p[0] + 1, p[1]], [p[0] + 1, p[1] - ZH], [p[0] + 9, p[1] - ZH], [p[0] + 9, p[1]]]], curvaS: false }); for (const z of [.2, .47, .74]) t.mancha(elipse(p[0], p[1] - z * ZH, 1.5), C.traco, chapa); }
    for (const z of [.24, .72]) { const p = q(.05, z); t.linha([[p[0] - 8, p[1] - 4], [p[0] + 14, p[1] + 7]], { w: 6 }); t.linha([[p[0] - 7, p[1] - 3.5], [p[0] + 13, p[1] + 6.5]], { w: 2.8, cor: '#8f979c' }); }
    { const p = q(L + .01, .5); t.linha(elipse(p[0] + 7, p[1] + 1, 6, 6, 0, -1.6, 2.6), { w: 2.8, cor: '#7e858b' }); }
    poste(1); em(t, ...P(.06, 1.12), 0, () => capim(t, 0, 2, .8, '#a3b077', 4)); em(t, ...P(-.12, -.84), 0, () => capim(t, 0, 2, .7, '#a3b077', 3)); } }],
    s: sombras(...[-1, 1].map(y => sCaixa(-.08, y - .08, .16, .16, 1.05)), sCaixa(.1, -1.03, 1.75, .06, .75, .05)) };

  // ---------- casinha: a da prova, sem a fumaça (que é outra figura) ----------
  const { CASA } = g.CENA, meio = P(CASA.x + CASA.w / 2, CASA.y + CASA.d / 2);
  const naCasa = f => t => { t.c.save(); t.c.translate(-meio[0], -meio[1]); f(t); t.c.restore(); };
  /** Janela do lado, com veneziana aberta: cobre a da prova, que ficava sem veneziana. */
  function janelaDoOitao(t) { const X = CASA.x + CASA.w, ym = CASA.y + CASA.d / 2, q = (b, z) => P(X, b, z), ret = (b0, b1, z0, z1) => [q(b0, z1), q(b1, z1), q(b1, z0), q(b0, z0)];
    const parede = sombra(C.parede), azul = sombra(C.azulForte), mold = sombra('#fbf3e0'); t.mancha(ret(ym + .42, ym - .42, .5, 1.24), parede, chapa);
    for (const [b0, b1] of [[ym + .5, ym + .27], [ym - .27, ym - .5]]) { t.forma(ret(b0, b1, .58, 1.14), { cor: azul, r: 1.5, w: 1.9 }); for (let i = 1; i < 7; i++) t.linha([q(b0 - .04, .58 + i * .08), q(b1 + .04, .58 + i * .08)], { w: 1 }); }
    t.forma(ret(ym + .3, ym - .3, .56, 1.16), { cor: mold, r: 1, w: 1.9 }); t.forma(ret(ym + .23, ym - .23, .63, 1.09), { cor: sombra('#dfe9dd'), r: 1, w: 1.4, luz: [[q(ym + .24, 1.1), q(ym, 1.1), q(ym + .24, .7)]], corL: '#ede2ba' });
    t.linha([q(ym, .63), q(ym, 1.09)], { w: 3.4 }); t.linha([q(ym, .63), q(ym, 1.09)], { w: 1.4, cor: mold }); t.linha([q(ym + .23, .86), q(ym - .23, .86)], { w: 3.4 }); t.linha([q(ym + .23, .86), q(ym - .23, .86)], { w: 1.4, cor: mold }); t.forma([q(ym + .34, .55), q(ym - .34, .55), q(ym - .34, .49), q(ym + .34, .49)], { cor: mold, r: 1.5, w: 1.8 }); }
  const area = [620, 560, 290, 370];
  LISTA['cenario/casinha'] = { modo: 'parada', area, soSombraVisivel: true, quadros: [{ semente: 1391, d: naCasa(t => { const uniao = t.uniao.bind(t); t.uniao = (l, o) => { if (o.cor !== '#fdf6e6') uniao(l, o); }; F.casa(t, 0, 0, {}); t.uniao = uniao; janelaDoOitao(t); }) }], s: naCasa(ts => ts.mancha(S.casa(0, 0), g.MVP.COR_SOMBRA, chapa)) };
  /** Boca da chaminé, em px do lote, contada do apoio da casinha. */
  const boca = P(CASA.x + .7, CASA.y + CASA.d / 2 - .13, CASA.cume + .44); g.MVP.BOCA_DA_CHAMINE = [boca[0] - meio[0], boca[1] - meio[1]].map(Math.round);

  // ---------- fumaça: bolinhas que sobem, crescem e somem, em volta fechada. O apoio é o mesmo da casinha: ela cai sozinha na chaminé ----------
  const NF = 8, NB = 3;
  function fumaca(t, i) { const bolas = []; for (let b = 0; b < NB; b++) { const k = ((i / NF + b) / NB) % 1, some = k > .7 ? 1 - (k - .7) / .3 : 1; bolas.push([k, 4 + 46 * k ** 1.2 + 5 * Math.sin(k * 5), -5 - 92 * k, (5 + 13 * Math.min(1, k * 1.6)) * some ** .7]); }
    for (const [k, x, y, r] of bolas) { if (r < 2.5) continue; const f = [elipse(x, y, r, r * .84)]; if (k > .2) f.push(elipse(x + r * .85, y + r * .18, r * .62, r * .54)); if (k > .42) f.push(elipse(x - r * .7, y + r * .26, r * .5, r * .42)); t.uniao(f, { cor: '#fdf6e6', w: 1.8, traco: '#b9a48f', r: 0, trem: .3 }); } }
  LISTA['cenario/fumaca'] = { modo: 'animada', ms: 190, area: [180, 460, 90, 430], quadros: Array.from({ length: NF }, (_, i) => ({ semente: 4, d: t => { t.c.translate(...g.MVP.BOCA_DA_CHAMINE); fumaca(t, i); } })) };

  // ---------- placa: tábua de frente para quem olha, com a área de escrita lisa ----------
  g.MVP.AREA_DA_PLACA = { x: -56, y: -82, largura: 112, altura: 40 };
  LISTA['cenario/placa'] = { modo: 'parada', area: [260, 220, 130, 170], s: sombras(sCaixa(-.42, .28, .1, .1, .5), sCaixa(.28, -.42, .1, .1, .5)), quadros: [{ semente: 6, d: t => {
    for (const x of [-40, 38]) t.forma([[x - 6, -89], [x, -95], [x + 6, -89], [x + 6, 0], [x, 4], [x - 6, 0]], { cor: '#b8906a', r: 1.5, w: 2.2, sombra: [[[x + 1, -120], [x + 10, -120], [x + 10, 8], [x + 1, 8]]], curvaS: false });
    t.c.save(); t.c.translate(0, 17);
    const cor = '#e9d2aa'; t.forma([[-68, -50], [68, -52], [67, -46], [-67, -44]], { cor: sombra(cor), r: 1, w: 2 });
    t.forma([[-68, -103], [-20, -105], [30, -104], [68, -106], [66, -88], [69, -72], [67, -51], [10, -50], [-67, -49], [-69, -70], [-66, -86]], { cor, r: 3, dentro: () => { t.linha([[-68, -99], [68, -101.5]], { w: 3, cor: '#f9ebcd' }); for (const [a, b, m, n] of [[-60, -53, 13, 6], [62, -96, 10, 6]]) t.mancha(bolha(t.r, a, b, m, n), '#d8bb8c', { trem: .2 }); } });
    t.linha([[-67, -77], [-50, -77.6]], { w: 1.2, cor: '#a88660' }); t.linha([[50, -78], [68, -78]], { w: 1.2, cor: '#a88660' }); for (const [a, b] of [[-61, -95], [-61, -58], [60, -96], [60, -59]]) { t.forma(elipse(a, b, 2.6, 2.6), { cor: '#8f979c', r: 0, w: 1.3, trem: .1 }); } t.c.restore();
    capim(t, -42, 4, 1, '#a8b272', 4); capim(t, 41, 4, .85, '#cdb978', 3); } }] };
})(window);
