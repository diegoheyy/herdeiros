// A luva do jogador, em cada ferramenta. É a mão D aprovada (arte/prova/mao/mao.js), só com o que a luva usa,
// mais a forma nova da pinça e os objetos que faltavam: enxada, semente e cesto.
// Coordenadas em px do lote, y para baixo. No punho, o cabo passa pela vertical x = 0. O apoio da figura é o ponto de trabalho.
(function (g) {
  const { COR: C } = g.CENA; const { sombra, luz, elipse, curva, varia } = g.T; const { LISTA, em, bolha, chapa } = g.MVP; const PI = Math.PI;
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
    let voltas = []; const visto = new Set(); for (const ini of liga.keys()) { if (visto.has(ini)) continue; const cam = []; let a = ini, ant = null; while (a && !visto.has(a)) { visto.add(a); cam.push(pos.get(a)); const n = liga.get(a).filter(q => q !== ant && !visto.has(q)); ant = a; a = n[0]; } voltas.push(cam); } voltas = voltas.filter(v => v.length > 12).sort((a, b) => b.length - a.length).map(v => v.filter((_, i) => i % 2 === 0)); voltas[0].furos = voltas.slice(1); return voltas[0];
  }

  // ---------- as formas da luva ----------
  const W = 2.5, LUVA = '#fbf1da';
  // soltos = dedos com o próprio contorno (fechados sobre o cabo); fundidos = saem da palma sem linha
  const POSES = {
    aberta: { corpo: [[0, 12, 3, 16, 27]], fundidos: [[-12, -4, -27, -48, 12.2, 11.6], [3, -8, 4, -59, 12.4, 12], [17, -2, 35, -45, 12, 11.2], [-12, 20, -48, 5, 12.5, 11.2]], soltos: [], riscos: [] },
    aponta: { corpo: [[4, 14, 8, 17, 27.5]], fundidos: [[-13, 2, -15, -52, 12.2, 11.6], [9, 0, 9, -17, 12.3], [29, 6, 31, -8, 11.6], [-8, 20, -39, 2, 12, 11]], soltos: [], riscos: [[[19.5, -13], [19, 3]]] },
    punho: { corpo: [[-2, 10, 3, 12, 34], [0, -6, 1, -6, 30]], fundidos: [], soltos: [[-24, -30, -24, -8, 13], [1, -34, 1, -6, 13.2], [26, -31, 26, -9, 12.6]], riscos: [], polegar: [[33, 16, 33, 6, 11], [33, 6, 6, 4, 12.5, 12]] },
    // pinça: indicador e polegar se encontram na ponta e deixam um vão; os outros dois dedos ficam abertos atrás
    pinca: { corpo: [[4, 14, 7, 16, 27]], fundidos: [], soltos: [], riscos: [], cadeias: [
      [[26, 6, 45, -22, 13, 13], [45, -22, 45, -46, 13, 12.6]],
      [[18, -2, 32, -36, 13.4, 13.4], [32, -36, 22, -61, 13.4, 12.6]],
      [[8, -4, 14, -36, 13.6, 13.6], [14, -36, -10, -56, 13.6, 12]],
      [[-14, 18, -37, -8, 13.8, 13.2], [-37, -8, -34, -40, 13.2, 11.8]]] },
  };
  const capsula = ([x0, y0, x1, y1, r]) => { const a = Math.atan2(y1 - y0, x1 - x0), s = []; for (let i = 0; i <= 12; i++) s.push([x1 + Math.cos(a - PI / 2 + PI * i / 12) * r, y1 + Math.sin(a - PI / 2 + PI * i / 12) * r]); for (let i = 0; i <= 12; i++) s.push([x0 + Math.cos(a + PI / 2 + PI * i / 12) * r, y0 + Math.sin(a + PI / 2 + PI * i / 12) * r]); return s; };
  function mao(t, nome, giro) { const p = POSES[nome], c = t.c; c.save(); c.rotate(giro);
    const cadeias = p.cadeias || [], extra = [...(p.polegar || []), ...cadeias.flat()]; const bruta = silhueta([...p.corpo, [3, 26, 4, 48, 20, 21]], [...p.fundidos, ...p.soltos, ...extra], 9), S = t.treme(bruta, true, .3);
    t.caminho(S); c.fillStyle = LUVA; c.fill(); c.save(); t.caminho(S); c.clip();
    for (const d of p.soltos) t.forma(capsula(d), { cor: LUVA, r: 0, w: 2, trem: .15 }); for (const r of p.riscos) t.linha(r, { w: 1.9, trem: .1 });
    if (p.polegar) { const q = silhueta([p.polegar[0]], [p.polegar[1]], 14); t.forma(q, { cor: LUVA, r: 0, w: 2, trem: .1 }); t.mancha(elipse(31, 21, 13.5, 11), LUVA, { curva: false, r: 0, trem: 0 }); }
    for (const d of cadeias) t.forma(silhueta([d[0]], [d[1]], 22), { cor: LUVA, r: 0, w: 2, trem: .1 }); if (cadeias.length) for (const e of [[5, 13, 25, 24], [-6, -6, 15, 11]]) t.mancha(elipse(...e), LUVA, { curva: false, r: 0, trem: 0 });
    // uma sombra só: a borda de baixo e da direita, seja qual for o giro
    const dx = -5.5 * Math.cos(giro) - 6 * Math.sin(giro), dy = 5.5 * Math.sin(giro) - 6 * Math.cos(giro); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#dccdb8'; c.beginPath(); c.rect(-200, -200, 400, 400); S.forEach(([x, y], i) => i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)); c.closePath(); c.fill('evenodd'); c.restore();
    t.risca(S, W, C.traco, true); for (const f of cadeias.length ? bruta.furos : []) { c.globalCompositeOperation = 'destination-out'; t.caminho(f); c.fill(); c.globalCompositeOperation = 'source-over'; t.risca(f, W, C.traco, true); } punhoLuva(t); c.restore(); }
  const cano = (x, y0, y1, h0, h1, b = 5) => { const s = []; for (let i = 0; i <= 10; i++) { const m = PI - PI * i / 10; s.push([x + Math.cos(m) * h0, y0 + Math.sin(m) * b]); } for (let i = 0; i <= 10; i++) { const m = PI * i / 10; s.push([x + Math.cos(m) * h1, y1 + Math.sin(m) * b]); } return s; };
  function punhoLuva(t) { t.forma(cano(4, 42, 62, 23, 27, 6), { cor: C.azul, r: 4, w: W, trem: .3 }); t.linha(curva([[-19, 51], [4, 57.5], [28, 51]], false), { w: 1.7, cor: '#6f95a3', trem: .1 }); }


  // ---------- objetos ----------
  // regador com alça atrás: x = 0 é onde a mão segura
  function regador(t) { const z = '#a9c0c6', e = '#84a0a9'; const bx = -84;
    const bico = [[bx - 26, 24], [bx - 74, -20], [bx - 82, -13], [bx - 28, 44]]; t.forma(bico, { cor: sombra(z, .55), r: 4, w: W }); t.forma([[bx - 72, -35], [bx - 94, -18], [bx - 89, -4], [bx - 65, -22]], { cor: luz(z, .45), r: 5, w: W });
    // alça: C grande, passa por dentro do punho
    const al = [[bx + 22, -14], [bx + 38, -42], [-22, -52], [-2, -38], [2, -8], [0, 26], [-16, 48], [bx + 30, 36]]; { const q = t.prep(al, { curva: true, trem: .3 }, false), c = t.c; c.lineCap = c.lineJoin = 'round'; for (const [w, cor] of [[12.4, C.traco], [7.6, z]]) { c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = w; c.strokeStyle = cor; c.stroke(); } }
    t.forma([...elipse(bx, 40, 37, 14, 0, 0, PI, 16), ...elipse(bx, -14, 31, 12, 0, PI, 2 * PI, 16)], { cor: z, r: 0, w: W, curvaS: false, sombra: [[[bx + 12, -40], [bx + 60, -40], [bx + 60, 70], [bx + 16, 70]]] }); t.linha(elipse(bx, 27, 36, 13.5, 0, .12, PI - .12, 14), { w: 1.7, cor: e }); t.forma(elipse(bx, -14, 31, 12), { cor: '#cfe0e2', r: 0, w: 2 }); t.forma(elipse(bx, -12, 25, 8.5), { cor: '#8fb6c4', r: 0, w: 1.4 }); t.linha([[bx - 24, 4], [bx - 25, 20]], { w: 4, cor: '#d8e6e6' }); }
  function gotas(t, X, Y, q) { for (const [a, b, l] of q) t.forma([[X + a, Y + b - l], [X + a + 4.2, Y + b + l * .2], [X + a, Y + b + l * .55], [X + a - 4.2, Y + b + l * .2]], { cor: '#a9cfdb', curva: true, w: 1.4, traco: '#5f8794' }); }
  function matoTras(t) { for (const [u, h] of [[-.85, 62], [.8, 60], [-.5, 76], [.5, 74], [-.18, 86], [.18, 82]]) t.folha(u * 3, -18, -PI / 2 + u * .75, h, 6.5, u < 0 ? '#b3bd7d' : '#94a868', { k: u * .55, nervura: false, w: 1.7 }); }
  function raiz(t) { for (const u of [-1, -.4, .3, .95]) t.linha([[u * 7, 52], [u * 13, 64], [u * 17 - 3, 76 - Math.abs(u) * 6]], { curva: true, w: 2, cor: '#8a6a4e' }); t.uniao([elipse(-8, 50, 11, 9), elipse(8, 51, 11, 9), elipse(0, 57, 11, 8)], { cor: '#a98463', w: 2, r: 0 }); for (const [a, b, s] of [[-22, 70, 3.4], [16, 76, 3], [27, 62, 3.6], [-4, 86, 2.8]]) t.forma(elipse(a, b, s, s * .85), { cor: '#a98463', r: 0, w: 1.3 }); }

  /** Enxada com o cabo na vertical x = 0 e a lâmina embaixo, virada para a esquerda. */
  function enxada(t, y0, y1) { t.forma([[-6.6, y0 + 5], [-4, y0 - 1], [4, y0 - 1], [6.6, y0 + 5], [5.6, y0 + 40], [6, y1 - 6], [-6, y1 - 6], [-5.4, y0 + 40]], { cor: C.madeira, r: 3, w: W, trem: .4, sombra: [[[2, y0 - 5], [12, y0 - 5], [12, y1], [2, y1]]], curvaS: false }); t.linha([[-3, y0 + 8], [-2.6, y1 - 20]], { w: 2.4, cor: C.madeiraClara, trem: .2 }); for (const y of [y0 + 24, y1 - 34]) t.linha([[1, y], [1.5, y + 13]], { w: 1.2, cor: C.madeiraEsc });
    t.forma([[-7, y1 - 13], [7, y1 - 13], [8, y1 + 6], [-8, y1 + 6]], { cor: '#8f979c', r: 3, w: 2.2 });
    // lâmina larga, com o fio claro
    t.forma([[-6, y1 - 5], [-26, y1 - 4], [-50, y1 + 6], [-66, y1 + 27], [-33, y1 + 47], [-22, y1 + 26], [-6, y1 + 9]], { cor: '#b4bfc2', r: 5, w: W, dentro: () => { t.mancha([[-76, y1 + 16], [-26, y1 + 38], [-24, y1 + 60], [-76, y1 + 44]], '#e3e8e4', chapa); t.mancha([[-16, y1 - 8], [2, y1 - 8], [2, y1 + 30], [-24, y1 + 32], [-14, y1 + 14]], '#8e9aa3', chapa); t.linha([[-46, y1 + 9], [-29, y1 + 1]], { w: 3.2, cor: '#eef2ee' }); t.mancha(bolha(t.r, -34, y1 + 20, 7, 4), '#b98a6c', { trem: .1 }); } }); }
  const torroes = (t, l) => { for (const [x, y, s] of l) t.forma(bolha(t.r, x, y, s * 1.2, s, 8, .14), { cor: '#a98463', curva: true, w: 1.5, sombra: [[[x + s * .2, y - s * 2], [x + s * 2, y - s * 2], [x + s * 2, y + s * 2], [x, y + s * 2]]], curvaS: false }); };
  const semente = (t, x, y, a, k = 1) => em(t, x, y, a, () => t.forma([[-4 * k, 0], [-1.5 * k, -3 * k], [3 * k, -2.4 * k], [5 * k, 0], [3 * k, 2.4 * k], [-1.5 * k, 3 * k]], { cor: '#efc65f', r: 1.5, w: 1.5, trem: .1 }));
  /** Cesto de vime com a colheita; o fundo fica em y = 0 e a alça sobe até `alca`. */
  function cesto(t, alca, parte) { const R = 47, r = 35, A = .4, h = 42, topo = -h, c = '#d3aa74', e = '#a87d52';
    const arco = (a, b) => { const s = []; for (let i = 0; i <= 16; i++) { const q = PI + PI * i / 16; s.push([Math.cos(q) * (R - 5), topo + Math.sin(q) * -(alca - topo) * -1 * .999]); } return s; };
    const alcaPts = [[-R + 5, topo], [-R + 6, topo - 24], [-24, alca + 7], [0, alca], [24, alca + 7], [R - 6, topo - 24], [R - 5, topo]];
    if (parte === 'fundo') { t.forma(elipse(0, topo, R, R * A), { cor: '#7d5c44', r: 0, w: W });
      // colheita: folhas atrás, cenoura e milho na frente
      for (const [x, y, q] of [[-28, -47, -2.2], [-17, -52, -1.9], [28, -48, -.9]]) t.folha(x, y, q, 22, 6, C.folha, { w: 1.5 });
      t.uniao([elipse(-19, -52, 13, 10), elipse(-28, -46, 11, 8), elipse(-9, -46, 12, 9)], { cor: '#b5cd84', r: 0, w: 2 }); t.forma(elipse(-18, -52, 8, 6.4), { cor: '#e9efb8', r: 0, w: 1.4 }); t.linha([[-22, -50], [-18, -55], [-13, -54]], { curva: true, w: 1.1, cor: '#93a863' });
      em(t, 9, -48, .25, () => { t.forma([[-7, 12], [-7.5, -6], [0, -21], [7.5, -6], [7, 12]], { cor: '#f4c74f', curva: true, w: 1.9, dentro: () => { t.mancha([[3, -24], [12, -24], [12, 16], [2, 16]], '#d59f41', chapa); for (const y of [-12, -7, -2, 3, 8]) t.linha([[-9, y], [9, y + 1]], { w: 1, cor: '#b98434' }); t.linha([[0, -18], [0, 12]], { w: 1, cor: '#b98434' }); } }); });
      em(t, 29, -47, .55, () => { for (const u of [-.4, 0, .4]) t.folha(0, -11, -PI / 2 + u, 15, 3.4, C.folhaClara, { w: 1.3, nervura: false }); t.forma([[-8, -9], [0, -13], [8, -9], [5, 14], [-5, 14]], { cor: '#ea9148', curva: true, w: 1.9, sombra: [[[2, -18], [14, -18], [14, 20], [1, 20]]], curvaS: false }); t.linha([[-4, -4], [1, -3.4]], { w: 1.2, cor: '#b0622f' }); });
      return; }
    if (parte === 'alca') { const q = t.prep(alcaPts, { curva: true, trem: .3 }, false), x = t.c; x.lineCap = x.lineJoin = 'round'; for (const [w, cor] of [[12.6, C.traco], [7.8, c]]) { x.beginPath(); q.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.lineWidth = w; x.strokeStyle = cor; x.stroke(); } for (let i = 4; i < q.length - 4; i += 5) { const [a, b] = [q[i - 1], q[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * 3.6, ny = (b[0] - a[0]) / d * 3.6; t.linha([[q[i][0] - nx + 1.5, q[i][1] - ny], [q[i][0] + nx - 1.5, q[i][1] + ny]], { w: 1.3, cor: e, trem: .1 }); } return; }
    const B = k => { const q = r + (R - r) * k; return elipse(0, -h * k, q, q * A, 0, 0, PI, 18); };
    t.forma([...elipse(0, 0, r, r * A, 0, 0, PI, 18), ...B(1).reverse()], { cor: c, r: 0, w: W, dentro: () => { t.mancha([[18, topo - 6], [60, topo - 6], [60, 30], [13, 30]], sombra(c), chapa);
        for (let j = 0; j < 4; j++) { const k0 = j / 4, k1 = (j + 1) / 4, a = B(k0), b = B(k1); for (let i = (j % 2); i < 18; i += 2) { t.linha([[(a[i][0] + b[i][0]) / 2, (a[i][1] + b[i][1]) / 2 - 4], [(a[i][0] + b[i][0]) / 2, (a[i][1] + b[i][1]) / 2 + 4]], { w: 1.3, cor: e, trem: .15 }); } if (j) t.linha(B(k0), { w: 1.5, cor: '#8a6547', trem: .2 }); } t.linha(B(.62).slice(11, 16), { w: 3, cor: '#ecd0a0', trem: .2 }); } });
    { const a = elipse(0, topo, R + 1.5, (R + 1.5) * A, 0, 0, PI, 18), q = t.prep(a, { trem: .3 }, false), x = t.c; x.lineCap = x.lineJoin = 'round'; for (const [w, cor] of [[12.4, C.traco], [7.6, '#dfbb88']]) { x.beginPath(); q.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.lineWidth = w; x.strokeStyle = cor; x.stroke(); } for (let i = 3; i < q.length - 2; i += 4) t.linha([[q[i][0] - 2, q[i][1] - 3], [q[i][0] + 2, q[i][1] + 3]], { w: 1.3, cor: e, trem: .1 }); } }

  // o cesto em camadas: mao/cestoFundo, o que foi colhido (colheita/*) e mao/cestoFrente por cima. Lugares: arrumarNoCesto, em src/contratos/figuras.ts
  function dentroDoCesto(t) { t.forma(elipse(0, -42, 47, 47 * .4), { cor: '#7d5c44', r: 0, w: W, dentro: () => { t.mancha(elipse(3, -33, 42, 14), '#96714f', { r: 0 }); for (const x of [-34, -21, -7, 7, 21, 34]) t.linha([[x, -60 + Math.abs(x) * .22], [x * .94, -45 + Math.abs(x) * .1]], { w: 1.4, cor: '#5f4433', trem: .2 }); t.linha(elipse(0, -36, 44, 17, 0, PI * 1.08, PI * 1.92, 14), { w: 1.4, cor: '#5f4433', trem: .2 }); } }); }
  const COLHEITA = {
    alface: t => { t.uniao([[-13, 3, 9], [-11, -6, 8], [-3, -12, 8.5], [7, -10, 8.5], [14, -3, 8], [12, 5, 8.5], [0, 6, 10], [0, -2, 11]].map(([x, y, r]) => elipse(x, y, r, r * .86)), { cor: '#9cb96c', r: 0, w: 2 }); for (const [x, y] of [[-16, 1], [-10, -11], [3, -16], [15, -6], [14, 7]]) t.linha([[x * .55, y * .55], [x * .95, y * .95]], { w: 1.2, cor: '#7c9a50', trem: .1 });
      t.uniao([[-6, 0, 6.5], [-2, -6, 6.5], [6, -4, 6.5], [5, 3, 6.5], [-1, 4, 6.5]].map(([x, y, r]) => elipse(x, y, r, r * .86)), { cor: '#cfe0a0', r: 0, w: 1.5, traco: '#6f8a47' }); t.linha([[-3, 1], [0, -4], [5, -2], [3, 2]], { curva: true, w: 1.3, cor: '#93a863' }); },
    cenoura: t => { for (const u of [-.45, 0, .45]) t.folha(0, -11, -PI / 2 + u, 16, 3.6, C.folhaClara, { w: 1.4, nervura: false }); t.forma([[-8, -9], [0, -13], [8, -9], [5, 9], [1, 19], [-1, 19], [-5, 9]], { cor: '#ea9148', curva: true, w: 2, sombra: [[[2, -18], [14, -18], [14, 24], [1, 24]]], curvaS: false }); for (const [a, b, y] of [[-5, 0, -4], [0, 5, 2]]) t.linha([[a, y], [b, y + .6]], { w: 1.2, cor: '#b0622f' }); },
    milho: t => { t.forma([[-7.5, 14], [-8, -6], [0, -21], [8, -6], [7.5, 14]], { cor: '#f4c74f', curva: true, w: 2, dentro: () => { t.mancha([[3, -24], [12, -24], [12, 18], [2, 18]], '#d59f41', chapa); for (const y of [-12, -7, -2, 3, 8]) t.linha([[-9, y], [9, y + 1]], { w: 1, cor: '#b98434' }); t.linha([[0, -18], [0, 12]], { w: 1, cor: '#b98434' }); } }); t.forma([[-10, 17], [-11, 1], [-4, 8], [0, 13], [5, 7], [11, 0], [10, 17]], { cor: C.folhaClara, curva: true, w: 1.7 }); },
    tomate: t => { t.forma(elipse(0, 1, 13, 12), { cor: '#d9584a', r: 0, w: 2, sombra: [elipse(7, 7, 11, 9)], corS: '#ae3d36' }); t.mancha(elipse(-5, -4, 3, 2.2, -.6), '#fff1e0', { curva: false, r: 0 }); for (const u of [-1.2, 0, 1.2]) t.folha(0, -9, -PI / 2 + u, 9, 3, '#7f9a5c', { w: 1.2, nervura: false }); },
    batata: t => { t.forma(elipse(0, 2, 15, 11, -.35), { cor: '#dcb47a', r: 0, w: 2, sombra: [elipse(8, 8, 12, 8)], corS: '#bd945c' }); for (const [x, y] of [[-6, -1], [2, 5], [5, -5]]) t.mancha(elipse(x, y, 1.6, 1.2), '#a47c4c', { curva: false, r: 0 }); },
    feijao: t => { for (const [d, u] of [[-6, -.35], [6, .35]]) { t.forma([[d - 4, -15], [d + 4, -15], [d + 5 + u * 8, 2], [d + u * 18, 16], [d - 4 + u * 6, 0]], { cor: '#e2b878', curva: true, w: 1.8 }); for (const y of [-9, -1, 7]) t.mancha(elipse(d + u * (y + 12) * .5, y, 2.2, 2.6), '#b4553f', { curva: false, r: 0 }); } },
    morango: t => { t.forma([[-12, -7], [0, -11], [12, -7], [8, 7], [0, 16], [-8, 7]], { cor: '#d6453f', curva: true, w: 2 }); for (const [x, y] of [[-5, -2], [2, 4], [5, -3], [-2, 9]]) t.mancha(elipse(x, y, 1.3, 1.6), '#f8d98a', { curva: false, r: 0 }); for (const u of [-1.3, 0, 1.3]) t.folha(0, -9, -PI / 2 + u, 10, 3.4, '#7f9a5c', { w: 1.2, nervura: false }); },
    abobora: t => { t.forma(elipse(0, 2, 17, 13), { cor: '#eda23d', r: 0, w: 2, sombra: [elipse(10, 8, 14, 10)], corS: '#c97f2c' }); for (const u of [-.5, 0, .5]) t.linha([[u * 8, -10], [u * 20, 2], [u * 8, 14]], { curva: true, w: 1.3, cor: '#b86f24' }); t.linha([[0, -10], [3, -17]], { w: 4.5, cor: '#987252' }); },
    trigo: t => { for (const u of [-.4, 0, .4]) em(t, u * 16, 2, u, () => { t.linha([[0, 16], [0, -2]], { w: 2, cor: '#b98a38' }); t.forma([[-4.6, 2], [-5, -8], [0, -18], [5, -8], [4.6, 2], [0, 6]], { cor: '#efc65f', curva: true, w: 1.6 }); for (const v of [-9, -3]) t.linha([[-4, v - 2], [0, v + 1], [4, v - 2]], { w: 1, cor: '#a9772c' }); }); },
    cana: t => { for (const d of [-7, 6]) em(t, d, 0, d < 0 ? -.25 : .2, () => { t.linha([[0, 17], [0, -17]], { w: 10.5 }); t.linha([[0, 17], [0, -17]], { w: 7, cor: '#c3b458' }); for (const y of [-8, 4]) t.linha([[-4, y], [4, y]], { w: 2.6, cor: '#8a5670' }); }); },
    ovo: t => t.forma([[0, -12], [7, -6], [9.5, 2], [6, 9], [0, 11], [-6, 9], [-9.5, 2], [-7, -6]], { cor: '#fdf1dc', curva: true, w: 2, sombra: [[[3, -14], [14, -14], [14, 14], [-6, 14], [4, 6]]], curvaS: true }),
  };
  for (const [n, d] of Object.entries(COLHEITA)) LISTA['colheita/' + n] = { modo: 'parada', novo: true, area: [80, 80, 40, 44], quadros: [{ semente: 5, d }] };

  /** Pá de ração com milho e folha de alface. Cabo na vertical x = 0, de y0 a y1; a boca da pá fica embaixo. */
  function paDeRacao(t, y0, y1) { const z = '#b9cdd2', L = 37, h = 76, yb = y1 + h;
    t.forma([[-6.6, y0 + 6], [-4.5, y0 - 1], [4.5, y0 - 1], [6.6, y0 + 6], [5.8, y1 + 4], [-5.8, y1 + 4]], { cor: C.madeira, r: 3, w: W, trem: .3, sombra: [[[2, y0 - 5], [12, y0 - 5], [12, y1 + 9], [2, y1 + 9]]], curvaS: false }); t.linha([[-3, y0 + 8], [-2.6, y1 - 4]], { w: 2.4, cor: C.madeiraClara, trem: .2 });
    t.forma([[-9, y1 - 6], [9, y1 - 6], [10, y1 + 7], [-10, y1 + 7]], { cor: '#8fa7ae', r: 3, w: 2.2 });
    const corpo = [[-L + 7, y1 + 6], [L - 7, y1 + 6], [L, y1 + 17], [L + 2, yb - 12], [L - 3, yb], [0, yb + 7], [-L + 3, yb], [-L - 2, yb - 12], [-L, y1 + 17]];
    t.forma(corpo, { cor: z, r: 7, w: W, dentro: () => { t.mancha([[-L + 6, y1 + 13], [L - 6, y1 + 13], [L - 5, yb + 14], [-L + 5, yb + 14]], '#8fa7ae', { curva: false, r: 6 }); t.linha([[-L + 1.5, y1 + 22], [-L, yb - 12]], { w: 3.4, cor: '#e6efec' }); } });
    // folha atrás do monte, milho por cima
    t.folha(-6, y1 + 34, -2.45, 33, 12, C.folha, { w: 1.9, k: .15 }); t.folha(6, y1 + 30, -1.0, 27, 10, C.folhaClara, { w: 1.9, k: -.1 });
    const monte = [[-L + 11, yb - 3], [-L + 9, y1 + 47], [-15, y1 + 34], [1, y1 + 30], [16, y1 + 35], [L - 10, y1 + 48], [L - 11, yb - 3], [0, yb + 5]];
    t.forma(monte, { cor: '#f0c65c', curva: true, r: 0, w: 2, dentro: () => { t.mancha([[11, y1 + 10], [44, y1 + 10], [44, yb + 20], [-4, yb + 20], [12, yb - 10]], '#d9a648', chapa); for (let i = 0; i < 30; i++) { const u = (i * .618) % 1, v = (i + .5) / 30, X = (u - .5) * 44, Y = y1 + 36 + v * (h - 37); t.forma(elipse(X, Y, 3.7, 3, (i % 5) * .6), { cor: ['#fbdc86', '#f3c95c', '#e2ac47', '#f8d272'][i % 4], r: 0, w: 1, traco: '#a87632', trem: .1 }); } } });
    // beiço da pá, por cima do milho: é ele que mostra que isto é uma pá
    t.forma([[-L - 1, yb - 14], [-L + 8, yb - 12], [-L + 13, yb - 5], [0, yb + 1], [L - 13, yb - 5], [L - 8, yb - 12], [L + 1, yb - 14], [L - 2, yb + 1], [0, yb + 9], [-L + 2, yb + 1]], { cor: '#d3e0e0', r: 3, w: 2.1 }); }

  /** Foice de mão: cabo na vertical x = 0, lâmina em gancho embaixo, com o fio por dentro da curva. */
  function foice(t, y0, y1) { t.forma([[-7, y0 + 6], [-5, y0 - 1], [5, y0 - 1], [7, y0 + 6], [5.6, y0 + 22], [6.4, y1 - 4], [-6.4, y1 - 4], [-5.4, y0 + 22]], { cor: C.madeira, r: 3, w: W, trem: .3, sombra: [[[2, y0 - 5], [12, y0 - 5], [12, y1], [2, y1]]], curvaS: false }); t.linha([[-3, y0 + 8], [-2.6, y1 - 12]], { w: 2.4, cor: C.madeiraClara, trem: .2 });
    // por fora, um arco grande; por dentro, um arco menor e deslocado: a lâmina engorda no meio e acaba em ponta
    const cx = 41, cy = y1 + 32, a0 = PI * 1.17, a1 = -PI * .13, n = 26, fora = [], dentro = []; for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + (a1 - a0) * k, g = 8 + 14 * Math.sin(PI * Math.min(1, k * .8 + .12)) * (1 - k ** 5) - 8 * k ** 2, R = 50 + 3 * Math.sin(PI * k); fora.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); dentro.push([cx + Math.cos(a) * (R - Math.max(.5, g)), cy + Math.sin(a) * (R - Math.max(.5, g))]); }
    const meio = k => fora.map((p, i) => [p[0] + (dentro[i][0] - p[0]) * k, p[1] + (dentro[i][1] - p[1]) * k]);
    t.forma([...fora, ...dentro.slice().reverse()], { cor: '#b4bfc2', r: 0, w: W, trem: .3, dentro: () => { t.mancha([...meio(.66), ...meio(1.2).reverse()], '#eef2ee', chapa); t.mancha([...meio(-.1), ...meio(.24).reverse()], '#8e9aa3', chapa); const m = meio(.45); t.linha(m.slice(6, 12), { w: 2.6, cor: '#dfe6e4', trem: .1 }); t.mancha(bolha(t.r, ...m[17], 5, 3.4), '#b98a6c', { trem: .1 }); } });
    t.forma([[-8, y1 - 10], [8, y1 - 10], [9, y1 + 8], [-9, y1 + 8]], { cor: '#8f979c', r: 3, w: 2.2 }); }

  // ---------- as oito ferramentas ----------
  const GOTAS = [[0, 0, 12], [-13, 14, 12], [11, 22, 11], [-4, 36, 12], [-20, 44, 10], [12, 50, 10], [-10, 64, 10]];
  const area = [540, 480, 230, 320];
  const FER = {
    livre: t => { const a = -2.62, x = -15, y = -65; em(t, -(x * Math.cos(a) - y * Math.sin(a)), -(x * Math.sin(a) + y * Math.cos(a)), 0, () => mao(t, 'aponta', a)); },
    regador: t => { t.c.scale(.92, .92); t.c.translate(168, -70); em(t, 0, 0, -.16, () => { regador(t); em(t, 20, 0, 0, () => mao(t, 'punho', -PI / 2 + .12)); }); gotas(t, -167, 11, GOTAS); },
    enxada: t => { torroes(t, [[-30, -9, 3], [21, 5, 4.4]]); em(t, 128, -116, .66, () => { enxada(t, -60, 118); em(t, 20, 0, 0, () => mao(t, 'punho', -PI / 2 + .08)); }); torroes(t, [[-14, 5, 5.4], [2, 9, 6], [15, 13, 3.4], [-28, 7, 3]]); },
    semente: t => { semente(t, 0, 0, .5, 1.1); semente(t, 12, -9, -.7, 1.1); semente(t, -9, -12, 1.1, 1.1); em(t, 11, -84, 0, () => mao(t, 'pinca', -2.55)); semente(t, 3, -29, 1.3, 1.25); },
    cesto: t => { cesto(t, -138, 'fundo'); cesto(t, -138, 'frente'); cesto(t, -138, 'alca'); em(t, 5, -119, 0, () => mao(t, 'punho', PI + .3)); },
  };
  // dar comida: não é ferramenta da barra, é o gesto de alimentar a galinha
  FER.racao = t => { semente(t, 1, 0, .5, 1.35); semente(t, 14, -7, -.7, 1.3); semente(t, -10, -11, 1.1, 1.3); em(t, 101, -106, .93, () => { paDeRacao(t, -56, 38); em(t, 20, 0, 0, () => mao(t, 'punho', -PI / 2 + .08)); }); semente(t, 5, -21, 1.3, 1.4); semente(t, -6, -30, .2, 1.35); };
  // cortar o mato: O apoio fica na barriga da lâmina, onde o capim é cortado
  FER.foice = t => { for (const [x, y, a, l, c] of [[-58, -12, -2.3, 26, '#a8b272'], [-44, 4, 2.8, 22, '#c9bd7c'], [48, 2, -.4, 24, '#94a868'], [-62, -44, -1.9, 20, '#b9ba83']]) t.folha(x, y, a, l, 4, c, { k: .3, w: 1.6, nervura: false }); em(t, 40, -133, .8, () => { foice(t, -58, 42); em(t, 20, 0, 0, () => mao(t, 'punho', -PI / 2 + .08)); }); };
  FER.cestoFundo = dentroDoCesto;
  FER.cestoFrente = t => { cesto(t, -138, 'frente'); cesto(t, -138, 'alca'); em(t, 5, -119, 0, () => mao(t, 'punho', PI + .3)); };
  for (const [n, d] of Object.entries(FER)) LISTA['mao/' + n] = { modo: 'parada', area, quadros: [{ d, semente: 5 }], ...(['racao', 'foice', 'cestoFundo', 'cestoFrente'].includes(n) ? { novo: true } : {}) };
})(window);
