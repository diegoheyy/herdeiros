// Cenas montadas a partir das folhas prontas (public/figuras), do mesmo jeito que o jogo vai montar.
(function (g) {
  const { tela } = g.MVP, { rng, TW, TH } = g.CENA; const VISTAS = {};
  const carrega = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  let pronto = null; const folhas = () => pronto ||= (async () => { const base = '../../public/figuras/', indice = await (await fetch(base + 'indice.json')).json(); return { indice, im: await Promise.all(indice.folhas.map(f => carrega(base + f.arquivo))) }; })();
  const mundo = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];

  /** Desenha uma lista de { nome, x, y, quadro, seq, dir } em quadrados. camada 'terra' vai antes de tudo; 'mao', depois. */
  async function monta({ w, h, dpr, zoom, centro, itens, fundo, ms }) {
    const { indice, im } = await folhas(); const c = tela(w * dpr, h * dpr), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height);
    const [cx, cy] = mundo(...centro), z = zoom * dpr; const X0 = c.width / 2 - cx * z, Y0 = c.height / 2 - cy * z;
    const doItem = i => { const f = indice.figuras[i.nome]; if (!f) return null; const s0 = f.modo === 'movel' ? f.sequencias[i.seq || 'parada'] : f; const vez = s0.msPorQuadro && ms !== undefined ? Math.floor((ms + (i.v || 0) * 1700) / s0.msPorQuadro) : null; const q = f.modo === 'movel' ? f.sequencias[i.seq || 'parada'].direcoes[i.dir || 'SE'] : f.quadros; return { q: q[(vez ?? i.quadro ?? Math.floor((i.v || 0) * q.length)) % q.length], im: im[f.folha], esc: TW / indice.folhas[f.folha].pixelsPorQuadrado }; };
    const poe = (ctx, r, i, img, esc) => { const [mx, my] = mundo(i.x, i.y), e = esc * z * (i.k || 1); ctx.globalAlpha = i.alfa ?? 1; if (i.giro) { ctx.save(); ctx.translate(X0 + mx * z + (i.px || 0) * z, Y0 + my * z + (i.py || 0) * z); ctx.rotate(i.giro); ctx.drawImage(img, r.x, r.y, r.largura, r.altura, -r.apoio.x * e, -r.apoio.y * e, r.largura * e, r.altura * e); ctx.restore(); } else ctx.drawImage(img, r.x, r.y, r.largura, r.altura, X0 + mx * z + (i.px || 0) * z - r.apoio.x * e, Y0 + my * z + (i.py || 0) * z - r.apoio.y * e, r.largura * e, r.altura * e); ctx.globalAlpha = 1; };
    const noChao = i => i.nome.startsWith('terra/') && i.nome !== 'terra/mato'; const terra = itens.filter(noChao).sort((a, b) => a.x + a.y - b.x - b.y), resto = itens.filter(i => !noChao(i)).sort((a, b) => (a.z ?? a.x + a.y) - (b.z ?? b.x + b.y));
    for (const i of terra) { const d = doItem(i); if (d) poe(x, d.q, i, d.im, d.esc); }
    const s = tela(c.width, c.height), sx = s.getContext('2d'); sx.imageSmoothingQuality = 'high'; for (const i of resto) { const d = doItem(i); if (d?.q.sombra) poe(sx, d.q.sombra, i, d.im, d.esc); }
    x.globalAlpha = .27; x.globalCompositeOperation = 'multiply'; x.drawImage(s, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (const i of resto) { const d = doItem(i); if (d) for (const r of [d.q, ...(d.q.sobre || [])]) poe(x, r, i, d.im, d.esc); }
    return c;
  }
  // só as terras, para procurar costura
  VISTAS['ver-costura'] = async () => { const r = rng(5), itens = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 14; x++) itens.push({ nome: 'terra/' + (x < 4 ? 'seco' : x < 8 ? 'limpo' : y < 5 ? 'preparado' : 'molhado'), x: x + .5, y: y + .5, v: r() }); return monta({ w: 760, h: 520, dpr: 2, zoom: .5, centro: [7, 5], itens, fundo: '#e6e8cc' }); };

  // ---------- o lote inteiro e a sede ----------
  const TRALHAS = ['lata', 'pneu', 'tabua', 'telha', 'garrafa', 'balde', 'caixote', 'bota', 'arame', 'tijolo', 'panela', 'jornal', 'toco', 'pedra', 'roda'];
  function cena(depois, mao) {
    const r = rng(depois ? 31 : 12), l = []; const add = (nome, x, y, o = {}) => l.push({ nome, x, y, v: r(), quadro: undefined, ...o });
    const chaoEm = (x, y) => { const sede = x >= 0 && x < 12 && y >= -12 && y < 0, meu = x >= 0 && x < 12 && y >= 0 && y < 12;
      if (sede && (y === -7 || y === -6) && x < 7 || (!sede && x < 0 && (y === -7 || y === -6))) return 'estradaX'; if (sede) return 'limpo'; if (!meu || !depois) return 'mato';
      const c = canteiro(x, y); return c ? (c.molhado ? 'molhado' : 'preparado') : 'limpo'; };
    // horta: quatro canteiros com caminho de grama entre eles
    function canteiro(x, y) { const A = [[1, 1, 4, 5, 'milho', 3], [6, 1, 5, 4, 'cenoura', 3], [1, 7, 4, 4, 'alface', 3], [6, 6, 5, 2, 'milho', 2], [6, 9, 2, 2, 'cenoura', 1], [8, 9, 3, 1, 'alface', 1], [8, 10, 3, 1, 'alface', 2]]; for (const [a, b, w, h, cultura, fase] of A) if (x >= a && x < a + w && y >= b && y < b + h) return { cultura, fase, molhado: (a === 6 && b > 5) || (cultura === 'cenoura' && x < 9) }; return null; }
    for (let y = -34; y < 42; y++) for (let x = -32; x < 44; x++) { if (Math.abs(x - y - 4) > 21 || Math.abs(x + y - 9) > 62) continue; const t = chaoEm(x, y); const calma = .5 + .3 * Math.sin(x * .8 + 1.3 + Math.sin(y * .5)) + .3 * Math.cos(y * .75 + x * .3); add('terra/' + (t === 'mato' ? 'seco' : t), x + .5, y + .5); const denso = calma * 1.05 + r() * .4 - .32; if (t === 'mato' && denso > 0) add('terra/mato', x + .5, y + .5, { v: Math.min(.999, denso) }); const meu = x >= 0 && x < 12 && y >= 0 && y < 12, sede = x >= 0 && x < 12 && y >= -12 && y < 0;
      if (t === 'mato' && !(x < 0 && y > -9 && y < -4)) { if (r() < (calma > .62 ? .55 : .06)) add('tralha/' + TRALHAS[Math.floor(r() * 15)], x + .5, y + .5); }
      if (meu && depois) { const c = canteiro(x, y); if (c) add(`planta/${c.cultura}/${c.fase}`, x + .5, y + .5, { quadro: Math.floor(r() * 4) }); } }
    const cerca = (x0, y0, x1, y1, velha, pula = () => false) => { for (let x = x0; x < x1; x++) for (const y of [y0, y1]) if (!pula('x', x, y)) add(`cenario/cerca${velha ? '' : 'Nova'}X`, x + .5, y); for (let y = y0; y < y1; y++) for (const x of [x0, x1]) if (!pula('y', x, y)) add(`cenario/cerca${velha ? '' : 'Nova'}Y`, x, y + .5); };
    cerca(0, 0, 12, 12, !depois, (e, x, y) => e === 'x' && y === 0); cerca(0, -12, 12, 0, false, (e, x, y) => e === 'y' && x === 0 && (y === -7 || y === -6) || (e === 'x' && y === 0 && x > 4 && x < 7));
    add('cenario/porteira', 0, -6); const casa = [4, -9.4]; add('cenario/casinha', ...casa); add('cenario/fumaca', ...casa, { z: 99, quadro: 5 }); add('movel/caminhonete', 5, -5.2, { dir: 'SO' });
    for (const [x, y, d, s, q] of [[2.2, -3, 'SE', 'andando', 1], [3.6, -2, 'SO', 'ciscando', 1], [7.7, -2.6, 'NO', 'parada', 0]]) add('movel/galinha', x, y, { dir: d, seq: s, quadro: q });
    if (depois) for (const [x, y, d, s, q] of [[5.5, 5.6, 'SO', 'ciscando', 2], [5.4, 8.4, 'SE', 'andando', 2], [9.4, 8.5, 'SE', 'parada', 0]]) add('movel/galinha', x, y, { dir: d, seq: s, quadro: q });
    if (!depois) { add('cenario/placa', 6, 13.4); } if (mao) add('mao/' + mao[0], mao[1], mao[2], { z: 100 }); return l;
  }
  const CEL = { w: 390, h: 844, dpr: 3, fundo: '#eee5cf' }; const INTEIRO = { ...CEL, zoom: .236, centro: [6.7, 3.9] };
  VISTAS['cena-antes'] = () => monta({ ...INTEIRO, itens: cena(false, ['foice', 5.5, 8.5]) }); VISTAS['cena-depois'] = () => monta({ ...INTEIRO, itens: cena(true, ['cesto', 8.5, 3.5]) });
  VISTAS['perto-antes'] = () => monta({ ...CEL, zoom: .5, centro: [6, 6.5], itens: cena(false, ['foice', 6, 7]) }); VISTAS['perto-depois'] = () => monta({ ...CEL, zoom: .5, centro: [6, 6.5], itens: cena(true, ['regador', 6.6, 8.6]) });
  // na mesma escala da prova aprovada (arte/prova/saida), para pôr lado a lado
  VISTAS['escala-da-prova'] = () => monta({ w: 1080, h: 860, dpr: 1, zoom: 1.12, centro: [4.4, -1.6], fundo: '#eee5cf', itens: cena(true, null) });
  // prova de movimento: 24 quadros de 100 ms
  VISTAS['movimento'] = async () => { const l = []; for (let i = 0; i < 24; i++) { const itens = cena(true, null).map(q => q.seq === 'andando' ? { ...q, x: q.x + (i / 24) * .8 } : q); l.push(await monta({ w: 390, h: 420, dpr: 1.6, zoom: .5, centro: [5.4, 6.2], fundo: '#eee5cf', itens, ms: i * 100 })); } return l; };

  // ---------- a sede da segunda volta, nos lugares de docs/ETAPA-1-AJUSTES.md ----------
  const NIVEIS = [
    { nome: '1. Barraco', casa: 'barraco', galinheiro: 'galinheiroVelho', ninho: 0, cheio: false, bichos: [[8.35, 5.75, 'SE', 'comFome', 0]] },
    { nome: '2. Casinha', casa: 'casinha', galinheiro: 'galinheiro', ninho: 1, cheio: true, bichos: [[8.4, 5.55, 'SE', 'comendo', 1], [9.45, 6.45, 'NE', 'comendo', 2], [6, 6.6, 'SO', 'andando', 1]] },
    { nome: '3. Casa com varanda', casa: 'casaVaranda', galinheiro: 'galinheiro', ninho: 3, cheio: true, bichos: [[8.4, 5.55, 'SE', 'comendo', 1], [9.45, 6.45, 'NE', 'comendo', 0], [10.35, 5.3, 'SO', 'comendo', 2], [5.6, 5.4, 'SE', 'ciscando', 1], [6.2, 7.2, 'SO', 'andando', 1], [8, 7.6, 'NO', 'parada', 0], [7.7, 2.75, 'SE', 'parada', 0]] }];
  function sede(n) { const r = rng(77), l = [], S = -12, N = NIVEIS[n]; const add = (nome, x, y, o = {}) => l.push({ nome, x, y, v: r(), ...o });
    for (let y = -26; y < 16; y++) for (let x = -14; x < 26; x++) { const daSede = x >= 0 && x < 12 && y >= S && y < 0, meu = x >= 0 && x < 6 && y >= 0 && y < 6, L = y - S; const t = daSede ? (x >= 1 && (L === 9 || L === 10) ? 'estradaX' : L === 11 && (x === 4 || x === 5) ? 'estradaY' : 'limpo') : x >= 12 && (L === 9 || L === 10) ? 'estradaX' : meu ? (x >= 1 && x < 5 && y >= 1 && y < 5 ? 'molhado' : 'limpo') : 'seco'; add('terra/' + t, x + .5, y + .5);
      if (t === 'seco') { const d = .5 + .3 * Math.sin(x * .8 + Math.sin(y * .5)) + .3 * Math.cos(y * .75) + r() * .4 - .42; if (d > 0) add('terra/mato', x + .5, y + .5, { v: Math.min(.999, d) }); if (r() < .16) add('tralha/' + TRALHAS[Math.floor(r() * 15)], x + .5, y + .5); } if (t === 'molhado') add('planta/alface/' + (y < 3 ? 3 : 2), x + .5, y + .5); }
    for (let i = 0; i < 12; i++) { add('cenario/cercaNovaX', i + .5, S); add('cenario/cercaNovaY', 0, S + i + .5); if (i !== 9 && i !== 10) add('cenario/cercaNovaY', 12, S + i + .5); if (i !== 4 && i !== 5) add('cenario/cercaNovaX', i + .5, 0); }
    const casa = [2.2, S + 8]; add('cenario/' + N.casa, ...casa); add('cenario/fumaca', ...casa, { z: 99, quadro: 5 }); add('movel/caminhonete', 7.6, S + 10, { dir: 'SE' }); add('cenario/porteira', 12, S + 10);
    add('cenario/' + N.galinheiro, 8.5, S + 3); add('cenario/ninho' + N.ninho, 7, S + 5); add('cenario/comedouro' + (N.cheio ? 'Cheio' : 'Vazio'), 9.5, S + 5.6); for (const [x, y, dir, seq, quadro] of N.bichos) add('movel/galinha', x, S + y, { dir, seq, quadro }); return l; }
  /** Várias cenas empilhadas, com o nome num canto. */
  async function pilha(partes, w, dpr, nota) { const cs = await Promise.all(partes.map(p => monta({ w, dpr, fundo: '#eee5cf', ...p }))), topo = nota ? 34 * dpr : 0, c = tela(w * dpr, topo + cs.reduce((s, q) => s + q.height, 0) + (cs.length - 1) * 4 * dpr), x = c.getContext('2d'); x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, c.width, c.height); let y = topo; if (nota) { x.fillStyle = '#4a342a'; x.font = `700 ${15 * dpr}px "Trebuchet MS", sans-serif`; x.fillText(nota, 12 * dpr, 22 * dpr); }
    cs.forEach((q, i) => { x.drawImage(q, 0, y); x.font = `700 ${14 * dpr}px "Trebuchet MS", sans-serif`; const t = partes[i].titulo, m = x.measureText(t).width; x.fillStyle = 'rgba(251,243,226,.92)'; x.beginPath(); x.roundRect(8 * dpr, y + q.height - 32 * dpr, m + 18 * dpr, 24 * dpr, 7 * dpr); x.fill(); x.fillStyle = '#4a342a'; x.fillText(t, 17 * dpr, y + q.height - 15 * dpr); y += q.height + 4 * dpr; }); return c; }
  VISTAS['sede-3-casas'] = () => pilha(NIVEIS.map((n, i) => ({ titulo: n.nome, itens: sede(i), h: 290, zoom: .345, centro: [5.0, -6.6] })), 390, 3);
  // ---------- casa do nível 4 em diante, caminhão e descanso: a folha que o Diego aprova ----------
  const LUGARES = [[4.6, 11.5], [8.7, 11.5], [2.2, 8], [10.9, 6.4], [2.4, 11.4], [10.4, 11.4], [6.6, 8.6], [11.2, 4.4], [9.4, 8.7], [11.4, 8.9]];
  const MESA = [5.15, 5.45], SINUCA = [5.2, 3.3];
  function grande({ casa, nivel = 0, carro = 'caminhao', seq = 'parada', gente = false }) {
    const S = -12, l = sede(2).filter(i => !/casaVaranda|fumaca|caminhonete/.test(i.nome)), add = (nome, x, y, o = {}) => l.push({ nome, x, y: S + y, v: 0, ...o });
    add('cenario/' + casa, 2.2, 8); add('cenario/fumaca', 2.2, 8, { z: 99, quadro: 5, py: casa === 'sobrado' ? -83 : -97 }); add(carro === 'caminhao' ? 'movel/caminhao' : 'movel/caminhonete', 7.6, 10, { dir: 'SE', seq });
    add('cenario/porteiraFrente', 12, 10); add('cenario/paiol1', 2.8, 3); add('cenario/alojamento', 5.7, 1.5);
    for (let n = 1; n <= nivel; n++) add('cenario/detalhe' + n, ...LUGARES[n - 1], n === 3 ? { z: S + 10.21 } : {});
    if (gente) { const [mx, my] = MESA, [sx, sy] = SINUCA; add('cenario/mesaCafe', mx, my);
      for (const [dx, dy, dir, r, q] of [[-.62, 0, 'SE', 1, 0], [.62, 0, 'NO', 3, 0]]) add('movel/descanso' + r, mx + dx, my + dy, { dir, seq: 'cafe', quadro: q });
      add('cenario/sinuca', sx, sy); add('movel/descanso2', sx - 1.05, sy + .08, { dir: 'SE', seq: 'sinuca', quadro: 0 }); add('movel/descanso1', sx + 1.05, sy - .1, { dir: 'NO', seq: 'parada' });
      add('movel/descanso3', 3.75, 4.05, { dir: 'SO', seq: 'balanco' }); }
    return l;
  }
  VISTAS['caminhao'] = () => pilha([
    { titulo: 'Caminhonete e caminhão', itens: [...grande({ casa: 'casarao', carro: 'caminhonete' }), { nome: 'movel/caminhao', x: 7.6, y: .9, dir: 'SE', seq: 'parada', v: 0, z: 50 }], h: 320, zoom: .55, centro: [8, -.6] },
    { titulo: 'Canto de descanso', itens: grande({ casa: 'casarao', gente: true, nivel: 3 }), h: 330, zoom: .6, centro: [6, -8.2] },
  ], 390, 3);
  VISTAS['aprovar'] = () => pilha([
    { titulo: 'Nível 4: sobrado', itens: grande({ casa: 'sobrado', carro: 'caminhonete' }), h: 300, zoom: .36, centro: [4.6, -6.8] },
    { titulo: 'Nível 5: casarão e caminhão cheio', itens: grande({ casa: 'casarao' }), h: 300, zoom: .36, centro: [4.6, -6.8] },
    { titulo: 'Nível 8, caminhão vazio', itens: grande({ casa: 'casarao', nivel: 3, seq: 'paradaVazia' }), h: 300, zoom: .36, centro: [4.6, -6.8] },
    { titulo: 'Nível 15: os dez detalhes', itens: grande({ casa: 'casarao', nivel: 10 }), h: 300, zoom: .36, centro: [4.6, -6.8] },
    { titulo: 'Canto de descanso', itens: grande({ casa: 'casarao', gente: true }), h: 290, zoom: .72, centro: [5.3, -9] },
  ], 390, 3);
  VISTAS['sede-de-perto'] = () => pilha([...NIVEIS.map((n, i) => ({ titulo: n.nome, itens: sede(i), h: 236, zoom: .55, centro: [1.3, -6] })), { titulo: 'Quintal no começo', itens: sede(0), h: 236, zoom: .55, centro: [8.2, -8.1] }, { titulo: 'Quintal arrumado', itens: sede(2), h: 236, zoom: .55, centro: [8.2, -8.1] }], 390, 3);
  VISTAS['ao-abrir'] = () => monta({ ...CEL, zoom: .55, centro: [4.5, 1.5], itens: sede(0) });

  // ---------- a foice no mato e a viagem da caminhonete ----------
  const ESTRADA = -12 + 10; const viagem = (x, dir, seq, quadro) => sede(2).filter(i => i.nome !== 'movel/caminhonete').map(i => i.nome === 'cenario/porteira' ? { ...i, z: -20 } : i).concat({ nome: 'cenario/porteiraFrente', x: 12, y: ESTRADA, z: 11 }, x === null ? [] : [{ nome: 'movel/caminhonete', x, y: ESTRADA, dir, seq, quadro, v: 0 }]);
  /** Um lote de mato com uma faixa já cortada, 2 x 2 por golpe. */
  function rocado() { const r = rng(41), l = [], add = (nome, x, y, o = {}) => l.push({ nome, x, y, v: r(), ...o }); const feito = (x, y) => (y >= 2 && y < 4 && x < 6) || (y >= 4 && y < 6 && x >= 2 && x < 6);
    for (let y = -10; y < 18; y++) for (let x = -10; x < 18; x++) { const f = x >= -4 && feito(x, y); add('terra/' + (f ? 'limpo' : 'seco'), x + .5, y + .5); if (f) continue; add('terra/mato', x + .5, y + .5, { v: Math.min(.999, .35 + r() * .6) }); if (r() < .1) add('tralha/' + TRALHAS[Math.floor(r() * 15)], x + .5, y + .5); }
    for (const [x, y, q] of [[3.1, 4.9, 0], [4.3, 5.4, 1], [2.6, 5.7, 0]]) add('cenario/capimCortado', x, y, { quadro: q }); add('mao/foice', 2.3, 5.2, { z: 99, k: 1 / .55 * .62 }); return l; }
  VISTAS['foice-e-caminhonete'] = () => pilha([{ titulo: 'Foice no mato', itens: rocado(), h: 300, zoom: .55, centro: [2.6, 4.4] }, { titulo: '1. Sai carregada', itens: viagem(11.6, 'SE', 'andando', 1), h: 200, zoom: .5, centro: [10.6, -2.6] }, { titulo: '2. Volta vazia', itens: viagem(12.6, 'NO', 'andandoVazia', 2), h: 200, zoom: .5, centro: [10.6, -2.6] }], 390, 3);
  // em movimento: 8 s de viagem, a 12 quadros por segundo
  VISTAS['viagem'] = async () => { const l = []; for (let i = 0; i < 96; i++) { const s = i / 12, macio = k => k * k * (3 - 2 * k), vai = 7.6 + 13 * Math.min(1, s / 2.6) ** 1.8, volta = 20.6 - 13 * (1 - (1 - Math.min(1, Math.max(0, s - 3.6) / 2.8)) ** 1.8); const q = Math.floor(s * 1000 / 70) % 4; const [x, d, e] = s < 2.6 ? [vai, 'SE', s < .1 ? 'parada' : 'andando'] : s < 3.6 ? [null] : s < 6.4 ? [volta, 'NO', 'andandoVazia'] : s < 6.6 ? [7.6, 'SO', 'paradaVazia'] : [7.6, 'SE', 'paradaVazia']; l.push(await monta({ w: 390, h: 330, dpr: 1.5, zoom: .42, centro: [9.4, -3], fundo: '#eee5cf', itens: viagem(x, d, e, e?.startsWith('andando') ? q : 0) })); } return l; };

  // ---------- cavalo de pau e cesto que enche ----------
  // Chega, puxa o freio de mão e para na vaga. 60 quadros por segundo, como o jogo.
  const CHEGA = .8, GIRA = g.CONTRATO.CAVALO_DE_PAU_MS / 1000, DURA = 3, V = [7.6, ESTRADA]; const palco = () => sede(2).filter(i => i.nome !== 'movel/caminhonete').map(i => i.nome === 'cenario/porteira' ? { ...i, z: -20 } : i).concat({ nome: 'cenario/porteiraFrente', x: 12, y: ESTRADA, z: 11 });
  /** Onde a caminhonete está aos s segundos: { x, y, ... } prontos para monta. */
  function manobra(s) { if (s < CHEGA) { const k = s / CHEGA, falta = CHEGA - s, x = V[0] + g.CONTRATO.cavaloDePau(0).x + 3.8 * falta + 2 * falta * falta; return { nome: 'movel/caminhonete', x, y: V[1], dir: 'NO', seq: 'andandoVazia', quadro: Math.floor(s * 1000 / 70) % 4 }; }
    const k = (s - CHEGA) / GIRA; if (k < 1) { const m = g.CONTRATO.cavaloDePau(k); return { nome: 'movel/caminhoneteGirando', x: V[0] + m.x, y: V[1] + m.y, quadro: Math.round((1 - m.volta * 2) * 24) }; }
    const d = s - CHEGA - GIRA; return { nome: 'movel/caminhonete', x: V[0], y: V[1], dir: 'SE', seq: 'paradaVazia', quadro: 0, px: 3 * Math.exp(-d * 7) * Math.sin(d * 26), py: -2.5 * Math.exp(-d * 7) * Math.abs(Math.sin(d * 20)) }; }
  function poeiras(s) { const l = [], r = rng(9); for (let n = 0, t = CHEGA - .1; t < CHEGA + GIRA * .9; n++, t += .038) { const vida = (s - t) / .75, a = r(), b = r(), c = r(); if (vida < 0 || vida > 1) continue; const m = t < CHEGA ? { ...g.CONTRATO.cavaloDePau(0), volta: .5 } : g.CONTRATO.cavaloDePau((t - CHEGA) / GIRA), u = m.volta * 2 * Math.PI, lado = n % 2 ? .5 : -.5, x = V[0] + m.x - .95 * Math.cos(u) - lado * Math.sin(u), y = V[1] + m.y - .95 * Math.sin(u) + lado * Math.cos(u); l.push({ nome: 'cenario/poeira', x, y, z: x + y - .35, quadro: n % 3, k: .35 + (.65 + a * .5) * (1 - (1 - vida) ** 2), px: (b - .5) * 26 * vida, py: -20 * vida, alfa: .85 * (1 - vida) ** 1.2 * (.7 + c * .3) }); } return l; }
  const marca = s => { const a = Math.min(1, Math.max(0, (s - CHEGA) / GIRA)); return a ? [{ nome: 'cenario/marcaDePneu', x: V[0], y: V[1], z: -30, alfa: .6 * a }] : []; };
  const naHora = s => ({ zoom: .55, centro: [8.6, -2.2], fundo: '#eee5cf', itens: [...palco(), ...marca(s), manobra(s), ...poeiras(s)] });
  VISTAS['cavalo-de-pau'] = async () => { const l = []; for (let i = 0; i < DURA * 60; i++) l.push(await monta({ w: 390, h: 330, dpr: 2, ...naHora(i / 60) })); return l; };
  VISTAS['cavalo-de-pau-passos'] = () => pilha([['1. Chega e puxa o freio de mão', .95], ['2. A traseira escapa', 1.2], ['3. Escorrega de lado', 1.42], ['4. Para na vaga, virada para sair', 2.9]].map(([titulo, s]) => ({ titulo, h: 212, ...naHora(s) })), 390, 3);

  const naMao = (cesto, x, y, o = {}) => { const p = { x, y, z: 99, k: o.k || 1 }; return [{ nome: 'mao/cestoFundo', ...p }, ...g.CONTRATO.arrumarNoCesto(cesto, 27).map(({ item, x: a, y: b, giro }) => ({ nome: 'colheita/' + item, ...p, giro: giro || 1e-6, px: a * p.k, py: b * p.k })), { nome: 'mao/cestoFrente', ...p }]; };
  VISTAS['cesto-enchendo'] = async () => { const E = [['vazio', {}], ['1 alface', { alface: 1 }], ['3', { alface: 2, cenoura: 1 }], ['9', { alface: 6, cenoura: 3 }], ['18', { alface: 9, cenoura: 5, milho: 4 }], ['27: cheio', { alface: 11, cenoura: 7, milho: 6, ovo: 3 }]]; const c = tela(1080, 900), x = c.getContext('2d'); for (const [i, [nome, cesto]] of E.entries()) { const q = await monta({ w: 360, h: 450, dpr: 1, zoom: 1.6, centro: [-1.05, -1.05], fundo: i % 2 ? '#d8dfb8' : '#dfe3c4', itens: naMao(cesto, 0, 0) }); x.drawImage(q, i % 3 * 360, Math.floor(i / 3) * 450); x.font = '700 28px "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#4a342a'; x.fillText(nome, i % 3 * 360 + 180, Math.floor(i / 3) * 450 + 428); } return c; };
  // colhendo três fileiras: cada planta salta para o cesto e ele enche
  VISTAS['colheita'] = async () => { const l = [], r = rng(4), F = ['alface', 'cenoura', 'milho'], chao = []; for (let y = -8; y < 12; y++) for (let x = -8; x < 14; x++) chao.push({ nome: 'terra/' + (x >= 0 && x < 6 && y >= 0 && y < 3 ? 'molhado' : 'limpo'), x: x + .5, y: y + .5, v: r() });
    const ordem = []; for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) ordem.push({ x: (y % 2 ? 5 - i : i) + .5, y: y + .5, c: F[y], t: .5 + (y * 6 + i) * .2 }); const ultimo = ordem.at(-1).t;
    for (let i = 0; i < 5.2 * 30; i++) { const s = i / 30, n = Math.min(17.99, Math.max(0, (s - .5) / .2)), a = ordem[Math.floor(n)], b = ordem[Math.min(17, Math.floor(n) + 1)], f = n % 1, mx = a.x + (b.x - a.x) * f, my = a.y + (b.y - a.y) * f, k = 1.35, itens = [...chao], cesto = {}; for (const p of ordem) { const q = (s - p.t) / .32; if (q < 0) itens.push({ nome: `planta/${p.c}/3`, x: p.x, y: p.y, quadro: 0 }); else if (q >= 1) cesto[p.c] = (cesto[p.c] || 0) + 1; else itens.push({ nome: `planta/${p.c}/3`, x: p.x + (mx - p.x) * q, y: p.y + (my - p.y) * q, z: 98, quadro: 0, k: 1 - .6 * q, py: -50 * k * q - 90 * Math.sin(Math.PI * q) }); }
      l.push(await monta({ w: 390, h: 330, dpr: 2, zoom: .55, centro: [2.6, 1.2], fundo: '#eee5cf', itens: [...itens, ...naMao(cesto, mx, my, { k })] })); } return l; };

  // ---------- só as figuras da segunda volta ----------
  VISTAS['figuras-novas'] = async () => { const { indice, im } = await folhas(), L = 1080, c = tela(L, 5000), x = c.getContext('2d'); x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, L, 5000); x.imageSmoothingQuality = 'high'; let y = 16;
    const por = (nome, q, X, Y, k) => { const r = im[indice.figuras[nome].folha], z = k / 2, d = s => x.drawImage(r, s.x, s.y, s.largura, s.altura, X - s.apoio.x * z, Y - s.apoio.y * z, s.largura * z, s.altura * z); if (q.sombra) { x.save(); x.globalAlpha = .27; x.globalCompositeOperation = 'multiply'; d(q.sombra); x.restore(); } d(q); };
    const fila = (alt, l) => { const w = (L - 32 - (l.length - 1) * 10) / l.length; l.forEach(([nome, rot, kmax], i) => { const X = 16 + i * (w + 10), q = indice.figuras[nome].quadros[0], k = Math.min(kmax, (w - 24) / (q.largura / 2), (alt - 56) / (q.altura / 2)); x.save(); x.fillStyle = '#dfe3c4'; x.beginPath(); x.roundRect(X, y, w, alt, 14); x.fill(); x.clip(); por(nome, q, X + w / 2 - (q.largura / 2 - q.apoio.x) * k / 2, y + 12 + (alt - 50) / 2 + (q.apoio.y - q.altura / 2) * k / 2, k); x.restore(); letra(rot, X + w / 2, y + alt - 13, 23); }); y += alt + 10; }; const letra = (t, X, Y, n, al = 'center') => { x.font = `700 ${n}px "Trebuchet MS", sans-serif`; x.textAlign = al; x.fillStyle = '#4a342a'; x.fillText(t, X, Y); };
    fila(500, [['cenario/barraco', 'barraco', 1.4], ['cenario/casaVaranda', 'casa com varanda', 1.4]]); fila(430, [['cenario/galinheiroVelho', 'galinheiro velho', 1.5], ['cenario/galinheiro', 'galinheiro arrumado', 1.5]]); fila(230, [0, 1, 2, 3].map(n => ['cenario/ninho' + n, ['ninho vazio', '1 ovo', '2 ovos', '3 ou mais'][n], 2])); fila(290, [['cenario/comedouroVazio', 'cocho vazio', 2.2], ['cenario/comedouroCheio', 'cocho cheio', 2.2], ['cenario/ovo', 'ovo', 3], ['mao/racao', 'dar comida', 1.35]]);
    for (const [seq, rot] of [['comendo', 'comendo'], ['comFome', 'com fome: rabo, asa e crista caídos'], ['parada', 'para comparar: normal']]) { x.fillStyle = '#dfe3c4'; x.beginPath(); x.roundRect(16, y, L - 32, 200, 14); x.fill(); letra(rot, 36, y + 32, 23, 'left'); let i = 0; const D = ['SE', 'SO', 'NO', 'NE'], n = seq === 'comendo' ? 3 : 2; for (const d of D) { const qs = [...new Map(indice.figuras['movel/galinha'].sequencias[seq].direcoes[d].map(q => [q.x + ',' + q.y, q])).values()].slice(0, n); for (const q of qs) por('movel/galinha', q, 16 + (L - 32) * (i++ + .5) / (D.length * n), y + 172, 1.35); } y += 210; }
    const s = tela(L, y + 6); s.getContext('2d').drawImage(c, 0, 0); return s; };

  // ---------- todas as figuras num painel ----------
  VISTAS['todas-as-figuras'] = async () => {
    const { indice, im } = await folhas(), L = 1080, c = tela(L, 6000), x = c.getContext('2d'); x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, L, 6000); x.imageSmoothingQuality = 'high'; let y = 20; const TX = '#4a342a', letra = (t, X, Y, n, neg, al = 'center') => { x.font = `${neg ? '700 ' : ''}${n}px "Trebuchet MS", sans-serif`; x.textAlign = al; x.fillStyle = TX; x.fillText(t, X, Y); };
    const por = (nome, q, X, Y, k) => { const f = indice.figuras[nome], r = im[f.folha], z = k / 2; if (q.sombra) { x.save(); x.globalAlpha = .27; x.globalCompositeOperation = 'multiply'; x.drawImage(r, q.sombra.x, q.sombra.y, q.sombra.largura, q.sombra.altura, X - q.sombra.apoio.x * z, Y - q.sombra.apoio.y * z, q.sombra.largura * z, q.sombra.altura * z); x.restore(); } x.drawImage(r, q.x, q.y, q.largura, q.altura, X - q.apoio.x * z, Y - q.apoio.y * z, q.largura * z, q.altura * z); };
    const quadrosDe = (nome, dir, seq) => { const f = indice.figuras[nome]; return f.modo === 'movel' ? f.sequencias[seq || 'parada'].direcoes[dir] : f.quadros; };
    const titulo = t => { letra(t, 24, y + 36, 34, true, 'left'); y += 54; };
    const fila = (n, alt, fundo, l) => { const w = (L - 40 - (n - 1) * 10) / n; l.forEach((q, i) => { const X = 20 + (i % n) * (w + 10), Y = y + Math.floor(i / n) * (alt + 10); x.fillStyle = q.fundo || fundo; x.beginPath(); x.roundRect(X, Y, w, alt, 14); x.fill(); x.save(); x.clip(); q.f(X + w / 2, Y, w); x.restore(); if (q.nome) letra(q.nome, X + w / 2, Y + alt - 12, 21); }); y += Math.ceil(l.length / n) * (alt + 10) + 8; };
    // cabe na caixa: escala pela maior medida, sem passar de kmax
    const cabe = (nome, qs, kmax, larg, alt) => (X, Y) => { const n = qs.length; qs.forEach((q, i) => { const cx = X + (i - (n - 1) / 2) * larg / n, k = Math.min(kmax, (larg / n - 8) / (q.largura / 2), (alt - 50) / (q.altura / 2)); por(nome, q, cx - (q.largura / 2 - q.apoio.x) * k / 2, Y + 12 + (alt - 50) / 2 + (q.apoio.y - q.altura / 2) * k / 2, k); }); };
    const chapado = (terra, X, Y, k, r) => { for (let s = 0; s < 14; s++) for (let a = 0; a < 9; a++) { const b = s - a; if (b < 0 || b > 8) continue; const [mx, my] = mundo(a, b), l = quadrosDe('terra/' + terra); por('terra/' + terra, l[Math.floor(r() * l.length)], X + mx * k, Y + (my - 128) * k, k); } };
    titulo('Terras'); { const r = rng(8); fila(4, 230, '#eee5cf', [['mato', 'mato'], ['limpo', 'limpo'], ['preparado', 'preparada'], ['molhado', 'molhada']].map(([t, n]) => ({ f: (X, Y) => { chapado(t === 'mato' ? 'seco' : t, X, Y + 20, .62, r); if (t === 'mato') chapado('mato', X, Y + 20, .62, r); x.fillStyle = 'rgba(251,243,226,.85)'; x.fillRect(X - 200, Y + 194, 400, 40); }, nome: n }))); }
    titulo('Culturas: semente, broto, crescendo, pronta'); { const r = rng(3); fila(4, 210, C0, ['alface', 'cenoura', 'milho'].flatMap(p => [0, 1, 2, 3].map(f => ({ f: (X, Y) => { chapado(f === 0 ? 'preparado' : 'molhado', X, Y - 60, 1, r); por(`planta/${p}/${f}`, quadrosDe(`planta/${p}/${f}`)[0], X, Y + [122, 122, 138, p === 'milho' ? 168 : 138][f], 1.1); } })))); }
    titulo('Tralhas'); fila(5, 176, '#eee5cf', TRALHAS.map(n => { const qs = quadrosDe('tralha/' + n); return { nome: { tabua: 'tábua' }[n] || n, f: cabe('tralha/' + n, qs, 1.05, 196, 176) }; }));
    titulo('A luva em cada ferramenta'); fila(3, 330, '#dfe3c4', [['livre', 'livre'], ['foice', 'foice'], ['enxada', 'enxada'], ['semente', 'semente'], ['regador', 'regador'], ['cesto', 'cesto']].map(([n, r]) => ({ nome: r, f: cabe('mao/' + n, quadrosDe('mao/' + n), 1.35, 336, 330) })));
    titulo('Cenário'); fila(4, 190, '#dfe3c4', [['cercaNovaX', 'cerca nova'], ['cercaNovaY', 'cerca nova'], ['cercaX', 'cerca velha'], ['cercaY', 'cerca velha']].map(([n, r]) => ({ nome: r, f: cabe('cenario/' + n, quadrosDe('cenario/' + n), 1.1, 240, 190) }))); fila(3, 360, '#dfe3c4', [['porteira', 'porteira'], ['placa', 'placa'], ['casinha', 'casinha']].map(([n, r]) => ({ nome: r, f: cabe('cenario/' + n, quadrosDe('cenario/' + n), 1.25, 336, 360) }))); fila(1, 220, '#cfdcc0', [{ nome: 'fumaça, 8 quadros', f: (X, Y) => quadrosDe('cenario/fumaca').forEach((q, i) => por('cenario/fumaca', q, X + (i - 3.7) * 124 + 60, Y + 172 + 268 * 1.4, 1.4)) }]);
    titulo('Galinha e caminhonete, 4 direções'); const D = ['SE', 'SO', 'NO', 'NE']; fila(1, 440, '#dfe3c4', [{ f: (X, Y) => ['parada', 'andando', 'ciscando'].forEach((s, j) => D.forEach((d, i) => { const qs = [...new Map(quadrosDe('movel/galinha', d, s).map(q => [q.x + ',' + q.y, q])).values()]; qs.forEach((q, k) => por('movel/galinha', q, X - 520 + 42 + i * 260 + k * (s === 'andando' ? 57 : 74), Y + 120 + j * 140, .9)); })) }]); fila(2, 350, '#dfe3c4', D.map(d => ({ f: cabe('movel/caminhonete', quadrosDe('movel/caminhonete', d), 1.2, 510, 350) })));
    const s = tela(L, Math.ceil(y + 10)); s.getContext('2d').drawImage(c, 0, 0); return s;
  }; const C0 = '#9c7556';
  g.CENA_MVP = { VISTAS, monta, mundo };
})(window);
// Etapa 3: os ajudantes ao lado da galinha e da caminhonete, para conferir o traço e o tamanho.
(function (g) {
  g.CENA_MVP.VISTAS.gente = () => { const { quadro, LISTA, K, tela } = g.MVP; const c = tela(1500, 1330), x = c.getContext('2d'); x.fillStyle = '#d3dab2'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; const z = 1.3 / K;
    const por = (nome, seq, dir, i, X, Y) => { const l = LISTA[nome].sequencias[seq].dir[dir], q = quadro(nome, l[i % l.length]), s = q.sombra || (LISTA[nome].s && null); if (q.sombra) { x.globalAlpha = .27; x.drawImage(q.sombra.im, X - q.sombra.apoio.x * z, Y - q.sombra.apoio.y * z, q.sombra.im.width * z, q.sombra.im.height * z); x.globalAlpha = 1; } x.drawImage(q.im, X - q.apoio.x * z, Y - q.apoio.y * z, q.im.width * z, q.im.height * z); for (const r of q.sobre || []) x.drawImage(r.im, X - r.apoio.x * z, Y - r.apoio.y * z, r.im.width * z, r.im.height * z); };
    ['SE', 'SO', 'NO', 'NE'].forEach((d, i) => { por('movel/ajudante1', 'parada', d, 0, 90 + i * 130, 170); por('movel/ajudante2', 'andando', d, 1, 640 + i * 130, 170); por('movel/ajudante3', 'parada', d, 0, 90 + i * 130, 360); });
    por('movel/galinha', 'parada', 'SE', 0, 680, 360); por('movel/galinha', 'andando', 'SO', 1, 800, 360); por('movel/caminhonete', 'parada', 'SO', 0, 1150, 400);
    ['limpar', 'plantar', 'colher', 'galinhas', 'vender', 'descansando'].forEach((s, j) => [0, 1, 2, 3].forEach((i) => { por('movel/ajudante' + (1 + j % 3), s, 'SE', i, 100 + i * 140 + (j % 2) * 750, 580 + Math.floor(j / 2) * 250); }));
    return c; };
})(window);
