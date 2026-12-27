// A mão do jogador. Silhueta única (palma + dedos com encaixe suave), uma sombra só, quase sem linha interna.
// Coordenadas em px do lote, y para baixo. No punho, o cabo passa pela vertical x = 0.
(function (g) {
  const { COR: C } = g.CENA; const { sombra, luz, elipse, curva } = g.T; const PI = Math.PI;
  // ---------- forma: cápsulas somadas com encaixe suave, contorno tirado por marcha de quadrados ----------
  const cap = (p, [x0, y0, x1, y1, r0, r1 = r0]) => { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / l)); return Math.hypot(p[0] - x0 - dx * t, p[1] - y0 - dy * t) - (r0 + (r1 - r0) * t); };
  const suave = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  function silhueta(corpo, dedos, k = 12) { // dedos entre si não se fundem: ficam as covinhas
    const f = p => { let a = 1e9, b = 1e9; for (const c of corpo) a = suave(a, cap(p, c), 14); for (const c of dedos) b = suave(b, cap(p, c), 1.5); return suave(a, b, k); };
    const todos = [...corpo, ...dedos], x0 = Math.min(...todos.map(c => Math.min(c[0], c[2]) - 45)), y0 = Math.min(...todos.map(c => Math.min(c[1], c[3]) - 45)), x1 = Math.max(...todos.map(c => Math.max(c[0], c[2]) + 45)), y1 = Math.max(...todos.map(c => Math.max(c[1], c[3]) + 45)); const s = 1.5, nx = Math.ceil((x1 - x0) / s), ny = Math.ceil((y1 - y0) / s);
    const v = new Float32Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f([x0 + i * s, y0 + j * s]);
    const at = (i, j) => v[j * (nx + 1) + i], liga = new Map(), pos = new Map(); const e = (i, j, h) => { const q = `${i},${j},${h}`; if (!pos.has(q)) { const a = at(i, j), b = h ? at(i + 1, j) : at(i, j + 1), t = a / (a - b); pos.set(q, h ? [x0 + (i + t) * s, y0 + j * s] : [x0 + i * s, y0 + (j + t) * s]); } return q; };
    const une = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { if (!liga.has(p)) liga.set(p, []); liga.get(p).push(q); } };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = [at(i, j) < 0, at(i + 1, j) < 0, at(i + 1, j + 1) < 0, at(i, j + 1) < 0], l = []; if (c[0] !== c[1]) l.push(e(i, j, 1)); if (c[1] !== c[2]) l.push(e(i + 1, j, 0)); if (c[2] !== c[3]) l.push(e(i, j + 1, 1)); if (c[3] !== c[0]) l.push(e(i, j, 0)); for (let m = 0; m + 1 < l.length; m += 2) une(l[m], l[m + 1]); }
    let melhor = []; const visto = new Set(); for (const ini of liga.keys()) { if (visto.has(ini)) continue; const cam = []; let a = ini, ant = null; while (a && !visto.has(a)) { visto.add(a); cam.push(pos.get(a)); const n = liga.get(a).filter(q => q !== ant && !visto.has(q)); ant = a; a = n[0]; } if (cam.length > melhor.length) melhor = cam; } return melhor.filter((_, i) => i % 2 === 0);
  }

  // ---------- as quatro versões ----------
  const VER = {
    A: { nome: 'Natural', nota: '4 dedos, sem braço', n: 4, pele: '#fbcab5' },
    B: { nome: 'Com braço', nota: '4 dedos, manga dobrada', n: 4, pele: '#fbcab5', braco: 1 },
    C: { nome: 'Cartum', nota: '3 dedos gordos', n: 3, pele: '#fbcab5' },
    D: { nome: 'Luva', nota: '3 dedos gordos, punho azul', n: 3, pele: '#fbf1da', luva: 1 }
  };
  const W = 2.5;
  // Mão em pé: dedos para cima, calcanhar redondo embaixo. Cada dedo é uma peça inteira.
  // soltos = dedos com o próprio contorno (fechados sobre o cabo); fundidos = saem da palma sem linha
  function pose(v, nome) { const q3 = v.n === 3;
    if (nome === 'aberta') return { corpo: [q3 ? [0, 12, 3, 16, 27] : [0, 11, 3, 16, 28]], fundidos: [...(q3 ? [[-12, -4, -27, -48, 12.2, 11.6], [3, -8, 4, -59, 12.4, 12], [17, -2, 35, -45, 12, 11.2]] : [[-14, -4, -30, -48, 9.8, 9], [-4, -8, -6, -61, 10, 9.4], [9, -7, 18, -57, 9.8, 9.2], [19, 0, 40, -39, 9.2, 8.4]]), [-12, 20, -48, 5, q3 ? 12.5 : 11, q3 ? 11.2 : 9.6]], soltos: [], riscos: [] };
    if (nome === 'aponta') return { corpo: [[4, 14, 8, 17, 27.5]], fundidos: [[-13, 2, -15, -52, q3 ? 12.2 : 10.6, q3 ? 11.6 : 9.8], ...(q3 ? [[9, 0, 9, -17, 12.3], [29, 6, 31, -8, 11.6]] : [[4, 0, 4, -19, 9.6], [20, 2, 21, -15, 9.6], [33, 9, 35, -4, 8.8]]), [-8, 20, -39, 2, q3 ? 12 : 11, q3 ? 11 : 9.6]], soltos: [], riscos: q3 ? [[[19.5, -13], [19, 3]]] : [[[12.4, -18], [12.2, -3]], [[28, -11], [26.5, 2]]] };
    // punho: o cabo passa deitado em y = -20, por baixo dos dedos
    const d = q3 ? [[-24, -30, -8, 13], [1, -34, -6, 13.2], [26, -31, -9, 12.6]] : [[-27.5, -29, -9, 9.9], [-8.7, -34, -6, 10.2], [10.6, -34, -6, 10.2], [29, -29, -9, 9.7]];
    return { corpo: [[-2, 10, 3, 12, 34], [0, -6, 1, -6, 30]], fundidos: [], soltos: d.map(([x, a, b, r]) => [x, a, x, b, r]), riscos: [], polegar: [[33, 16, 33, 6, 11], [33, 6, q3 ? 6 : 3, 4, q3 ? 12.5 : 11, q3 ? 12 : 10.5]] }; }
  const capsula = ([x0, y0, x1, y1, r]) => { const a = Math.atan2(y1 - y0, x1 - x0), s = []; for (let i = 0; i <= 12; i++) s.push([x1 + Math.cos(a - PI / 2 + PI * i / 12) * r, y1 + Math.sin(a - PI / 2 + PI * i / 12) * r]); for (let i = 0; i <= 12; i++) s.push([x0 + Math.cos(a + PI / 2 + PI * i / 12) * r, y0 + Math.sin(a + PI / 2 + PI * i / 12) * r]); return s; };
  function mao(t, v, p, giro) { const c = t.c; c.save(); c.rotate(giro); const braco = v.braco ? [[4, 26, 7, 78, 19, 17]] : v.luva ? [[3, 26, 4, 48, 20, 21]] : [];
    const corpo = [...p.corpo, ...braco]; const todo = silhueta(corpo, [...p.fundidos, ...p.soltos, ...(p.polegar || [])], 9); const S = t.treme(todo, true, .3);
    t.caminho(S); c.fillStyle = v.pele; c.fill(); c.save(); t.caminho(S); c.clip();
    for (const d of p.soltos) t.forma(capsula(d), { cor: v.pele, r: 0, w: 2, trem: .15 }); for (const r of p.riscos) t.linha(r, { w: 1.9, trem: .1 });
    if (p.polegar) { const q = silhueta([p.polegar[0]], [p.polegar[1]], 14); t.forma(q, { cor: v.pele, r: 0, w: 2, trem: .1 }); t.mancha(elipse(31, 21, 13.5, 11), v.pele, { curva: false, r: 0, trem: 0 }); }
    // uma sombra so: a borda de baixo e da direita, seja qual for o giro
    const [dx, dy] = [-5.5, -6].map((_, i) => i ? 5.5 * Math.sin(giro) - 6 * Math.cos(giro) : -5.5 * Math.cos(giro) - 6 * Math.sin(giro)); c.globalCompositeOperation = 'multiply'; c.fillStyle = v.luva ? '#dccdb8' : '#f0bba9'; c.beginPath(); c.rect(-200, -200, 400, 400); S.forEach(([x, y], i) => i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)); c.closePath(); c.fill('evenodd'); c.restore();
    t.risca(S, W, C.traco, true); if (v.luva) punhoLuva(t); if (v.braco) { manga(t); dobra(t); } c.restore(); }
  const cano = (x, y0, y1, h0, h1, b = 5) => { const s = []; for (let i = 0; i <= 10; i++) { const m = PI - PI * i / 10; s.push([x + Math.cos(m) * h0, y0 + Math.sin(m) * b]); } for (let i = 0; i <= 10; i++) { const m = PI * i / 10; s.push([x + Math.cos(m) * h1, y1 + Math.sin(m) * b]); } return s; };
  function manga(t) { const p = cano(8, 68, 100, 23, 24, 6); t.forma(p, { cor: C.azul, r: 4, w: W, trem: .3, dentro: () => { for (const x of [-9, 7, 23]) t.linha([[x, 60], [x + 1, 115]], { w: 3, cor: '#c3d6da' }); t.linha(curva([[-18, 92], [8, 98], [34, 92]], false), { w: 3, cor: '#7c9fab' }); } }); }
  function dobra(t) { t.forma(cano(7.5, 62, 76, 25.5, 25.5, 6), { cor: '#fbf3e0', r: 4, w: W, trem: .3 }); }
  function punhoLuva(t) { t.forma(cano(4, 42, 62, 23, 27, 6), { cor: C.azul, r: 4, w: W, trem: .3 }); t.linha(curva([[-19, 51], [4, 57.5], [28, 51]], false), { w: 1.7, cor: '#6f95a3', trem: .1 }); }

  // ---------- objetos ----------
  // regador com alça atrás: x = 0 é onde a mão segura
  function regador(t) { const z = '#a9c0c6', e = '#84a0a9'; const bx = -84;
    const bico = [[bx - 26, 24], [bx - 74, -20], [bx - 82, -13], [bx - 28, 44]]; t.forma(bico, { cor: sombra(z, .55), r: 4, w: W }); t.forma([[bx - 72, -35], [bx - 94, -18], [bx - 89, -4], [bx - 65, -22]], { cor: luz(z, .45), r: 5, w: W });
    // alça: C grande, passa por dentro do punho
    const al = [[bx + 22, -14], [bx + 38, -42], [-22, -52], [-2, -38], [2, -8], [0, 26], [-16, 48], [bx + 30, 36]]; { const q = t.prep(al, { curva: true, trem: .3 }, false), c = t.c; c.lineCap = c.lineJoin = 'round'; for (const [w, cor] of [[12.4, C.traco], [7.6, z]]) { c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = w; c.strokeStyle = cor; c.stroke(); } }
    t.forma([...elipse(bx, 40, 37, 14, 0, 0, PI, 16), ...elipse(bx, -14, 31, 12, 0, PI, 2 * PI, 16)], { cor: z, r: 0, w: W, curvaS: false, sombra: [[[bx + 12, -40], [bx + 60, -40], [bx + 60, 70], [bx + 16, 70]]] }); t.linha(elipse(bx, 27, 36, 13.5, 0, .12, PI - .12, 14), { w: 1.7, cor: e }); t.forma(elipse(bx, -14, 31, 12), { cor: '#cfe0e2', r: 0, w: 2 }); t.forma(elipse(bx, -12, 25, 8.5), { cor: '#8fb6c4', r: 0, w: 1.4 }); t.linha([[bx - 24, 4], [bx - 25, 20]], { w: 4, cor: '#d8e6e6' }); }
  function pano(t) { const cor = '#fbf5e8'; t.forma([[-74, 6], [-6, -34], [72, 4], [70, 13], [2, 53], [-72, 16]], { cor: '#d9d3d8', r: 4, w: W }); t.forma([[-74, 6], [-6, -34], [72, 4], [2, 43]], { cor, r: 5, w: W, dentro: () => { for (const k of [.2, .32, .7, .82]) { t.linha([[-74 + 68 * k, 6 - 40 * k], [2 + 70 * k, 43 - 39 * k]], { w: 3.4, cor: '#a9c6cd' }); t.linha([[-74 + 76 * k, 6 + 37 * k], [-6 + 78 * k, -34 + 38 * k]], { w: 3.4, cor: '#a9c6cd' }); } } }); }
  function gotas(t, X, Y, q) { for (const [a, b, l] of q) t.forma([[X + a, Y + b - l], [X + a + 4.2, Y + b + l * .2], [X + a, Y + b + l * .55], [X + a - 4.2, Y + b + l * .2]], { cor: '#a9cfdb', curva: true, w: 1.4, traco: '#5f8794' }); }
  function matoTras(t) { for (const [u, h] of [[-.85, 62], [.8, 60], [-.5, 76], [.5, 74], [-.18, 86], [.18, 82]]) t.folha(u * 3, -18, -PI / 2 + u * .75, h, 6.5, u < 0 ? '#b3bd7d' : '#94a868', { k: u * .55, nervura: false, w: 1.7 }); }
  function raiz(t) { for (const u of [-1, -.4, .3, .95]) t.linha([[u * 7, 52], [u * 13, 64], [u * 17 - 3, 76 - Math.abs(u) * 6]], { curva: true, w: 2, cor: '#8a6a4e' }); t.uniao([elipse(-8, 50, 11, 9), elipse(8, 51, 11, 9), elipse(0, 57, 11, 8)], { cor: '#a98463', w: 2, r: 0 }); for (const [a, b, s] of [[-22, 70, 3.4], [16, 76, 3], [27, 62, 3.6], [-4, 86, 2.8]]) t.forma(elipse(a, b, s, s * .85), { cor: '#a98463', r: 0, w: 1.3 }); }

  // ---------- desenho final: k = escala, X, Y = centro da mão ou ponta do dedo ----------
  function desenha(t, ver, nome, X, Y, k = 1) { const v = VER[ver], p = pose(v, nome === 'limpa' ? 'aberta' : nome === 'aponta' ? 'aponta' : 'punho'), c = t.c; c.save(); c.translate(X, Y); c.scale(k, k);
    if (nome === 'aponta') { c.translate(-5, 59); c.save(); mao(t, v, p, -.32); c.restore(); }
    if (nome === 'limpa') { c.save(); c.translate(-6, 6); pano(t); c.restore(); mao(t, v, p, -.7); }
    // no punho o cabo vira a vertical x = 0: giro de um quarto de volta, com o braco saindo para a direita
    if (nome === 'rega') { c.rotate(-.16); regador(t); c.translate(20, 0); mao(t, v, p, -PI / 2 + .12); c.translate(-20, 0); c.rotate(.16); gotas(t, -167, 11, [[0, 0, 12], [-13, 14, 12], [11, 22, 11], [-4, 36, 12], [-20, 44, 10], [12, 50, 10], [-10, 64, 10]]); }
    if (nome === 'arranca') { c.rotate(.1); t.linha([[0, -40], [0, 52]], { w: 17 }); t.linha([[0, -40], [0, 52]], { w: 12, cor: '#a5b272' }); c.save(); c.translate(0, -14); matoTras(t); c.restore(); raiz(t); c.save(); c.translate(20, 0); mao(t, v, p, -PI / 2 + .3); c.restore(); for (const [a, b, d, e] of [[-40, 34, -51, 41], [-42, 4, -54, 3], [-37, -22, -48, -30]]) t.linha([[a, b], [d, e]], { w: 2.2 }); }
    c.restore(); }
  g.MAO = { VER, desenha };
})(window);
