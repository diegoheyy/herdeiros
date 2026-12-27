// Versão 4: cenário da versão 1, e tudo que anda e vira (gente, bicho, caminhonete) fotografado do modelo da versão 2.
(function (g) {
  const { P } = g.CENA;
  const TAMANHO = { pessoa: [130, 160], cachorro: [104, 110], galinha: [84, 90], pintinho: [50, 50], caminhonete: [420, 330] }; // caixa da figura, em px do lote
  function figura(nome, o, k) { const [w, h] = TAMANHO[nome], carro = nome === 'caminhonete'; const ox = w * (carro ? .36 : .5), oy = h * (carro ? .42 : .86); return { im: g.FOTO.foto([g.FOTO.figura(nome, o)], { W: Math.round(w * k), H: Math.round(h * k), ox, oy, k }), ox, oy, w, h }; }
  function cena(c, o) { g.MOD3D.zera(); const troca = {}; for (const n of Object.keys(TAMANHO)) troca[n] = (t, i) => { const f = figura(n, i.o, o.k), [X, Y] = P(i.x, i.y); const m = t.c.getTransform(); t.c.save(); t.c.setTransform(1, 0, 0, 1, 0, 0); t.c.drawImage(f.im, Math.round(m.a * (X - f.ox) + m.e), Math.round(m.d * (Y - f.oy) + m.f)); t.c.restore();/* em pixel inteiro, para nao borrar */ }; // a mao nova (versao A, B, C ou D); sem escolha, fica a antiga
    if (o.mao) troca.mao = (t, i) => { const [X, Y] = P(i.x, i.y); if (o.velha) g.MAO.desenha(t, o.mao, 'arranca', X + 6, Y - 88, .88); else g.MAO.desenha(t, o.mao, 'rega', X - 4, Y - 112, .88); };
    g.CENA1.cena(c.getContext('2d', { willReadFrequently: true }), { ...o, troca }); }
  // prova de movimento: a mesma figura em varias poses, sem desenhar nada de novo
  function poses(k = 2) { const L = [['pessoa', { passo: 0, giro: -.6 }], ['pessoa', { passo: 1.4, giro: -.6 }], ['pessoa', { passo: -1.4, giro: -.6 }], ['pessoa', { passo: 1.4, giro: .7 }], ['pessoa', { passo: 0, giro: 2.6 }], ['cachorro', { passo: 1, giro: -1.75 }], ['cachorro', { passo: -1, giro: -1.75 }], ['cachorro', { passo: 1, giro: .3 }], ['galinha', { v: 1, giro: -1.9 }], ['galinha', { v: 1, giro: -1.9, bica: 1 }], ['galinha', { giro: .2 }], ['galinha', { giro: .2, bica: 1 }]];
    const c = document.createElement('canvas'); c.width = 660 * k; c.height = 262 * k; const x = c.getContext('2d'); x.fillStyle = '#dfe0bf'; x.fillRect(0, 0, c.width, c.height); let X = 0, Y = 0; g.MOD3D.zera(); L.forEach(([n, o], i) => { if (i === 5) { X = 0; Y = 128 * k; } const f = figura(n, o, k); x.drawImage(f.im, X, Y + (i < 5 ? 0 : 20 * k) + ((i < 5 ? 158 : 106) * k - f.im.height)); X += f.im.width; }); return c; }
  g.CENA4 = { cena, figura, poses };
})(window);
