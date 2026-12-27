// Monta o lote (antes ou depois) com as figuras da versão 1. troca = {nome: imagem} usado pela versão 4.
(function (g) {
  const N = g.CENA, { P, COR: C, rng, LADO: L, PORTEIRA: PT } = N; const { sombra, varia, mistura, elipse, curva } = g.T; const { F, S } = g.FIG1;
  function chao(t, velha, W, H, ox, oy) {
    const c = t.c, r = t.r; const pol = (q, cor) => t.mancha(q, cor, { curva: false, r: 0 });
    const campo = velha ? C.campoSeco : C.campo; c.fillStyle = campo; c.fillRect(-ox, -oy, W, H);
    for (let i = 0; i < 46; i++) { const x = -5 + r() * 17, y = -5 + r() * 17; const p = P(x, y); t.mancha(elipse(p[0], p[1], 60 + r() * 90, 18 + r() * 24), mistura(campo, r() < .5 ? '#f3eddb' : '#d3d9b4', .5), { curva: false, r: 0, trem: 4 }); }
    // estrada
    const e = (a, b) => [P(a, -7), P(b, -7), P(b, 15), P(a, 15)]; pol(e(7.3, 9.6), C.estrada); t.linha([P(7.3, -7), P(7.3, 15)], { w: 1.7, cor: '#a48b68', trem: 2, falha: .03 }); t.linha([P(9.6, -7), P(9.6, 15)], { w: 1.7, cor: '#a48b68', trem: 2, falha: .03 });
    for (const a of [7.95, 8.85]) { const q = []; for (let i = -7; i <= 15; i += 1) q.push(P(a + .04 * Math.sin(i * 2), i)); t.linha(q, { curva: true, w: 9, cor: '#e6d3ae', trem: 1.5 }); }
    // lote
    const lote = [P(0, 0), P(L, 0), P(L, L), P(0, L)]; const base = velha ? C.gramaSeca : C.grama;
    t.forma(lote, { cor: base, r: 2, w: 0, dentro: () => {
      for (let i = 0; i < 40; i++) { const p = P(r() * L, r() * L); t.mancha(elipse(p[0], p[1], 25 + r() * 55, 9 + r() * 16), velha ? mistura(base, ['#e2d5b6', '#f5eedd', '#dbdab9'][i % 3], .6) : mistura(base, ['#e2e5c2', '#c6d09f'][i % 2], .5), { curva: false, r: 0, trem: 3 }); }
      if (!velha) { // caminho de terra batida da porteira ate a porta
        const cam = curva([P(7.2, 1.2), P(4.6, 1.35), P(4.3, 2.8), P(1.6, 2.72), P(1.5, 3.2), P(3.6, 3.42), P(5, 3.3), P(7.2, 3.15)], true, 10); t.mancha(cam, C.estrada, { curva: false, r: 0, trem: 2 }); t.linha(cam.slice(12, 74), { w: 1.4, cor: '#b39a72', falha: .05, trem: 1.5 });
        // riscos do quadriculado, falhados como os do azulejo da referencia
        for (let i = 1; i < L; i++) { if (i > 4) t.linha([P(i, 3.5), P(i, L)], { w: 1.1, cor: '#a3a772', falha: .06 }); }
        for (let j = 4; j < L; j++) t.linha([P(4.9, j), P(L, j)], { w: 1.1, cor: '#a3a772', falha: .06 });
      } else for (let i = 0; i < 22; i++) { const x = .3 + r() * 6.3, y = .3 + r() * 6.3; t.linha([P(x, y), P(x + .15, y + .08), P(x + .2, y + .26), P(x + .38, y + .3)], { w: 1.2, cor: '#b9a67e' }); }
      // sujeirinha: caco, folha seca, farelo
      if (velha) for (let i = 0; i < 130; i++) { const p = P(.15 + r() * 6.7, .15 + r() * 6.7), s = 1.6 + r() * 2.6; t.forma(elipse(p[0], p[1], s * 1.4, s * .8, r() * 3, 0, 7, 7), { cor: ['#c98a62', '#a3b077', '#d9b45f', '#fbf7ec', '#8fb4d0', '#a8896a'][r() * 6 | 0], r: 0, w: .8, trem: .2 }); }
    } });
    for (let i = 0; i < 60; i++) { const x = -4 + r() * 15, y = -4 + r() * 15; if (x > -.3 && x < 9.7 && y > -.3 && y < 7.3) continue; if (x > 7.1 && x < 9.8) continue; F.tufo(t, x, y, { k: .8 + r() * .6 }); }
  }
  function itens(velha) {
    const l = []; const add = (nome, x, y, o = {}, k) => l.push({ nome, x, y, o: { ...o, velha }, k: k ?? x + y });
    for (let i = 0; i < L; i++) { // cerca
      add('cercaTramo', i, 0, { b: [i + 1, 0], k: i }, i - .4); add('cercaTramo', 0, i, { b: [0, i + 1], k: 20 + i }, i - .4);
      add('cercaTramo', i, L, { b: [i + 1, L], k: 40 + i, frente: 'y' }, i + L + .9);
      if (i !== 1 && i !== 2) { const a = i === 3 ? PT[1] : i, b = i === 0 ? PT[0] : i + 1; add('cercaTramo', L, a, { b: [L, b], k: 60 + i, frente: 'x' }, i + L + .9); }
    }
    for (let i = 0; i <= L; i++) { add('mourao', i, 0, { k: i }, i - .1); if (i) add('mourao', 0, i, { k: 20 + i }, i - .1); if (i < L) add('mourao', i, L, { k: 40 + i }, i + L + 1); if (![1, 2, 3].includes(i) && i) add('mourao', L, i, { k: 60 + i }, i + L + 1); }
    add('mouraoPorteira', L, PT[0], {}, L + PT[0] - .2); add('mouraoPorteira', L, PT[1], {}, L + PT[1] + .4); add('porteira', L, PT[0] - .02, {}, L + PT[0] - .1);
    add('casa', N.CASA.x, N.CASA.y, {}, 3.6);
    for (const q of N.CANTEIROS) { add('canteiro', q.x, q.y, q, q.x + q.y + .2);
      if (!velha) { const n = q.planta === 'milho' ? 5 : 5; let i = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < n; b++) { const x = q.x + .33 + a * .5, y = q.y + .36 + b * .57; add(q.planta, x, y, { z: .2, i: i++, k: 1 }, x + y + .1 + (q.x < 3 ? 0 : 0)); } } }
    if (velha) N.mato.forEach(([x, y, k, tp]) => add('mato', x, y, { k, tp }));
    else { for (const [x, y] of [[.2, 3.2], [6.7, .4], [6.75, 6.6], [4.95, 6.75], [6.7, 3.6], [1.8, 6.8], [3.42, 6.8], [4.3, .3], [6.2, .5]]) add('tufo', x, y, { k: 1.1 }); for (const [x, y] of [[4.95, 3.55], [4.9, 6.7], [6.75, 5.75], [.25, 2.9]]) add('pedra', x, y, { k: .8 }); }
    for (const [n, x, y, o] of velha ? N.antes : N.depois) add(n, x, y, o || {}, n === 'mao' ? 99 : n === 'caminhonete' ? x + y + 1.2 : n === 'poca' ? 0 : undefined);
    // em volta: mato no lote vizinho e uma placa
    const r = rng(5); for (let i = 0; i < 26; i++) { const s = r() < .5; const x = s ? -.5 - r() * 3.5 : r() * 7, y = s ? r() * 9 : L + .6 + r() * 3; add('mato', x, y, { k: .7 + r() * .7, tp: r() * 4 | 0 }); }
    for (let i = 0; i < 12; i++) add('mato', 1 + r() * 6, -.6 - r() * 2.6, { k: .7 + r() * .6, tp: r() * 4 | 0 }); for (let i = 0; i < 14; i++) add('mato', 10 + r() * 2.5, -1 + r() * 8, { k: .7 + r() * .6, tp: r() * 4 | 0 });
    return l.sort((a, b) => a.k - b.k);
  }
  function cena(ctx, { velha, W, H, ox, oy, k = 1, troca }) {
    ctx.save(); ctx.scale(k, k); W /= k; H /= k; ctx.translate(ox, oy); const t = new g.Traco(ctx, velha ? 4 : 9);
    chao(t, velha, W, H, ox, oy); const l = itens(velha);
    // sombras: uma camada so, para nao somar uma em cima da outra
    const m = ctx.getTransform(), s = document.createElement('canvas'); s.width = ctx.canvas.width; s.height = ctx.canvas.height; const sc = s.getContext('2d', { willReadFrequently: true }); sc.setTransform(m); const ts = new g.Traco(sc, 3);
    for (const i of l) if (S[i.nome]) ts.mancha(S[i.nome](i.x, i.y, i.o), '#6d5a78', { curva: false, r: 0 });
    for (const i of l) if (i.nome === 'mato') { const p = P(i.x, i.y); ts.mancha(elipse(p[0] + 8 * i.o.k, p[1] + 1, 21 * i.o.k, 7 * i.o.k), '#6d5a78', { curva: false, r: 0 }); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = .27; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(s, 0, 0); ctx.restore();
    let n = 0; for (const i of l) { t.semente(1000 + n++ * 13); if (troca && troca[i.nome]) troca[i.nome](t, i); else F[i.nome](t, i.x, i.y, i.o); }
    ctx.restore(); clima(ctx, velha);
  }
  // luz amarela por cima e um granulado de papel bem leve
  function clima(ctx, velha) { const { width: w, height: h } = ctx.canvas; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = velha ? '#fbf5ef' : '#fffbf3'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'soft-light'; const g1 = ctx.createRadialGradient(w * .2, h * .05, 0, w * .2, h * .05, w * 1.05); g1.addColorStop(0, 'rgba(255,222,140,.42)'); g1.addColorStop(1, 'rgba(255,226,150,0)'); ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h); ctx.restore(); }
  g.CENA1 = { cena, itens, chao, clima };
})(window);
