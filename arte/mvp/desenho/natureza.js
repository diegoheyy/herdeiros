// Etapa 7: as obras de água e energia (2 x 2 ou 1 x 1 quadrado, apoio no meio) e as pás do cata-vento.
// Vai em folha própria (grupo `natureza`), pequena, que o jogo só baixa quando a fazenda usa. Nomes provisórios.
(function (g) {
  const { P, COR: C } = g.CENA; const { sombra, luz, mistura, elipse } = g.T; const { LISTA, sCaixa, sCil, sOval, sombras, caixa, tubo, faixa, em, bolha, chapa } = g.MVP; const PI = Math.PI;
  const daqui = o => ({ depois: true, grupo: 'natureza', novo: true, ...o });
  const AREA = [460, 560, 230, 420];
  const fica = (nome, d, s, semente = 23) => { LISTA['cenario/' + nome] = daqui({ modo: 'parada', area: AREA, quadros: [{ semente, d }], s }); };
  const FERRO = '#8f979c', FERRO_ESC = '#6c6f76', AGUA = '#8fbfd2';
  const contorno = (t, a, b, w, cor) => { t.linha([a, b], { w: w + 2.4 }); t.linha([a, b], { w, cor }); };
  const tabua = (t, pts, cor, w = 2.3) => t.forma(pts, { cor, r: 1, w });
  const chao = (t, rx, ry, cor = '#e9dcc0') => t.mancha(bolha(t.r, 0, 4, rx, ry, 20, .06), cor, { trem: .4 });

  // ---------- poço: anel de pedra, dois postes, telhadinho e balde ----------
  function poco(t) { chao(t, 104, 52);
    const telhado = (y, cor) => tabua(t, [P(-.82, y, 1.66), P(.82, y, 1.66), P(.82, 0, 2.08), P(-.82, 0, 2.08)], cor, 2.6);
    telhado(-.42, sombra(C.telha, .6));
    // poste de trás
    const poste = x => { contorno(t, P(x, 0, .3), P(x, 0, 1.9), 8, C.madeira); };
    poste(-.6);
    tubo(t, 0, 6, 62, 62, 44, '#c9bba6', { a: .5, w: 2.8, reflexo: false, dentro: () => {
      for (const [z, n] of [[-6, 0], [-21, 1], [-36, 0]]) { t.linha(elipse(0, z - 2 + 14, 62, 31, 0, .05, PI - .05, 18), { w: 1.2, cor: '#8c7b66' }); for (let i = 0; i < 5; i++) { const u = (i + .35 + n * .5) * PI / 5; const x = Math.cos(u) * 62, y = z + 12 + Math.sin(u) * 31; t.linha([[x, y], [x, y - 14]], { w: 1.2, cor: '#8c7b66' }); } }
      for (const [x, y] of [[-34, 6], [16, -8], [-8, 20]]) t.mancha(bolha(t.r, x, y, 10, 5.5, 7, .12), '#d9ccb6', chapa); } });
    // boca: borda de pedra clara e a água lá dentro
    t.forma(elipse(0, -38, 66, 33), { cor: '#ded2bc', r: 0, w: 2.6 }); t.forma(elipse(0, -38, 48, 23), { cor: '#5f8fa5', r: 0, w: 2, sombra: [elipse(-8, -46, 46, 18)], corS: '#466f84' }); t.linha([[-12, -30], [6, -28]], { w: 2.6, cor: '#c3e0ea' });
    // sarilho, corda e balde
    contorno(t, P(-.6, 0, 1.46), P(.6, 0, 1.46), 7, C.madeiraEsc);
    const [X, Y] = P(.02, 0, 1.46); t.linha([[X, Y + 2], [X, Y + 22]], { w: 2, cor: '#8a6a4a' });
    tubo(t, X, Y + 48, 13, 16, 22, '#b9895a', { w: 2, topo: '#5f8fa5', reflexo: false }); t.linha([[X - 15, Y + 36], [X + 15, Y + 36]], { w: 2.4, cor: FERRO_ESC }); t.linha([[X - 15, Y + 27], [X, Y + 20], [X + 15, Y + 27]], { curva: true, w: 1.8 });
    poste(.6);
    const [a, b] = P(.62, 0, 1.46); contorno(t, [a + 4, b], [a + 16, b + 4], 3, FERRO); contorno(t, [a + 16, b + 4], [a + 16, b + 18], 3, FERRO);
    // oitão e telhado da frente
    tabua(t, [P(.72, -.36, 1.68), P(.72, 0, 2.02), P(.72, .4, 1.68)], C.madeiraClara);
    telhado(.52, C.telha);
    for (let i = 1; i < 7; i++) { const x = -.82 + i * 1.64 / 7; t.linha([P(x, .52, 1.66), P(x, 0, 2.08)], { w: 1.2, cor: '#a2664c' }); }
    contorno(t, P(-.84, 0, 2.09), P(.84, 0, 2.09), 3.4, C.telhaClara);
    const [u, v] = P(.72, .74); tubo(t, u, v, 13, 15, 20, '#c9d0d3', { w: 2, topo: AGUA, reflexo: false }); }

  // ---------- caixa-d'água: tanque de madeira sobre quatro pés ----------
  function caixaDagua(t) { chao(t, 96, 48);
    const pe = (x, y) => contorno(t, P(x * 1.18, y * 1.18, 0), P(x, y, 1.16), 8, C.madeiraEsc);
    const K = .52;
    pe(-K, -K); pe(K, -K); pe(-K, K);
    const trava = (a, b) => { contorno(t, P(a[0], a[1], .18), P(b[0], b[1], .94), 3.4, C.madeira); contorno(t, P(a[0], a[1], .94), P(b[0], b[1], .18), 3.4, C.madeira); };
    trava([-K, K], [K, K]); trava([K, K], [K, -K]);
    // cano que desce, com a torneira
    const [c, d] = P(0, 0, 0); contorno(t, [c - 8, d - 92], [c - 8, d - 6], 6, FERRO); contorno(t, [c - 8, d - 14], [c + 10, d - 8], 5, FERRO); t.forma(elipse(c + 12, d - 14, 6, 3.4), { cor: C.vermelho, r: 0, w: 1.6 });
    pe(K, K);
    caixa(t, -.68, -.68, 1.14, 1.36, 1.36, .12, C.madeira, { wi: 1.6 });
    const base = -.5 * 0 - 1.26 * 78.4;
    tubo(t, 0, base, 64, 60, 96, '#d2a979', { a: .45, w: 2.8, dentro: () => { for (let x = -52; x <= 52; x += 13) t.linha([[x, base - 100], [x * 1.04, base + 30]], { w: 1.1, cor: '#a67c54' }); } });
    for (const k of [.1, .76]) t.forma(faixa(0, base, 64, 60, 96, k, k + .1, .45), { cor: FERRO_ESC, r: 0, w: 1.6 });
    // marca de gota
    t.forma([[-22, base - 2], [-34, base - 20], [-22, base - 46], [-10, base - 20]], { cor: AGUA, curva: true, w: 2 }); t.linha([[-28, base - 20], [-25, base - 30]], { w: 2.4, cor: '#e3f2f7' });
    // tampa em cone
    const topo = base - 96;
    t.forma([...elipse(0, topo, 70, 32, 0, 0, PI, 18), [0, topo - 46]], { cor: C.telha, r: 3, w: 2.6, sombra: [[[10, topo - 60], [90, topo], [90, topo + 50], [28, topo + 30]]] });
    for (const x of [-46, -22, 2, 26, 48]) t.linha([[x * .12, topo - 40], [x * 1.25, topo + 24 * Math.sqrt(1 - (x / 66) ** 2)]], { w: 1.2, cor: '#a2664c' });
    t.forma(elipse(0, topo - 48, 7, 7), { cor: C.madeiraEsc, r: 0, w: 1.8 });
    // escada encostada
    const esc = [[.86, .5], [.86, .2]]; for (const [x, y] of esc) contorno(t, P(x, y, 0), P(x - .24, y, 1.8), 3.4, C.madeiraClara);
    for (let z = .22; z < 1.7; z += .24) { const x = .86 - .24 * z / 1.8; contorno(t, P(x, .5, z), P(x, .2, z), 2.4, C.madeiraClara); } }

  // ---------- irrigador: cano de jardim com cabeça e mangueira ----------
  function irrigador(t) {
    t.mancha(bolha(t.r, 0, 2, 40, 19, 12, .1), '#d9c3a0', { trem: .4 });
    // mangueira enrolada
    const m = [[-52, 6], [-34, 16], [-14, 10], [-20, 0], [-6, -2], [2, 2]];
    t.linha(m, { curva: true, w: 9 }); t.linha(m, { curva: true, w: 5.6, cor: '#7f9a5c' });
    tubo(t, 0, 4, 15, 12, 10, FERRO, { a: .5, w: 2.2, topo: '#b9c0c4', reflexo: false });
    contorno(t, [0, -4], [0, -44], 10, '#c9d0d3');
    tubo(t, 0, -40, 9, 9, 10, C.azulForte, { w: 2.2, topo: C.azulClaro, reflexo: false });
    // braços com os bicos
    for (const [a, b] of [[-26, -50], [26, -58]]) { contorno(t, [0, -52], [a, b], 5, C.azulForte); t.forma(elipse(a, b, 6.4, 6), { cor: C.vermelho, r: 0, w: 2 }); }
    t.forma(elipse(0, -54, 8.5, 8), { cor: C.milho, r: 0, w: 2.2 }); t.linha([[-3, -57], [1, -58]], { w: 2, cor: '#fbf0bd' }); }

  // ---------- placa de sol: tábua de células inclinada para a frente ----------
  function placaDeSol(t) {
    const q = (x, y, z) => P(x, y, z); const L = .46;
    const A = q(-L, .36, .26), B = q(L, .36, .26), D = q(L, -.3, .86), E = q(-L, -.3, .86);
    for (const x of [-.32, .32]) { contorno(t, q(x, -.22, 0), q(x, -.22, .76), 5, FERRO); contorno(t, q(x, .26, 0), q(x, .26, .32), 5, FERRO); }
    // espessura da placa
    tabua(t, [A, B, [B[0], B[1] + 7], [A[0], A[1] + 7]], '#b9c0c4', 2);
    tabua(t, [B, D, [D[0], D[1] + 7], [B[0], B[1] + 7]], '#8f979c', 2);
    t.forma([A, B, D, E], { cor: '#dfe4e5', r: 2, w: 2.6 });
    const m = (p, r, u) => [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u];
    const no = (u, v) => m(m(A, B, u), m(E, D, u), v);
    const celulas = [no(.07, .09), no(.93, .09), no(.93, .91), no(.07, .91)];
    t.forma(celulas, { cor: '#57718c', r: 1, w: 1.8 });
    for (let i = 1; i < 4; i++) t.linha([no(.07 + i * .215, .09), no(.07 + i * .215, .91)], { w: 1.4, cor: '#a9c0d4' });
    for (const v of [.36, .64]) t.linha([no(.07, v), no(.93, v)], { w: 1.4, cor: '#a9c0d4' });
    t.linha([no(.13, .58), no(.27, .84)], { w: 4, cor: '#cfe2f0' }); t.linha([no(.22, .56), no(.3, .7)], { w: 2.4, cor: '#cfe2f0' });
    }

  // ---------- cata-vento: torre de ferro; as pás vão à parte ----------
  const ALTO = 2.7, PE = .62, TOPO = .14;
  function catavento(t) { chao(t, 92, 46);
    const canto = (x, y, z) => { const k = PE + (TOPO - PE) * z / ALTO; return P(x * k, y * k, z); };
    const perna = (x, y, w, cor) => contorno(t, canto(x, y, 0), canto(x, y, ALTO), w, cor);
    const lados = (a, b, cor) => { const niveis = [0, .8, 1.55, 2.2, ALTO]; for (let i = 0; i < niveis.length - 1; i++) { const [z0, z1] = [niveis[i], niveis[i + 1]]; contorno(t, canto(...a, z0), canto(...b, z1), 2, cor); contorno(t, canto(...b, z0), canto(...a, z1), 2, cor); contorno(t, canto(...a, z1), canto(...b, z1), 2.6, cor); } };
    perna(-1, -1, 4.6, FERRO_ESC); lados([-1, -1], [1, -1], FERRO_ESC); lados([-1, -1], [-1, 1], FERRO_ESC);
    perna(1, -1, 4.6, FERRO); perna(-1, 1, 4.6, FERRO);
    lados([-1, 1], [1, 1], FERRO); lados([1, 1], [1, -1], FERRO);
    perna(1, 1, 5.4, '#a9b0b4');
    // sapatas de pedra
    for (const [x, y] of [[-1, 1], [1, 1], [1, -1]]) { const [a, b] = canto(x, y, 0); tubo(t, a, b + 3, 10, 9, 8, '#c9bba6', { w: 1.8, topo: '#ded2bc', reflexo: false }); }
    // caixa de engrenagem e o leme para trás
    const [X, Y] = P(0, 0, ALTO);
    contorno(t, [X, Y - 12], [X + 52, Y - 34], 4, FERRO_ESC);
    t.forma([[X + 40, Y - 28], [X + 82, Y - 66], [X + 88, Y - 30], [X + 54, Y - 14]], { cor: C.vermelho, r: 3, w: 2.4, sombra: [[[X + 40, Y - 30], [X + 100, Y - 42], [X + 100, Y], [X + 40, Y]]] }); t.linha([[X + 58, Y - 34], [X + 78, Y - 46]], { w: 3, cor: '#fbf0d8' });
    tubo(t, X, Y + 2, 14, 14, 18, '#a9b0b4', { w: 2.2, topo: '#dfe4e5', reflexo: false }); }
  /** Oito pás: um oitavo de volta em seis quadros emenda sozinho. */
  function pasDoCatavento(t, giro) { const [X, Y] = P(0, 0, ALTO);
    t.c.translate(X - 8, Y - 8); t.c.transform(.92, .16, 0, 1, 0, 0);
    const aro = elipse(0, 0, 50, 50); aro.push(aro[0], aro[1]); t.linha(aro, { w: 4.4 }); t.linha(aro, { w: 2, cor: FERRO });
    for (let i = 0; i < 8; i++) em(t, 0, 0, giro + i * PI / 4, () => { contorno(t, [0, 0], [0, -38], 2.4, FERRO); t.forma([[-5, -28], [-17, -72], [5, -76], [6, -29]], { cor: i % 2 ? '#fbf3e0' : '#f1e6cd', r: 3, w: 2.2 }); t.linha([[0, -34], [-5, -69]], { w: 1.2, cor: '#c0a271' }); });
    t.forma(elipse(0, 0, 11, 11), { cor: C.vermelho, r: 0, w: 2.4 }); t.forma(elipse(-3, -3, 3, 3), { cor: '#eeaa98', r: 0, w: 0 }); }

  // ---------- bateria: caixa de madeira com tampa e o raio pintado ----------
  function bateria(t) {
    caixa(t, -.36, -.28, 0, .72, .56, .46, '#c8a076', { wi: 1.5, dentro: () => { for (const z of [.15, .31]) { t.linha([P(-.36, .28, z), P(.36, .28, z)], { w: 1.2, cor: '#987252' }); t.linha([P(.36, .28, z), P(.36, -.28, z)], { w: 1.2, cor: '#7a5a40' }); } } });
    // tampa um pouco maior
    caixa(t, -.4, -.32, .46, .8, .64, .12, '#8fa9b0', { wi: 1.5 });
    // cantoneiras
    for (const [x, y] of [[-.36, .28], [.36, .28], [.36, -.28]]) contorno(t, P(x, y, .02), P(x, y, .44), 3.6, FERRO);
    // raio na frente
    const [X, Y] = P(-.02, .3, .24); t.forma([[X + 4, Y - 19], [X - 11, Y + 2], [X - 1, Y + 2], [X - 6, Y + 19], [X + 12, Y - 5], [X + 2, Y - 5], [X + 8, Y - 19]], { cor: C.ipe, r: .5, w: 2.2 });
    // os dois polos e o fio
    for (const [x, cor] of [[-.16, C.vermelho], [.18, '#5d5c63']]) { const [a, b] = P(x, -.04, .58); tubo(t, a, b, 6.5, 6, 11, cor, { w: 1.8, topo: '#dfe4e5', reflexo: false }); }
    const [a, b] = P(.18, -.04, .72); const fio = [[a, b], [a + 22, b - 6], [a + 30, b + 20], [a + 24, b + 50]]; t.linha(fio, { curva: true, w: 5 }); t.linha(fio, { curva: true, w: 2.6, cor: '#5d5c63' }); }

  fica('poco', poco, sombras(sCil(0, 0, .68, .6), sCaixa(-.82, -.5, 1.64, 1, .16, 1.75), sOval(1, .5, 18, 9)));
  fica('caixaDagua', caixaDagua, sombras(sCil(0, 0, .6, .25), sCaixa(-.52, -.52, 1.04, 1.04, 1.5, 1.2)));
  fica('irrigador', irrigador, sombras(sOval(.14, -.06, 26, 11)));
  fica('placaDeSol', placaDeSol, sombras(sCaixa(-.42, -.28, .84, .6, .3, .3)));
  fica('catavento', catavento, sombras(sCaixa(-.46, -.46, .92, .92, .5), sCaixa(-.16, -.16, .32, .32, 2.9)));
  fica('bateria', bateria, sombras(sCaixa(-.38, -.3, .76, .6, .58)));
  // um oitavo de volta em seis quadros; mesmo apoio do cata-vento
  LISTA['cenario/pasDoCatavento'] = daqui({ modo: 'animada', ms: 150, area: AREA, quadros: Array.from({ length: 6 }, (_, i) => ({ semente: 31, d: t => pasDoCatavento(t, i / 6 * PI / 4) })) });
})(window);
