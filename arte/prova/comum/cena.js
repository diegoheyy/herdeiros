// A cena, uma vez só. As quatro versões leem daqui posição, luz e paleta.
// x cresce para baixo-direita, y para baixo-esquerda, z para cima. 1 = um quadrado do lote.
(function (g) {
  const TW = 128, TH = 64, ZH = 78.4;            // quadrado 2:1; ZH = altura de 1 unidade na mesma câmera (30 graus)
  const P = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z * ZH];
  const SOMBRA = [0.72, -0.34];                  // para onde a sombra cai no chão, por unidade de altura
  const COR = {
    traco: '#4a342a', creme: '#f4e8d2', parede: '#f3e5c9', paredeSuja: '#dccdb0',
    azul: '#9bb9c2', azulForte: '#7c9fab', azulClaro: '#c3d6da',
    salvia: '#a8b487', folha: '#92a968', folhaClara: '#b8c981', folhaEsc: '#6f8a57',
    madeira: '#c8a076', madeiraClara: '#dfc29a', madeiraEsc: '#987252', madeiraVelha: '#c0b09c',
    telha: '#cd8a6a', telhaClara: '#dba283', telhaEsc: '#b57456',
    terra: '#9c7556', terraEsc: '#86624a', terraSeca: '#cdb38a',
    grama: '#d3dab2', gramaSeca: '#eee5cf', campo: '#e6e8cc', campoSeco: '#ebe4d0', estrada: '#f2e4c8',
    cenoura: '#e38d4f', milho: '#efc65f', palha: '#d8bd7c',
    cinza: '#a9adb0', cinzaEsc: '#6c6f76', pneu: '#5d5c63', ferrugem: '#b9764f',
    pele: '#fbc6b1', pelesombra: '#eda792', branco: '#fbf5e8', vermelho: '#cf6f5c',
    ipe: '#f3cf62', ipeClaro: '#f9e08c'
  };
  function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const LADO = 7;
  const PORTEIRA = [1.05, 3.25];                 // vão na beira x = 7
  const CASA = { x: .45, y: .45, w: 3, d: 2.2, h: 1.62, cume: 2.6 };
  const CANTEIROS = [
    { x: .45, y: 3.55, w: 1.15, d: 3, planta: 'milho' },
    { x: 2.05, y: 3.55, w: 1.15, d: 3, planta: 'cenoura' },
    { x: 3.65, y: 3.55, w: 1.15, d: 3, planta: 'alface' }];
  const depois = [
    ['arvore', 5.1, .55], ['caminhonete', 5.35, 1.5], ['barril', 3.75, .85], ['vaso', 3.05, 2.85], ['vaso2', .75, 2.88],
    ['banco', 2.25, 2.95], ['lenha', 3.8, 2.05],
    ['caixoteCenoura', 5.45, 3.75], ['caixoteAlface', 6.2, 3.7], ['latao', 5.2, 3.35], ['espantalho', 1.02, 5.0],
    ['pessoa', 5.5, 5.0], ['cachorro', 6.35, 5.1], ['galinha', 5.3, 6.3, { v: 1 }], ['galinha', 6.15, 6.3, { v: 0 }], ['pintinho', 5.75, 6.6], ['pintinho', 5.95, 6.05],
    ['mao', 4.35, 4.75]
  ];
  const antes = [
    ['arvore', 5.1, .55], ['geladeira', 5.75, 1.55], ['barrilVelho', 3.85, 1.0], ['tabuas', 4.55, 2.6], ['pneu', 5.75, 3.45], ['pneuPilha', 6.3, 4.6],
    ['telhas', 2.3, 3.05], ['telhas', 3.6, 2.25], ['lata', 4.35, 3.7], ['lata', 5.2, 4.5, { d: 1 }], ['lata', 3.4, 4.6, { d: 1 }], ['lata', 1.75, 6.55],
    ['garrafa', 5.6, 5.5], ['garrafa', 1.85, 4.0, { d: 1 }], ['balde', 5.35, 6.4, {}], ['saco', 3.4, 6.45], ['caixote', 4.55, 5.8], ['papel', 4.75, 4.9], ['papel', 2.75, 4.0], ['papel', 6.05, 6.3],
    ['tijolos', .9, 3.15], ['roda', 6.45, 5.85], ['bota', 2.0, 5.35], ['poca', 5.55, 2.75],
    ['mao', 3.2, 5.35], ['pacote', 4.9, 4.2, { c: 0 }], ['pacote', 6.35, 4.0, { c: 1 }], ['pacote', 4.0, 6.75, { c: 2 }], ['pacote', 1.35, 5.75, { c: 1 }], ['pacote', 5.0, 6.65, { c: 0 }], ['pacote', 4.35, 3.15, { c: 2 }], ['pacote', 1.0, 4.4, { c: 0 }], ['lata', 5.15, 5.35], ['lata', 6.35, 6.65, { d: 1 }], ['papel', 1.5, 3.4], ['papel', 5.3, 3.9], ['garrafa', 6.75, 5.2, { d: 1 }]
  ];
  // mato: [x, y, tamanho, tipo]
  const mato = [];
  { const r = rng(11);
    const evita = (x, y) => (x > .3 && x < 3.7 && y > .3 && y < 2.9);
    let n = 0; while (n < 40) { const x = .2 + r() * 6.6, y = .2 + r() * 6.6; if (evita(x, y)) continue; mato.push([x, y, .5 + r() * .6, Math.floor(r() * 4)]); n++; } }
  g.CENA = { TW, TH, ZH, P, SOMBRA, COR, rng, LADO, PORTEIRA, CASA, CANTEIROS, antes, depois, mato };
})(typeof window !== 'undefined' ? window : globalThis);
