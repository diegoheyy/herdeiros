// As outras duas casas da sede: o barraco (nível 1) e a casa com varanda (nível 3). A do meio é a casinha, em cenario.js.
// São a mesma família: parede creme, barrado e porta azuis, telha de barro, jardineira. Medidas em quadrados, contadas do
// apoio da casinha (0, 0). A boca da chaminé cai no mesmo ponto da tela nas três: a fumaça é uma figura só.
(function (g) {
  const { P, COR: C, ZH } = g.CENA; const { sombra, luz, varia, mistura, elipse, curva } = g.T; const { LISTA, chapa, bolha, sombras, sCaixa, caixa, em, capim, circ, BOCA_DA_CHAMINE: BOCA } = g.MVP; const PI = Math.PI;
  const MOLD = '#fbf3e0', VIDRO = '#dfe9dd';

  // ---------- blocos de casa. Q é a projeção: a do barraco entorta ----------
  const ret = (p, a0, a1, z0, z1) => [p(a0, z1), p(a1, z1), p(a1, z0), p(a0, z0)];
  const naFrente = (Q, y) => (a, z) => Q(a, y, z), noLado = (Q, x) => (a, z) => Q(x, a, z);
  const area = (t, pts, cor) => t.mancha(pts, cor, chapa);
  const multiplica = (t, f) => { t.c.save(); t.c.globalCompositeOperation = 'multiply'; f(); t.c.restore(); };
  const flor = (t, x, y, i, k = 1) => t.uniao([elipse(x, y, 5.2 * k, 4.8 * k)], { cor: [C.folha, '#e39a86', C.folhaClara, C.branco, '#e39a86', C.folha, C.milho][i % 7], w: 1.3, r: 0 });

  /** Janela com veneziana aberta, igual à da casinha. */
  function janela(t, p, a0, a1, z0, z1, lado, o = {}) { const f = lado ? c => sombra(c) : c => c, s = Math.sign(a1 - a0), L = Math.abs(a1 - a0), m = L * (o.folha ?? .42);
    if (o.folha !== 0) for (const [b0, b1] of [[a0 - s * m, a0], [a1, a1 + s * m]]) { t.forma(ret(p, b0, b1, z0, z1), { cor: f(C.azulForte), r: 1.5, w: 1.9 }); for (let i = 1; i < 6; i++) { const z = z0 + (z1 - z0) * i / 6; t.linha([p(b0 + s * m * .16, z), p(b1 - s * m * .16, z)], { w: 1 }); } }
    t.forma(ret(p, a0 - s * .04, a1 + s * .04, z0 - .04, z1 + .04), { cor: f(MOLD), r: 1, w: 1.9 });
    t.forma(ret(p, a0 + s * .03, a1 - s * .03, z0 + .03, z1 - .03), { cor: f(VIDRO), r: 1, w: 1.4, luz: [[p(a0, z1), p(a0 + s * L * .5, z1), p(a0, z0 + .1)]], corL: f('#fdf1c4') });
    const c = (a0 + a1) / 2; for (const l of [[p(c, z0 + .03), p(c, z1 - .03)], [p(a0 + s * .03, (z0 + z1) / 2), p(a1 - s * .03, (z0 + z1) / 2)]]) { t.linha(l, { w: 3.2 }); t.linha(l, { w: 1.4, cor: f(MOLD) }); } }
  function jardineira(t, p, a0, a1, z) { t.forma(ret(p, a0, a1, z, z + .14), { cor: C.madeira, r: 1.5, w: 1.9 }); const n = Math.round((a1 - a0) / .088); for (let i = 0; i < n; i++) { const q = p(a0 + .045 + i * (a1 - a0 - .09) / (n - 1), z + .18 + (i % 2) * .05); flor(t, q[0], q[1], i); } }

  /** Telhas de barro sobre a água T(a, s): a ao longo da beira, s de 0 (beira) a 1 (alto). Mesmo desenho da casinha. */
  function telhas(t, T, a0, a1, NR, NC, o = {}) { const r = t.r, du = (a1 - a0) / NC;
    t.forma([T(a0, 0), T(a1, 0), T(a1, 1), T(a0, 1)], { cor: C.telhaEsc, r: 1, w: t.W });
    for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { if (o.falta?.(j, i)) continue; let s0 = j / NR - .035 * 7 / NR, s1 = (j + 1) / NR + .01, x0 = a0 + i * du, x1 = x0 + du, sk = 0; if (o.velha && r() < .28) { sk = (r() - .5) * .07; s0 -= r() * .05; }
      const base = varia(r() < .22 ? C.telhaClara : r() < .2 ? C.telhaEsc : C.telha, r, o.velha ? 11 : 7), c = o.velha && r() < .3 ? mistura(base, '#a89a84', .45) : base; const A = T(x0 + sk, s0 + .35 / NR), B = T(x1 + sk, s0 + .35 / NR), M = T((x0 + x1) / 2 + sk, s0 - .08 / NR);
      t.forma([T(x0, s1), ...curva([A, M, B], false, 5), T(x1, s1)], { cor: c, r: 0, w: 1.35, trem: .35, sombra: [[T(x0 + du * .68, s1), T(x0 + du * .68, s0 - .05), T(x1 + .03, s0 - .05), T(x1 + .03, s1)]], curvaS: false }); }
    t.linha([T(a0, 0), T(a0, 1)], { w: t.W }); t.linha([T(a1, 0), T(a1, 1)], { w: 2.2 }); }
  function cumeeira(t, T, a0, a1, n, o = {}) { for (let i = 0; i < n; i++) { if (o.falta?.(i)) continue; const u = a0 + i * (a1 - a0) / n, A = T(u, 1), B = T(u + (a1 - a0) / n + .03, 1), d = o.velha ? (t.r() - .5) * 4 : 0; t.forma([[A[0], A[1] - 7 + d], [B[0], B[1] - 7 - d], [B[0], B[1] + 6 - d], [A[0], A[1] + 6 + d]], { cor: varia(C.telhaClara, t.r, 6), r: 4, w: 1.8 }); } }
  /** Tábua da beira do telhado, no lado do oitão. pts = quebra da linha, de trás para a frente. */
  const beira = (t, pts, cor, h = 9) => t.forma([...pts, ...pts.map(([x, y]) => [x, y + h]).reverse()], { cor, r: 1, w: 2.2 });

  // ================= casa com varanda =================
  // A casinha que cresceu: mais larga, o telhado desce numa segunda água sobre a varanda.
  {
    const X0 = -1.75, X1 = 2.1, YF = .46, YB = -1.45, YR = -.42, HF = 1.95, HB = 1.72, CUME = 2.66, PISO = .15, YV = .96, HV = 1.66;
    const fy = naFrente(P, YF), fx = noLado(P, X1), fv = naFrente(P, YV);
    const poste = (t, x, y, z0, z1, l = .055) => { const a = P(x - l, y + l, z0), b = P(x + l, y + l, z0), c = P(x + l, y - l, z0), H = (z1 - z0) * ZH, sobe = q => [q[0], q[1] - H]; t.forma([a, b, sobe(b), sobe(a)], { cor: MOLD, w: 0, r: 0, trem: 0 }); t.forma([b, c, sobe(c), sobe(b)], { cor: sombra(MOLD), w: 0, r: 0, trem: 0 }); t.linha([b, sobe(b)], { w: 1.1, trem: .3 }); t.forma([a, b, c, sobe(c), sobe(b), sobe(a)], { w: 2.1, r: 1 }); };
    /** Guarda-corpo de ripas, entre dois pontos do chão da varanda. */
    function guarda(t, a, b, lado) { const cor = lado ? sombra(MOLD) : MOLD, n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .115), pt = (k, z) => P(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, PISO + z);
      for (let i = 1; i < n; i++) { const p = pt(i / n, .07), q = pt(i / n, .42); t.linha([p, q], { w: 4.6, trem: .2 }); t.linha([p, q], { w: 2.2, cor, trem: .2 }); }
      for (const [z, h] of [[.07, .06], [.4, .075]]) t.forma([pt(0, z + h), pt(1, z + h), pt(1, z), pt(0, z)], { cor, r: 1, w: 1.8 }); }
    function vaso(t, x, y, z, k, tipo) { const [X, Y] = P(x, y, z); t.forma([[X - 9 * k, Y - 17 * k], [X + 9 * k, Y - 17 * k], [X + 6.5 * k, Y], [X, Y + 2.4 * k], [X - 6.5 * k, Y]], { cor: C.telha, r: 1.5, w: 1.9, sombra: [[[X + 2, Y - 30], [X + 20, Y - 30], [X + 20, Y + 9], [X + 2, Y + 9]]], curvaS: false });
      if (tipo === 'folha') { for (const u of [-1, 1, -.55, .55, 0]) t.folha(X + u * 3, Y - 16 * k, -PI / 2 + u * .85, (31 - Math.abs(u) * 6) * k, 5.4 * k, varia(C.folha, t.r, 10), { k: u * .4, w: 1.4 }); }
      else { t.uniao([elipse(X - 7 * k, Y - 21 * k, 8 * k, 7 * k), elipse(X + 7 * k, Y - 21 * k, 8 * k, 7 * k), elipse(X, Y - 27 * k, 9 * k, 8 * k)], { cor: C.folha, r: 0, w: 1.7 }); for (const [a, b, i] of [[-8, -22, 1], [1, -30, 3], [9, -21, 1], [0, -20, 6]]) t.forma(elipse(X + a * k, Y + b * k, 3.6 * k, 3.4 * k), { cor: ['', '#e39a86', '', C.branco, '', '', C.milho][i], r: 0, w: 1.1 }); }
      t.forma([[X - 10.5 * k, Y - 19 * k], [X + 10.5 * k, Y - 19 * k], [X + 10 * k, Y - 14.5 * k], [X - 10 * k, Y - 14.5 * k]], { cor: C.telhaClara, r: 1, w: 1.6 }); }
    /** Rede listrada, pendurada de um esteio ao outro. */
    function rede(t, x0, x1, y) { const a = P(x0, y, 1.02), b = P(x1, y, 1.02), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 40], k = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      const c0 = [a[0] + 11, a[1] + 21], c1 = [b[0] - 11, b[1] + 19]; for (const [p, q] of [[a, c0], [b, c1]]) for (const d of [-3, 5]) t.linha([p, [q[0], q[1] + d]], { w: 1.1, trem: .2 });
      const cima = curva([c0, [k(c0, c1, .3)[0], m[1] - 3], [k(c0, c1, .7)[0], m[1] + 1], c1], false, 8), baixo = cima.map(([x, y], i) => [x, y + 3 + 15 * Math.sin(PI * i / (cima.length - 1))]);
      t.forma([...cima, ...baixo.reverse()], { cor: '#f3dfb9', r: 1, w: 2, dentro: () => { for (let i = 0; i < 6; i++) { const q = k(c0, c1, .1 + i * .16); t.mancha([[q[0] - 3, q[1] - 10], [q[0] + 3, q[1] - 10], [q[0] + 4, q[1] + 60], [q[0] - 2, q[1] + 60]], i % 2 ? C.azul : '#d98873', chapa); } multiplica(t, () => area(t, [...cima.map(([x, y]) => [x, y + 11]), [c1[0], c1[1] + 70], [c0[0], c0[1] + 70]], '#dccde0')); } }); }

    /** Janelinha de sótão na água de cima. x = meio; y = plano da frente; m = meia largura. */
    function mansarda(t, x, y, m, alto) { const zt = yy => ZKr(yy), base = zt(y) - .02, zp = base + .31, zc = zp + .17, q = naFrente(P, y), y1 = yDo(zp), y2 = yDo(zc), e = .07;
      t.forma([P(x + m, y, base), P(x + m, y, zp), P(x + m, y1, zp)], { cor: sombra(C.parede), r: .5, w: 1.9 });
      t.forma([q(x - m, base), q(x - m, zp), q(x, zc), q(x + m, zp), q(x + m, base)], { cor: C.parede, r: 1, w: 2 }); t.forma(ret(q, x - .17, x + .17, base + .07, zp + .03), { cor: MOLD, r: 1, w: 1.8 }); t.forma(ret(q, x - .12, x + .12, base + .11, zp - .01), { cor: VIDRO, r: 1, w: 1.3, luz: [[q(x - .12, zp), q(x + .03, zp), q(x - .12, base + .1)]], corL: '#fdf1c4' }); t.linha([q(x, base + .11), q(x, zp - .01)], { w: 1.8 });
      const k = .17 / m * e; for (const s of [-1, 1]) { const A = P(x + s * (m + e), y + .08, zp - k + .03), B = P(x, y + .08, zc + .03), D = P(x, y2 - .03, zc + .03), F = P(x + s * (m + e), yDo(zp - k) + .02, zp - k + .03); t.forma([A, B, D, F], { cor: s < 0 ? C.telhaClara : sombra(C.telha, .8), r: 1, w: 2, dentro: () => { const n = 4, l = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; for (let i = 1; i < n; i++) t.linha([l(A, F, i / n), l(B, D, i / n)], { w: 1.2 }); t.linha([l(A, B, .5), l(F, D, .5)], { w: 1.2 }); } }); }
      const c0 = P(x, y + .09, zc + .04), c1 = P(x, y2, zc + .04); t.linha([c0, c1], { w: 8.5 }); t.linha([c0, c1], { w: 5, cor: C.telhaClara }); }
    const YKt = YF + .06, ZKt = HF + .03, INC = (CUME - ZKt) / (YKt - YR), ZKr = y => ZKt + (YKt - y) * INC + .06, yDo = z => YKt - (z - ZKt - .06) / INC;

    const desenha = t => {
      // oitão do lado, em sombra
      t.forma([fx(YF, 0), fx(YF, HF), fx(YR, CUME - .1), fx(YB, HB), fx(YB, 0)], { cor: sombra(C.parede), r: 1, dentro: () => { area(t, ret(fx, YF + .1, YB - .1, -.1, .3), sombra(C.azul)); t.linha([fx(YF, .3), fx(YB, .3)], { w: 1.4 }); area(t, [fx(YF, HF), fx(YR, CUME - .1), fx(YB, HB), fx(YB, HB - .16), fx(YR, CUME - .32), fx(YF, HF - .2)], sombra(C.parede, 1.75)); } });
      janela(t, fx, YR + .3, YR - .3, .62, 1.18, true); { const q = fx(YR, 1.72); t.forma(elipse(q[0], q[1], 11, 14, -.2), { cor: sombra(MOLD), r: 0, w: 1.9 }); t.forma(elipse(q[0], q[1], 7, 9.5, -.2), { cor: sombra(C.azul), r: 0, w: 1.5 }); t.linha([[q[0] - 6, q[1] + 2], [q[0] + 6, q[1] - 3]], { w: 1.3 }); t.linha([[q[0], q[1] - 9], [q[0], q[1] + 9]], { w: 1.3 }); }
      // canteiro de flor no pé do oitão
      { const q = i => P(X1 + .12, YF - .3 - i * .17, .06); const l = []; for (let i = 0; i < 9; i++) { const [a, b] = q(i); l.push(elipse(a, b, 9.5, 8 + (i % 2) * 2)); } t.uniao(l, { cor: sombra(C.folhaClara, .55), r: 0, w: 2 }); for (let i = 0; i < 9; i++) { const [a, b] = q(i); t.linha([[a - 4, b + 3], [a, b + 5], [a + 4, b + 3]], { curva: true, w: 1.1, cor: C.folhaEsc }); t.forma(elipse(a + (i % 3) * 3 - 3, b - 5 + (i % 2) * 4, 4.2, 3.9), { cor: ['#e39a86', C.branco, C.milho][i % 3], r: 0, w: 1.2 }); } }
      // parede da frente, porta e janelas
      t.forma(ret(fy, X0, X1, 0, HF), { cor: C.parede, r: 1, dentro: () => { area(t, ret(fy, X0 - .1, X1 + .1, 0, PISO + .27), C.azul); t.linha([fy(X0, PISO + .27), fy(X1, PISO + .27)], { w: 1.4 }); } });
      const pa = -.34, pb = .2; t.forma(ret(fy, pa - .08, pb + .08, PISO, PISO + .99), { cor: MOLD, r: 1.5, w: 2 }); t.forma(ret(fy, pa, pb, PISO, PISO + .91), { cor: C.azulForte, r: 1, w: 1.8 }); for (let i = 1; i < 4; i++) t.linha([fy(pa + i * .135, PISO + .89), fy(pa + i * .135, PISO + .03)], { w: 1.1, falha: .02 }); t.linha([fy(pa, PISO + .5), fy(pb, PISO + .5)], { w: 1.4 }); { const q = fy(pb - .09, PISO + .46); t.forma(elipse(q[0], q[1], 3.4), { cor: C.milho, r: 0, w: 1.3 }); }
      janela(t, fy, -1.06, -.62, PISO + .4, PISO + .86); janela(t, fy, .9, 1.36, PISO + .4, PISO + .86); jardineira(t, fy, .84, 1.42, PISO + .24);
      multiplica(t, () => { t.c.save(); t.caminho(ret(fy, X0, X1, 0, HF)); t.c.clip(); area(t, [fy(X0 - .1, HF), fy(X1 + .1, HF), fy(X1 + .1, 1.0), fy(X0 + .22, 1.0), fy(X0 + .02, .7)], '#d9d0dc'); t.c.restore(); });
      // piso de tábua, com pé de pedra
      caixa(t, X0, YF, 0, X1 - X0, YV - YF + .1, PISO, C.madeiraClara, { esq: '#cfc4b4', dir: sombra('#c9bdae'), w: 2.3, wi: 1.4, dentro: ({ topo, esq }) => { for (let i = 1; i < 4; i++) { const y = YF + (YV + .1 - YF) * i / 4; t.linha([P(X0, y, PISO), P(X1, y, PISO)], { w: 1, cor: '#b08a62' }); } for (let i = 0; i < 9; i++) { const x = X0 + .2 + i * .44; t.linha([P(x, YV + .1, PISO), P(x + .02, YV + .1, 0)], { w: 1.2, cor: '#93836f' }); } multiplica(t, () => area(t, [P(X0, YF, PISO), P(X1, YF, PISO), P(X1, YF + .22, PISO), P(X0 + .22, YF + .22, PISO)], '#d9d0dc')); } });
      vaso(t, .98, .7, PISO, .9, 'folha'); vaso(t, 1.84, .62, PISO, .95, 'flor');
      // guarda-corpo, esteios e viga
      const E = [X0 + .08, -.62, .8, X1 - .1]; poste(t, X1 - .1, YF + .06, PISO, 1.75); guarda(t, [X1 - .1, YF + .1], [X1 - .1, YV], true); guarda(t, [E[2], YV], [E[3], YV]); for (const x of E) poste(t, x, YV, PISO, HV); rede(t, E[0] + .05, E[1] - .05, YV);
      t.forma(ret(fv, X0 - .02, X1 + .02, HV - .06, HV + .07), { cor: C.madeiraClara, r: 1, w: 2 });
      // degrau
      caixa(t, -.5, YV + .1, 0, .94, .2, .09, '#e3d8c4', { w: 2.2, wi: 1.3 });
      // telhado: beira do oitão, água da varanda, água de cima
      const xe0 = X0 - .17, xe1 = X1 + .2, up = .06, YE = YV + .2, ZE = HV - .01, YK = YF + .06, ZK = HF + .03, YT = YB - .15, ZT = HB - .1;
      const alto = (a, s) => P(a, YK + (YR - YK) * s, ZK + (CUME - ZK) * s + up), varanda = (a, s) => P(a, YE + (YK - YE) * s, ZE + (ZK - ZE) * s + up);
      beira(t, [P(xe1, YT, ZT + up), alto(xe1, 1)], sombra(C.madeira)); beira(t, [alto(xe1, 1), alto(xe1, 0), varanda(xe1, 0)], sombra(C.madeiraClara), 10);
      telhas(t, varanda, xe0, xe1, 3, 22); telhas(t, alto, xe0, xe1, 6, 22); multiplica(t, () => area(t, [varanda(xe0, 1), varanda(xe1, 1), varanda(xe1, .84), varanda(xe0, .84)], '#d8c9d6')); cumeeira(t, alto, xe0, xe1, 15);
      mansarda(t, 1.05, .34, .29, alto);
      // chaminé: a mesma da casinha, na água da frente
      { const h = .1, l = .4, y = -.12, x = y + BOCA[0] / 64, z = (32 * (x + y) - BOCA[1]) / ZH, b = P(x, y, 0); const cz = z - .82; caixa(t, x - .15, y - .15, cz, .3, .3, .72, '#e2c4a4', { w: 2.3, dentro: () => { for (const [k, d] of [[.3, 0], [.5, .1], [.68, 0]]) { const q = P(x - .15 + d, y + .15, cz + k); t.linha([q, [q[0] + 8, q[1] + 4]], { w: 1.3, cor: '#a9805f' }); } } }); caixa(t, x - .2, y - .2, z - h, l, l, h, '#cfa58a', { w: 2.3 }); const boca = circ(x, y, .1, z); t.forma(boca, { cor: '#6d5a52', r: 0, w: 1.4 }); t.forma([P(x - .22, y + .19, cz + .02), P(x + .2, y + .19, cz + .02), P(x + .2, y + .19, cz - .05), P(x - .22, y + .19, cz - .05)], { cor: '#c3b9ae', r: 1, w: 1.5 }); }
      // vasos do chão, dos dois lados do degrau
      vaso(t, -.74, YV + .24, 0, .95, 'flor'); vaso(t, .7, YV + .24, 0, .95, 'flor'); em(t, ...P(X1 + .06, YV + .05), 0, () => capim(t, 0, 2, .7, '#a3b077', 3)); em(t, ...P(X0 + .02, YV + .16), 0, () => capim(t, 0, 2, .7, '#a3b077', 3)); };
    const pt = [[X0, YR, CUME], [X1 + .2, YR, CUME]].map(([x, y, z]) => P(x + z * g.CENA.SOMBRA[0], y + z * g.CENA.SOMBRA[1]));
    LISTA['cenario/casaVaranda'] = { modo: 'parada', novo: true, soSombraVisivel: true, area: [760, 600, 350, 390], quadros: [{ semente: 77, d: desenha }], s: sombras(g.T.casco([...sCaixa(X0, YB, X1 - X0, YF - YB, HB), ...sCaixa(X0, YB, X1 - X0, YV - YB + .1, HV), ...pt])) };
    // ================= sobrado (nível 4) e casarão (nível 5): a mesma casa, que ganhou um andar =================
    function grande(o) {
      const { X0, X1, YF, YB, YV, XA, CUME, nome, area: ar, semente } = o;
      const YM = (YF + YB) / 2, H1 = 1.5, L1 = 1.62, HF = 2.95, HB = HF - .12;
      const fy = naFrente(P, YF), fx = noLado(P, X1), fv = naFrente(P, YV);
      const chaoDeTabua = (t, x0, y0, x1, y1) => caixa(t, x0, y0, 0, x1 - x0, y1 - y0, PISO, C.madeiraClara, { esq: '#cfc4b4', dir: sombra('#c9bdae'), w: 2.3, wi: 1.4, dentro: () => { for (let y = y0 + .16; y < y1; y += .18) t.linha([P(x0, y, PISO), P(x1, y, PISO)], { w: 1, cor: '#b08a62' }); } });
      const canteiro = (t, ax, ay, bx, by, n) => { const l = [], q = i => P(ax + (bx - ax) * i / (n - 1), ay + (by - ay) * i / (n - 1), .06); for (let i = 0; i < n; i++) { const [a, b] = q(i); l.push(elipse(a, b, 10, 8 + (i % 2) * 2)); } t.uniao(l, { cor: C.folhaClara, r: 0, w: 2 }); for (let i = 0; i < n; i++) { const [a, b] = q(i); t.forma(elipse(a + (i % 3) * 3 - 3, b - 5 + (i % 2) * 4, 4.6, 4.2), { cor: ['#e39a86', C.branco, C.milho, C.vermelho][i % 4], r: 0, w: 1.2 }); } };
      const arbusto = (t, x, y, k = 1) => { const [a, b] = P(x, y, 0); t.uniao([elipse(a - 12 * k, b - 12 * k, 14 * k, 13 * k), elipse(a + 12 * k, b - 11 * k, 13 * k, 12 * k), elipse(a, b - 24 * k, 16 * k, 14 * k)], { cor: C.folha, r: 0, w: 2 }); for (const [u, v] of [[-10, -18], [8, -26], [12, -8], [-2, -10]]) t.forma(elipse(a + u * k, b + v * k, 3.4 * k), { cor: '#e39a86', r: 0, w: 1.1 }); };
      const chamine = t => { const l = .4, y = -.12, x = y + BOCA[0] / 64, z = (32 * (x + y) - BOCA[1]) / ZH + (CUME - 2.66), cz = z - .82; caixa(t, x - .15, y - .15, cz, .3, .3, .72, '#e2c4a4', { w: 2.3 }); caixa(t, x - .2, y - .2, z - .1, l, l, .1, '#cfa58a', { w: 2.3 }); t.forma(circ(x, y, .1, z), { cor: '#6d5a52', r: 0, w: 1.4 }); };
      const porta = (t, p, pa, pb, z, alta = .95) => { t.forma(ret(p, pa - .08, pb + .08, z, z + alta + .08), { cor: MOLD, r: 1.5, w: 2 }); t.forma(ret(p, pa, pb, z, z + alta), { cor: C.azulForte, r: 1, w: 1.8 }); for (let i = 1; i < 4; i++) { const u = pa + (pb - pa) * i / 4; t.linha([p(u, z + alta - .02), p(u, z + .03)], { w: 1.1 }); } const q = p(pb - .09, z + .46); t.forma(elipse(q[0], q[1], 3.4), { cor: C.milho, r: 0, w: 1.3 }); };
      const redondo = (t, z) => { const q = fx(YR, z); t.forma(elipse(q[0], q[1], 11, 14, -.2), { cor: sombra(MOLD), r: 0, w: 1.9 }); t.forma(elipse(q[0], q[1], 7, 9.5, -.2), { cor: sombra(C.azul), r: 0, w: 1.5 }); t.linha([[q[0], q[1] - 9], [q[0], q[1] + 9]], { w: 1.3 }); };
      const desenha = t => {
        if (o.jardim) { canteiro(t, X0 - .12, YB + .2, X0 - .12, YV - .1, 12); arbusto(t, X0 - .12, YB - .02, 1.15); }
        // oitão: dois andares na sombra
        t.forma([fx(YF, 0), fx(YF, HF), fx(YR, CUME - .1), fx(YB, HB), fx(YB, 0)], { cor: sombra(C.parede), r: 1, dentro: () => { area(t, ret(fx, YF + .1, YB - .1, -.1, .3), sombra(C.azul)); t.linha([fx(YF, .3), fx(YB, .3)], { w: 1.4 }); area(t, ret(fx, YF + .1, YB - .1, H1, L1), sombra(MOLD)); t.linha([fx(YF, H1), fx(YB, H1)], { w: 1.4 }); t.linha([fx(YF, L1), fx(YB, L1)], { w: 1.4 }); area(t, [fx(YF, HF), fx(YR, CUME - .1), fx(YB, HB), fx(YB, HB - .16), fx(YR, CUME - .32), fx(YF, HF - .2)], sombra(C.parede, 1.75)); } });
        for (const y of o.janelasDoLado) { janela(t, fx, y + .24, y - .24, .55, 1.12, true); janela(t, fx, y + .24, y - .24, 1.98, 2.52, true); }
        redondo(t, CUME - .52);
        // térreo
        t.forma(ret(fy, X0, X1, 0, H1), { cor: C.parede, r: 1, dentro: () => { area(t, ret(fy, X0 - .1, X1 + .1, 0, PISO + .27), C.azul); t.linha([fy(X0, PISO + .27), fy(X1, PISO + .27)], { w: 1.4 }); } });
        porta(t, fy, -.3, .24, PISO); for (const a of o.janelas) { janela(t, fy, a, a + .42, PISO + .42, PISO + .9); jardineira(t, fy, a - .05, a + .47, PISO + .25); }
        multiplica(t, () => area(t, ret(fy, X0, X1, .92, H1), '#d9d0dc'));
        // andar de cima
        t.forma(ret(fy, X0, X1, H1, HF), { cor: C.parede, r: 1, dentro: () => { area(t, ret(fy, X0 - .1, X1 + .1, H1, L1), MOLD); t.linha([fy(X0, L1), fy(X1, L1)], { w: 1.4 }); multiplica(t, () => area(t, ret(fy, X0, X1, HF - .3, HF), '#d9d0dc')); } });
        porta(t, fy, -.24, .2, L1, .88); for (const a of o.janelas) janela(t, fy, a, a + .42, L1 + .34, L1 + .82);
        // piso da varanda (e do lado, no casarão)
        if (XA) { chaoDeTabua(t, X1, YB + .2, XA, YV + .1); }
        chaoDeTabua(t, X0, YF, X1, YV + .1);
        multiplica(t, () => area(t, [P(X0, YF, PISO), P(X1, YF, PISO), P(X1, YF + .22, PISO), P(X0 + .22, YF + .22, PISO)], '#d9d0dc'));
        vaso(t, X0 + .2, .66, PISO, .9, 'folha'); vaso(t, X1 - .3, .66, PISO, .95, 'flor');
        const E = o.esteios;
        if (XA) { for (const y of [YB + .26, YM]) poste(t, XA - .06, y, PISO, H1); guarda(t, [XA - .06, YB + .26], [XA - .06, YV], true); }
        else guarda(t, [X1 - .06, YF + .1], [X1 - .06, YV], true);
        guarda(t, [E[0], YV], [E[1], YV]); guarda(t, [E[2], YV], [E[3], YV]);
        for (const x of E) poste(t, x, YV, PISO, H1); if (XA) poste(t, XA - .06, YV, PISO, H1);
        if (XA) {
          // alpendre em volta: uma saia de telha na frente e no lado
          const AZ = 1.52, naFre = (a, s) => P(a, YV + .2 + (YF - YV - .2) * s, AZ + .34 * s), doLado = (b, s) => P(XA + .2 + (X1 - XA - .2) * s, b, AZ + .34 * s);
          telhas(t, (a, s) => doLado(-a, s), -YF, -(YB + .1), 3, 12);
          t.forma(ret(noLado(P, XA + .02), YV, YB + .2, H1 - .08, H1 + .04), { cor: sombra(C.madeiraClara), r: 1, w: 1.8 });
          telhas(t, naFre, X0 - .16, X1, 3, 22);
          t.forma([naFre(X1, 0), P(XA + .2, YV + .2, AZ), P(X1, YF, AZ + .34)], { cor: C.telha, r: 1, w: 2 });
          t.linha([P(XA + .2, YV + .2, AZ), P(X1, YF, AZ + .34)], { w: 6 }); t.linha([P(XA + .2, YV + .2, AZ), P(X1, YF, AZ + .34)], { w: 3, cor: C.telhaClara });
          t.forma(ret(fv, X0 - .02, XA, H1 - .09, H1 + .03), { cor: C.madeiraClara, r: 1, w: 2 });
        } else {
          // sacada: a laje da varanda e o guarda-corpo de cima
          caixa(t, X0, YF, H1, X1 - X0, YV - YF + .06, .12, C.madeiraClara, { esq: MOLD, dir: sombra(MOLD), w: 2.3, wi: 1.4 });
          const g2 = (a, b, lado) => { const cor = lado ? sombra(MOLD) : MOLD, n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12), pt = (k, z) => P(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, L1 + z); for (let i = 0; i <= n; i++) { const p = pt(i / n, 0), q = pt(i / n, .4); t.linha([p, q], { w: 4.6, trem: .2 }); t.linha([p, q], { w: 2.2, cor, trem: .2 }); } t.forma([pt(0, .46), pt(1, .46), pt(1, .38), pt(0, .38)], { cor, r: 1, w: 1.8 }); };
          g2([X0 + .05, YF + .05], [X0 + .05, YV], false); g2([X1 - .05, YF + .05], [X1 - .05, YV], true); g2([X0 + .05, YV], [X1 - .05, YV], false);
          vaso(t, X0 + .35, YV - .18, L1, .7, 'flor'); vaso(t, X1 - .35, YV - .18, L1, .7, 'flor');
        }
        caixa(t, -.5, YV + .1, 0, .94, .2, .09, '#e3d8c4', { w: 2.2, wi: 1.3 });
        // telhado de cima
        const xe0 = X0 - .17, xe1 = X1 + .2, YE = YF + .28, ZE = HF - .08, YT = YB - .15, ZT = HB - .1, alto = (a, s) => P(a, YE + (YR - YE) * s, ZE + (CUME - ZE) * s + .06);
        beira(t, [P(xe1, YT, ZT + .06), alto(xe1, 1)], sombra(C.madeira)); beira(t, [alto(xe1, 1), alto(xe1, 0)], sombra(C.madeiraClara), 10);
        telhas(t, alto, xe0, xe1, o.fiadas, 22); cumeeira(t, alto, xe0, xe1, 15);
        if (o.frontao) { // frontão no meio do telhado, com janela redonda
          const m = .62, x = -.03, y = YF + .06, z0 = HF - .06, zp = z0 + .3, zc = zp + .42, q = naFrente(P, y), fundo = YF - .75;
          for (const s of [-1, 1]) t.forma([P(x + s * (m + .1), y + .1, zp - .05), P(x, y + .1, zc + .06), P(x, fundo, zc + .06), P(x + s * (m + .1), fundo + .3, zp - .05)], { cor: s < 0 ? C.telhaClara : sombra(C.telha, .8), r: 1, w: 2.2 });
          t.forma([q(x - m, z0), q(x - m, zp), q(x, zc), q(x + m, zp), q(x + m, z0)], { cor: C.parede, r: 1, w: 2.2 });
          const c = q(x, z0 + .33); t.forma(elipse(c[0], c[1], 17, 18), { cor: MOLD, r: 0, w: 2 }); t.forma(elipse(c[0], c[1], 11, 12), { cor: VIDRO, r: 0, w: 1.4 }); t.linha([[c[0] - 11, c[1]], [c[0] + 11, c[1]]], { w: 1.6 }); t.linha([[c[0], c[1] - 12], [c[0], c[1] + 12]], { w: 1.6 });
          for (const s of [-1, 1]) { const l = [q(x + s * (m + .1), zp - .06), q(x, zc + .05)]; t.linha(l, { w: 9 }); t.linha(l, { w: 5, cor: MOLD }); }
        }
        chamine(t);
        vaso(t, -.74, YV + .24, 0, .95, 'flor'); vaso(t, .7, YV + .24, 0, .95, 'flor');
        if (o.jardim) { canteiro(t, X0 + .1, YV + .24, -1.05, YV + .24, 6); canteiro(t, 1.0, YV + .24, XA - .25, YV + .24, 8); arbusto(t, XA + .02, YV + .06, .9); arbusto(t, X0 - .12, YV + .1, .95); canteiro(t, XA + .1, YV - .4, XA + .1, YB + .5, 8); }
        else { em(t, ...P(X1 + .06, YV + .05), 0, () => capim(t, 0, 2, .7, '#a3b077', 3)); em(t, ...P(X0 + .02, YV + .16), 0, () => capim(t, 0, 2, .7, '#a3b077', 3)); }
      };
      const cume = [[X0, YR, CUME], [X1 + .2, YR, CUME]].map(([x, y, z]) => P(x + z * g.CENA.SOMBRA[0], y + z * g.CENA.SOMBRA[1]));
      LISTA[nome] = { modo: 'parada', depois: true, grupo: 'sede', novo: true, soSombraVisivel: true, area: ar, quadros: [{ semente, d: desenha }], s: sombras(g.T.casco([...sCaixa(X0, YB, (XA || X1) - X0, YF - YB, HB), ...sCaixa(X0, YB, (XA || X1) - X0, YV - YB + .1, H1), ...cume])) };
    }
    grande({ nome: 'cenario/sobrado', semente: 78, X0: -1.75, X1: 2.1, YF: .46, YB: -1.45, YV: .96, CUME: 3.72, fiadas: 7, janelas: [-1.28, .82], janelasDoLado: [-.42], esteios: [-1.67, -.56, .5, 2.0], area: [880, 700, 350, 490] });
    grande({ nome: 'cenario/casarao', semente: 79, X0: -2.0, X1: 1.85, YF: .42, YB: -1.7, YV: .96, XA: 2.5, CUME: 3.9, fiadas: 8, janelas: [-1.7, -.98, .56, 1.24], janelasDoLado: [.0, -.95], esteios: [-1.92, -.56, .5, 1.8], frontao: true, jardim: true, area: [980, 760, 420, 520] });
  }

  // ================= barraco =================
  // Tábua remendada, telha faltando, cano de fogão torto. Já tem a porta azul e a flor na janela: é a mesma casa, antes.
  {
    const X0 = -1.2, X1 = 1.05, YF = .82, YB = -.82, H = 1.36, CUME = 2.08;
    const Q = (x, y, z = 0) => P(x + .055 * z + .02 * Math.sin(x * 3) * z, y, z - .035 * (x - X0) * (z > .4 ? 1 : 0));   // pende para a direita
    const fy = naFrente(Q, YF), fx = noLado(Q, X1); const MAD = ['#d9c6a3', '#c9b596', '#e6d8bb', '#bfae98', '#d2bd98', '#eadfc6', '#c4b08f'], MUSGO = '#a9ad83';
    /** Parede de tábuas em pé, de larguras diferentes. barra: altura da tinta azul que ficou em cada uma. */
    function tabuas(t, p, a0, a1, alt, lado, larg) { let a = a0, i = 0; const s = Math.sign(a1 - a0); while (s * (a1 - a) > .02) { const w = Math.min(larg[i % larg.length], s * (a1 - a)), b = a + s * w, c0 = MAD[(i * 3 + (lado ? 1 : 0)) % 7], c = lado ? sombra(c0) : c0, z0 = [0, .05, -.01, .03, 0, .07][i % 6]; const f = [p(a, alt(a)), p(b, alt(b)), p(b, z0), p(a, z0 + .02)];
        t.forma(f, { cor: c, r: 1, w: 1.7, trem: .5, dentro: () => { const zt = [.34, .22, .37, .12, .3, .27, .4][i % 7]; t.mancha([p(a - s * .02, zt), p(a + s * w * .5, zt - .05 + .1 * t.r()), p(b + s * .02, zt - .03), p(b + s * .02, -.1), p(a - s * .02, -.1)], lado ? sombra('#a9bcbd') : '#abc1c5', { curva: false, r: 1 }); if (i % 3 === 1) { const q = p((a + b) / 2, .05); t.mancha(bolha(t.r, q[0], q[1], 9, 7), lado ? sombra(MUSGO) : MUSGO, { trem: .2 }); }
          t.linha([p(a + s * .025, alt(a) - .05), p(a + s * .025, .1)], { w: 2, cor: luz(c, .55), trem: .3 }); const m = a + s * w * .6; t.linha([p(m, alt(m) - .2), p(m + .01, alt(m) * .45)], { w: 1, cor: sombra(c, 1.5), falha: .07 }); if (w > .17) t.linha(elipse(...p(m - s * .02, .62 + .13 * (i % 3)), 2.4, 4.4, 0, 0, 5.6), { w: 1, cor: sombra(c, 1.6) }); } });
        const q = p((a + b) / 2, .14); t.mancha(elipse(q[0], q[1], 1.3), C.traco, chapa); a = b; i++; } }
    const remendo = (t, p, a, b, z, zb, h, cor, w = 2) => { t.forma([p(a, z + h), p(b, zb + h), p(b, zb), p(a, z)], { cor, r: 1.2, w, dentro: () => t.linha([p(a, z + h - .025), p(b, zb + h - .025)], { w: 2.2, cor: luz(cor, .6) }) }); for (const [x, y] of [[a + (b - a) * .07, z + h / 2], [b - (b - a) * .07, zb + h / 2]]) { const q = p(x, y); t.mancha(elipse(q[0], q[1], 1.6), C.traco, chapa); } };
    /** Folha de zinco ondulada; pts = quatro cantos, o ondulado vai do primeiro lado ao oposto. */
    function zinco(t, [a, b, c, d], n, cor = '#b3c0c2') { const k = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; t.forma([a, b, c, d], { cor, r: 1.5, w: 2, dentro: () => { for (let i = 0; i < n; i++) { const u = (i + .55) / n, v = (i + .95) / n; area(t, [k(a, b, u), k(a, b, v), k(d, c, v), k(d, c, u)], sombra(cor, .75)); t.linha([k(a, b, (i + .25) / n), k(d, c, (i + .25) / n)], { w: 1.8, cor: '#dfe6e2', trem: .3 }); } const m = k(k(a, b, .75), k(d, c, .75), .72); t.mancha(bolha(t.r, m[0], m[1], 10, 6), C.ferrugem, { trem: .2 }); const n2 = k(k(a, b, .15), k(d, c, .15), .15); t.mancha(bolha(t.r, n2[0], n2[1], 6, 4), '#c58f6b', { trem: .2 }); } }); }

    const desenha = t => {
      // oitão, em sombra, com a lenha empilhada encostada nele
      const alt = y => H + (CUME - .12 - H) * (1 - Math.abs(y) / YF); tabuas(t, fx, YF, YB, alt, true, [.2, .16, .22, .15, .19, .24]); t.forma([fx(YF, 0), fx(YF, H), fx(0, CUME - .1), fx(YB, H), fx(YB, 0)], { w: 2.4, r: 1 });
      multiplica(t, () => area(t, [fx(YF, H), fx(0, CUME - .1), fx(YB, H), fx(YB, H - .15), fx(0, CUME - .3), fx(YF, H - .17)], '#d3c8d8'));
      // janelinha do lado, tapada com tábua em xis
      t.forma(ret(fx, .3, -.24, .62, 1.12), { cor: '#6f605a', r: 1.5, w: 2 }); remendo(t, fx, .4, -.36, .68, .9, .12, sombra('#d9c6a3')); remendo(t, fx, .4, -.36, .97, .74, .12, sombra('#c9b596'));
      for (const [a, z, k] of [[.46, .07, 1], [.27, .07, .95], [.08, .07, 1.05], [-.1, .07, .9], [.37, .2, .95], [.18, .2, 1], [-.02, .2, .92], [.27, .33, .95], [.08, .33, .9]]) { const q = P(X1 + .22, a, z); t.forma([[q[0], q[1] - 7.5 * k], [q[0] + 14, q[1] - 14.5 * k], [q[0] + 18, q[1] - 7], [q[0] + 14, q[1] + 1], [q[0], q[1] + 7.5 * k]], { cor: sombra('#b8906a'), r: 1, w: 1.7 }); t.forma(elipse(q[0], q[1], 6.8 * k, 7.6 * k), { cor: varia('#e4c79d', t.r, 8), r: 0, w: 1.7 }); t.linha(elipse(q[0], q[1], 3.4 * k, 3.9 * k, 0, .4, 5.6), { w: 1, cor: '#a9805a' }); }
      // frente
      tabuas(t, fy, X0, X1, () => H, false, [.19, .15, .23, .17, .2, .14, .21]); t.forma(ret(fy, X0, X1, 0, H), { w: 2.4, r: 1 }); multiplica(t, () => area(t, ret(fy, X0, X1, H - .24, H), '#d3c8d8'));
      // porta azul pendurada torta, com coração
      const pa = -.33, pb = .24; t.forma(ret(fy, pa - .07, pb + .07, 0, 1.06), { cor: '#cdbb9b', r: 1.5, w: 2 }); t.forma(ret(fy, pa, pb, .01, .99), { cor: '#5f504b', r: 1, w: 1.6 });
      t.forma([fy(pa + .01, .97), fy(pb - .01, .91), fy(pb + .035, -.03), fy(pa + .05, .02)], { cor: '#8fadb6', r: 1.5, w: 2, dentro: () => { t.mancha([fy(pa - .1, .2), fy(pa + .16, .26), fy(pa + .3, .1), fy(pb + .1, .2), fy(pb + .1, -.1), fy(pa - .1, -.1)], '#c0b096', { curva: false, r: 2 }); t.linha([fy(pa + .045, .92), fy(pa + .07, .1)], { w: 2.4, cor: '#c3d6da' }); } }); for (const k of [.18, .36]) t.linha([fy(pa + k, .95 - k * .1), fy(pa + .045 + k, .01)], { w: 1.2 });
      for (const [z0, z1] of [[.76, .71], [.2, .15]]) t.forma([fy(pa + .04, z0 + .07), fy(pb + .0, z1 + .07), fy(pb + .01, z1), fy(pa + .045, z0)], { cor: '#7c9fab', r: 1, w: 1.5 });
      { const q = fy(-.035, .55); em(t, q[0], q[1], .42, () => t.forma([[0, 7], [-7, 0], [-6, -6], [-1.5, -5.5], [0, -2.5], [1.5, -5.5], [6, -6], [7, 0]], { cor: '#5f504b', curva: true, w: 1.4 })); const m = fy(pb - .07, .44); t.forma(elipse(m[0], m[1], 3), { cor: C.milho, r: 0, w: 1.3 }); }
      // janela com cortina, uma folha só (caída) e a lata de flor no peitoril
      const a0 = .5, a1 = .87, z0 = .57, z1 = .99; t.forma(ret(fy, a0 - .05, a1 + .05, z0 - .05, z1 + .05), { cor: '#e2d2b2', r: 1, w: 1.9 }); t.forma(ret(fy, a0, a1, z0, z1), { cor: '#76665f', r: 1, w: 1.5, dentro: () => { for (const [b0, b1, m] of [[a0, a0 + .15, a0 + .03], [a1, a1 - .13, a1 - .02]]) t.forma([fy(b0, z1 + .02), fy(b1, z1 + .02), fy((b1 + m) / 2, z0 + .2), fy(m + (b1 - b0) * .25, z0 - .02), fy(b0, z0 - .02)], { cor: '#f0d7c4', r: 1, w: 1.3, dentro: () => { for (let i = 0; i < 3; i++) t.linha([fy(b0, z0 + .1 + i * .13), fy(b1, z0 + .12 + i * .13)], { w: 2, cor: '#d98873' }); } }); } });
      t.forma([fy(a1 + .06, z1 + .03), fy(a1 + .2, z1 - .06), fy(a1 + .17, z0 - .12), fy(a1 + .03, z0 - .02)], { cor: '#8fadb6', r: 1.5, w: 1.9 }); for (let i = 1; i < 5; i++) t.linha([fy(a1 + .055, z1 - i * .09), fy(a1 + .17, z1 - .07 - i * .09)], { w: 1 });
      t.forma(ret(fy, a0 - .1, a1 + .06, z0 - .12, z0 - .05), { cor: '#cdb38a', r: 1, w: 1.8 }); { const q = fy(a0 + .1, z0 - .05); t.forma([[q[0] - 6, q[1] - 12], [q[0] + 6, q[1] - 12], [q[0] + 5.5, q[1] + 1], [q[0] - 5.5, q[1] + 1]], { cor: '#cf6f5c', r: 1, w: 1.6 }); t.linha([[q[0] - 5, q[1] - 6], [q[0] + 5, q[1] - 6]], { w: 3, cor: '#fbf0cf' }); for (const [u, i] of [[-.55, 6], [.5, 3], [0, 1]]) { const f = [q[0] + u * 14, q[1] - 24 + Math.abs(u) * 9]; t.linha([[q[0], q[1] - 12], f], { w: 1.6, cor: C.folhaEsc }); flor(t, f[0], f[1], i, .95); } }
      // remendos da frente
      remendo(t, fy, X0 + .05, X0 + .68, .76, .92, .13, '#ead9b6'); remendo(t, fy, X0 + .1, X0 + .6, .52, .46, .12, '#c0b09c'); { const q = fy(X0 + .24, 1.08); }
      // degrau de tijolo solto
      caixa(t, -.4, YF + .03, 0, .66, .2, .08, '#c98d72', { w: 2, wi: 1.2, dentro: () => { for (const x of [-.18, .04]) t.linha([P(x, YF + .03, .08), P(x, YF + .23, .08), P(x, YF + .23, 0)], { w: 1.2 }); } });
      // telhado
      const xe0 = X0 - .17, xe1 = X1 + .2, up = .06, YE = YF + .16, ZE = H - .13; const T = (a, s) => { const q = Q(a, YE * (1 - s), ZE + (CUME - ZE) * s + up); return [q[0], q[1] + 5 * Math.sin((a - xe0) / (xe1 - xe0) * PI) * (.4 + .6 * s)]; };   // cumeeira selada
      beira(t, [Q(xe1, -YE, ZE + up), T(xe1, 1)], sombra(C.madeira)); beira(t, [T(xe1, 1), T(xe1, 0)], sombra('#c9b596'));
      const FALTA = new Set(['1,2', '1,3', '2,3', '4,9', '0,6']); telhas(t, T, xe0, xe1, 6, 13, { velha: true, falta: (j, i) => FALTA.has(j + ',' + i) });
      // ripas à vista onde falta telha
      for (const [a, b, s] of [[1.95, 4.05, .26], [2.95, 4.05, .4], [8.95, 10.05, .75], [5.95, 7.05, .07]]) { const d = (xe1 - xe0) / 13; t.forma([T(xe0 + a * d, s + .035), T(xe0 + b * d, s + .035), T(xe0 + b * d, s - .035), T(xe0 + a * d, s - .035)], { cor: '#c9a67e', r: .5, w: 1.2 }); }
      cumeeira(t, T, xe0, xe1, 9, { velha: true, falta: i => i === 6 });
      // folha de zinco no lugar das telhas, com pedra e tijolo em cima para não voar
      zinco(t, [T(.02, .83), T(.86, .8), T(.93, .1), T(.06, .16)], 6); { const q = T(.68, .3); t.forma([[q[0] - 11, q[1] + 1], [q[0] - 7, q[1] - 9], [q[0] + 3, q[1] - 11], [q[0] + 11, q[1] - 3], [q[0] + 8, q[1] + 5], [q[0] - 5, q[1] + 6]], { cor: '#cfc7ba', curva: true, w: 1.8, sombra: [[[q[0] + 1, q[1] - 7], [q[0] + 14, q[1] - 9], [q[0] + 12, q[1] + 9], [q[0] - 4, q[1] + 9]]] }); }
      remendo(t, (a, s) => T(a, s), xe0 + .12, xe0 + .75, .62, .72, .11, '#d9c6a3', 1.8);
      // cano do fogão: sobe torto, com cotovelo e arame
      { const [bx, by] = BOCA, pe = T(-.42, .78), c = '#a9b4b6', lado = (pts, w) => { const q = t.prep(pts, { trem: .4 }, false), x = t.c; x.lineCap = 'butt'; x.lineJoin = 'round'; for (const [l, cor] of [[w + 4.6, C.traco], [w, c]]) { x.beginPath(); q.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.lineWidth = l; x.strokeStyle = cor; x.stroke(); } const d = q.map(([a, b]) => [a + w * .27, b]); x.beginPath(); d.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.lineWidth = w * .42; x.strokeStyle = sombra(c, 1.1); x.stroke(); x.beginPath(); q.map(([a, b]) => [a - w * .3, b]).forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.lineWidth = 2; x.strokeStyle = '#e1e8e5'; x.stroke(); };
        const m1 = [pe[0] + 1, pe[1] - 27], m2 = [bx + 1, m1[1] - 14]; for (const q of [T(-1.1, .9), T(.12, .95)]) t.linha([[bx + 1, by + 26], q], { w: 1.2, trem: .5 });
        lado([[pe[0], pe[1] + 2], m1, m2, [bx, by + 2]], 13); t.forma([[pe[0] - 14, pe[1] - 1], [pe[0], pe[1] - 6], [pe[0] + 14, pe[1] + 3], [pe[0] + 13, pe[1] + 9], [pe[0] - 13, pe[1] + 6]], { cor: '#8f9a9e', r: 2, w: 1.8 });
        for (const [x, y] of [[m1[0] - .5, m1[1] + 5], [m2[0], m2[1] - 6], [bx, by + 24]]) t.forma([[x - 9, y - 3], [x + 9, y - 3], [x + 9, y + 3], [x - 9, y + 3]], { cor: '#c4cdcd', r: 1, w: 1.5 });
        t.mancha(bolha(t.r, bx - 2, by + 13, 4.5, 6), C.ferrugem, { trem: .1 }); t.forma(elipse(bx, by + 1, 9.5, 4.8), { cor: '#c4cdcd', r: 0, w: 1.8 }); t.forma(elipse(bx, by + 1.4, 6, 2.6), { cor: '#5d5054', r: 0, w: 1.1 }); }
      // balde de goteira e mato na beira
      { const q = P(X0 + .32, YF + .26); g.MVP.tubo(t, q[0], q[1], 9.5, 12.5, 21, '#b9cdd2', { a: .45, oco: '#8fb6c4', topo: '#dfe9e6', wr: 2.6 }); t.linha(elipse(q[0], q[1] - 17, 13.5, 12, 0, .25, PI - .25), { w: 1.5 }); }
      for (const [x, y, k, c] of [[X0 + .62, YF + .1, .7, '#a8b272'], [.42, YF + .08, .8, '#b7ba7c'], [X1 - .02, YF + .12, 1.05, '#a3b077'], [X1 + .16, YB + .2, .9, '#a8b272'], [.8, YF + .06, .65, '#cdb978']]) em(t, ...P(x, y), 0, () => capim(t, 0, 2, k, c, 4)); };
    const pt = [[X0, 0, CUME], [X1 + .2, 0, CUME]].map(([x, y, z]) => P(x + z * g.CENA.SOMBRA[0], y + z * g.CENA.SOMBRA[1]));
    LISTA['cenario/barraco'] = { modo: 'parada', novo: true, soSombraVisivel: true, area: [600, 520, 270, 370], quadros: [{ semente: 52, d: desenha }], s: sombras(g.T.casco([...sCaixa(X0, YB, X1 - X0, YF - YB, H), ...pt]), sCaixa(X1, -.2, .3, .75, .4), sCaixa(X0 + .2, YF + .16, .22, .2, .25)) };
  }
  g.CASAS = { ret, naFrente, noLado, area, multiplica, flor, telhas, cumeeira, beira };
})(window);
