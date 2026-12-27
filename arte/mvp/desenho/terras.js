// Terras. Duas partes em cada quadrado:
//   - o que chega na beira é igual em todos os quadros e se repete de 1 em 1: por isso não há costura;
//   - o que muda de um quadro para o outro fica sempre longe da beira.
// O recorte passa um pouco do losango, com beira irregular, e o quadrado seguinte cobre a sobra.
(function (g) {
  const { P, COR: C, rng } = g.CENA; const { sombra, luz, mistura, varia, elipse } = g.T; const { LISTA, chapa, bolha } = g.MVP; const F1 = g.FIG1.F; const PI = Math.PI;
  const U = (u, v) => P(u - .5, v - .5);

  function recorte(r) {
    const s = [], n = 13, sai = () => .016 + r() * .034;       // em quadrados: 2 a 6 px na folha
    for (let i = 0; i < n; i++) s.push(U(i / n, -sai())); for (let i = 0; i < n; i++) s.push(U(1 + sai(), i / n));
    for (let i = 0; i < n; i++) s.push(U(1 - i / n, 1 + sai())); for (let i = 0; i < n; i++) s.push(U(-sai(), 1 - i / n)); return s;
  }
  function chao(t, semente, cor, f) { const r = rng(semente * 97 + 5), c = t.c; c.save(); t.caminho(g.T.curva(recorte(r), true, 4)); c.fillStyle = cor; c.fill(); c.clip(); f(r); c.restore(); }
  const nodoa = (t, r, x, y, rx, ry, cor) => { const p = U(x, y), a = r() * 7, b = r() * 7, s = []; for (let i = 0; i < 24; i++) { const q = i / 24 * 2 * PI, k = 1 + .16 * Math.sin(q * 2 + a) + .1 * Math.sin(q * 3 + b); s.push([p[0] + Math.cos(q) * rx * k, p[1] + Math.sin(q) * ry * k]); } t.mancha(s, cor, { trem: .3 }); };

  // ---------- abandonado: o chão seco (a mais: ainda sem nome no contrato) e, por cima, o capim ----------
  const seco = C.gramaSeca;
  const farelo = (t, r, n) => { for (let i = 0; i < n; i++) { const p = U(.2 + r() * .6, .2 + r() * .6), s = 1.5 + r() * 1.6; t.forma(elipse(p[0], p[1], s * 1.4, s * .8, r() * 3, 0, 7, 7), { cor: ['#c98a62', '#a3b077', '#d9b45f', '#a8896a'][r() * 4 | 0], r: 0, w: .8, trem: .2 }); } };
  const racha = (t, r, x, y) => t.linha([U(x, y), U(x + .13, y + .06), U(x + .17, y + .2), U(x + .32, y + .24)], { w: 1.2, cor: '#b9a67e' });
  const moita = (x, y, k, tp) => ({ x, y, k, tp });
  const SECOS = [
    { n: [[.5, .5, 30, 10, '#ebe1c9']] }, { n: [[.45, .52, 32, 11, '#e8ddc1']], rachas: [[.3, .4]] }, { n: [[.58, .44, 24, 9, '#e6e1c0']] },
    { n: [[.42, .58, 26, 8, '#e8ddc1']], farelo: 3 }, { n: [[.55, .5, 30, 10, '#e6e1c0']], rachas: [[.46, .5]], farelo: 2 }, { n: [[.5, .5, 34, 12, '#e3dfbb']] },
  ];
  const chaoSeco = (m, i) => t => chao(t, i, seco, r => { for (const [x, y, rx, ry, cor] of m.n) nodoa(t, r, x, y, rx, ry, cor); for (const [x, y] of m.rachas || []) racha(t, r, x, y); farelo(t, r, m.farelo || 0); });
  // só o capim, sem chão, do mais ralo ao mais alto: quem desenha escolhe pela densidade do lugar e ele entra na ordem de profundidade
  const MATOS = [
    { tufos: [[.64, .38]] }, { tufos: [[.34, .6], [.6, .5]] }, { tufos: [[.3, .42], [.66, .62], [.56, .3]] },
    { moitas: [moita(.42, .42, .6, 2)] }, { moitas: [moita(.56, .38, .72, 0)], tufos: [[.3, .68]] }, { moitas: [moita(.32, .54, .55, 3), moita(.6, .4, .68, 2)] },
    { moitas: [moita(.42, .3, .85, 1), moita(.7, .56, .55, 0)] }, { moitas: [moita(.3, .3, .8, 0), moita(.68, .36, .66, 2), moita(.42, .68, .5, 3)] },
    { moitas: [moita(.52, .34, .95, 2), moita(.27, .6, .62, 0)] }, { moitas: [moita(.3, .4, .8, 2), moita(.62, .28, 1, 1), moita(.62, .66, .66, 0)] },
  ];
  const capinzal = m => t => { for (const [x, y] of m.tufos || []) F1.tufo(t, x - .5, y - .5, { k: 1.05, cor: '#a9a26a' }); for (const q of (m.moitas || []).slice().sort((a, b) => a.x + a.y - b.x - b.y)) F1.mato(t, q.x - .5, q.y - .5, q); };
  const sombraDoCapim = m => m.moitas && g.MVP.sombras(...m.moitas.map(q => { const p = U(q.x, q.y); return elipse(p[0] + 8 * q.k, p[1] + 1, 21 * q.k, 7 * q.k); }));

  // ---------- limpo: grama clara e calma ----------
  const LIMPOS = [
    {}, { n: [[.5, .52, 32, 11, '#d9dfba']] }, { n: [[.36, .5, 20, 8, '#cdd6ab']], risco: [[.62, .6]] }, { igual: 0 },
    { risco: [[.36, .4], [.66, .56]] }, { n: [[.62, .46, 24, 9, '#dae0bb'], [.36, .62, 13, 5, '#cfd8ae']] }, { igual: 0 },
    { n: [[.45, .58, 26, 8, '#ced7ad']], flor: [[.6, .4, C.branco]] }, { igual: 1 }, { n: [[.56, .4, 28, 9, '#d9dfba']], risco: [[.34, .6]] }, { igual: 0 },
    { pedra: [[.4, .62]], n: [[.6, .42, 18, 7, '#cdd6ab']] },
  ];
  const limpo = (m, i) => t => chao(t, i + 20, C.grama, r => {
    for (const [x, y, rx, ry, cor] of m.n || []) nodoa(t, r, x, y, rx, ry, cor);
    for (const [x, y] of m.risco || []) { const p = U(x, y); for (const u of [-.7, 0, .7]) t.linha([[p[0] + u * 5, p[1]], [p[0] + u * 9, p[1] - 6 + Math.abs(u) * 2]], { w: 1.3, cor: '#a7b179', trem: .2 }); }
    for (const [x, y] of m.pedra || []) { const p = U(x, y); t.forma(bolha(r, p[0], p[1], 5, 3.2, 7, .12), { cor: '#dcd5c6', curva: true, w: 1.1, trem: .2 }); }
    for (const [x, y, cor] of m.flor || []) { const p = U(x, y); t.linha([[p[0], p[1]], [p[0] + .6, p[1] - 6]], { w: 1.2, cor: '#8fa265', trem: .1 }); t.uniao([0, 1, 2, 3, 4].map(a => elipse(p[0] + .6 + 2.7 * Math.cos(a * 1.257), p[1] - 8.5 + 2.3 * Math.sin(a * 1.257), 2.1, 1.9)), { cor, w: .9, r: 0, trem: .1 }); t.mancha(elipse(p[0] + .6, p[1] - 8.5, 1.3), C.milho, { ...chapa, trem: 0 }); }
  });

  // ---------- canteiro: três leiras ao longo de x, com a curva que se repete a cada quadrado ----------
  const onda = (u, f) => .012 * Math.sin(2 * PI * u + f) + .007 * Math.sin(4 * PI * u + f * 2);
  function leiras(t, cor, claro, escuro) {
    const L = []; for (let i = -4; i <= 44; i++) L.push(i / 40);
    for (let k = -1; k <= 3; k++) { const f = ((k + 3) % 3) * 2.1, v0 = (k + .5) / 3;
      const tira = (a, b, w) => [...L.map(u => U(u, v0 + a + onda(u, f))), ...L.slice().reverse().map(u => U(u, v0 + b + onda(u, f + w)))];
      t.c.fillStyle = claro; t.caminho(tira(-.092, .052, .8)); t.c.fill();
      t.c.fillStyle = escuro; t.caminho(tira(.128, .168, 1.4)); t.c.fill(); }
  }
  const TORROES = [[[.3, .2, 3.4], [.66, .52, 4]], [[.62, .18, 3.8]], [], [[.24, .82, 3.6], [.74, .55, 3]], [[.36, .56, 3.8]]];
  const BRILHOS = [[[.4, 0, 9]], [[.3, 1, 11], [.66, 2, 7]], [[.6, 1, 8]], [[.34, 2, 10]], [[.62, 0, 10], [.3, 1, 6]]];
  const terra = (q, i, molhada) => { const cor = molhada ? '#7b5946' : C.terra, claro = molhada ? '#89664f' : '#ad8664', escuro = molhada ? '#644638' : C.terraEsc;
    return t => chao(t, i + 40, cor, r => { leiras(t, cor, claro, escuro);
      for (let j = 0; j < 7; j++) { const p = U(.14 + r() * .72, (Math.floor(r() * 3) + .2 + r() * .5) / 3 * .8 + .1); t.mancha(elipse(p[0], p[1], 2 + r() * 2, 1.2 + r()), r() < .5 ? escuro : claro, { ...chapa, trem: 0 }); }
      for (const [x, y, s] of q) { const p = U(x, y); t.forma(bolha(r, p[0], p[1] - s * .3, s * 1.25, s * .85, 8, .16), { cor: luz(claro, molhada ? .06 : .18), curva: true, w: 1.1, traco: molhada ? '#553b2f' : '#7a5842', trem: .2, sombra: [[[p[0] + s * .2, p[1] - s * 2], [p[0] + s * 2, p[1] - s * 2], [p[0] + s * 2, p[1] + s], [p[0], p[1] + s]]], curvaS: false }); }
      if (molhada) for (const [x, k, l] of BRILHOS[i]) t.linha([U(x - l / 90, (k + .3) / 3), U(x + l / 90, (k + .3) / 3)], { w: 2.2, cor: '#a08c86', trem: .2 }); }); };

  // ---------- estrada (a mais: ainda sem nome no contrato). Um sulco de roda por quadrado: 2 quadrados fazem a estrada ----------
  const estrada = (eixo, i) => t => chao(t, i + 60, C.estrada, r => { const E = (a, b) => eixo === 'x' ? U(a, b) : U(b, a), L = []; for (let j = -4; j <= 44; j++) L.push(j / 40);
    t.c.fillStyle = '#e8d6b3'; t.caminho([...L.map(a => E(a, .43 + onda(a, 1))), ...L.slice().reverse().map(a => E(a, .57 + onda(a, 2.2)))]); t.c.fill();
    if (i === 1) { const p = E(.4, .78); t.forma(bolha(r, p[0], p[1], 4.4, 3, 7, .12), { cor: '#ddd2bd', curva: true, w: 1.1, traco: '#a48b68', trem: .2 }); } if (i === 0) t.linha([E(.3, .24), E(.42, .27), E(.5, .22)], { w: 1.2, cor: '#cdb78f' }); if (i === 0) t.linha([E(.55, .5), E(.74, .5)], { w: 1.3, cor: '#d4bd93', trem: .2 }); });

  const area = [200, 260, 100, 170];
  LISTA['terra/mato'] = { modo: 'variada', area, quadros: MATOS.map((m, i) => ({ d: capinzal(m), s: sombraDoCapim(m), semente: 60 + i * 7 })) };
  LISTA['terra/seco'] = { modo: 'variada', area, quadros: SECOS.map((m, i) => ({ d: chaoSeco(m, i), semente: 100 + i })) };
  LISTA['terra/limpo'] = { modo: 'variada', area, quadros: LIMPOS.map((m, i) => ({ d: limpo(m, i), semente: 30 + i, igual: m.igual })) };
  LISTA['terra/preparado'] = { modo: 'variada', area, quadros: TORROES.map((q, i) => ({ d: terra(q, i, false), semente: 80 + i })) };
  LISTA['terra/molhado'] = { modo: 'variada', area, quadros: TORROES.map((q, i) => ({ d: terra(q, i, true), semente: 80 + i })) };
  for (const [n, e] of [['estradaX', 'x'], ['estradaY', 'y']]) LISTA['terra/' + n] = { modo: 'variada', area, quadros: [0, 1].map(i => ({ d: estrada(e, i), semente: 90 + i })) };
})(window);
