// Motor do traço: caneta marrom fina, levemente trêmula, cor chapada e sombra chapada.
(function (g) {
  const { rng, COR } = g.CENA;
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const paraHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mistura = (a, b, k) => { const p = hex(a), q = hex(b); return paraHex(p.map((v, i) => v + (q[i] - v) * k)); };
  // sombra puxa para o lilás, luz puxa para o amarelo: é o que dá a "luz de tarde"
  const sombra = (c, k = 1) => { const p = hex(c), m = [.80, .775, .845]; return paraHex(p.map((v, i) => v * (1 + (m[i] - 1) * k))); };
  const luz = (c, k = .35) => mistura(c, '#fff3cf', k);
  const varia = (c, r, q = 8) => { const d = (r() - .5) * 2 * q; return paraHex(hex(c).map(v => v + d)); };

  function dens(pts, fecha, passo = 3.5) {
    const s = []; const n = pts.length; const m = fecha ? n : n - 1;
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % n]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.max(1, Math.round(d / passo)); for (let j = 0; j < k; j++) s.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); }
    if (!fecha) s.push(pts[n - 1].slice()); return s;
  }
  function curva(pts, fecha, k = 9) {
    const n = pts.length, s = []; const at = i => fecha ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < (fecha ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; s.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3))); } }
    if (!fecha) s.push(pts[n - 1].slice()); return s;
  }
  function arred(pts, r) {
    const n = pts.length, s = [];
    for (let i = 0; i < n; i++) { const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      const da = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, dc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; const q = Math.min(r, da / 2.2, dc / 2.2);
      const p = [b[0] + (a[0] - b[0]) * q / da, b[1] + (a[1] - b[1]) * q / da], u = [b[0] + (c[0] - b[0]) * q / dc, b[1] + (c[1] - b[1]) * q / dc];
      for (let j = 0; j <= 4; j++) { const t = j / 4; s.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * b[0] + t * t * u[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * b[1] + t * t * u[1]]); } }
    return s;
  }
  const elipse = (cx, cy, rx, ry = rx, rot = 0, a0 = 0, a1 = Math.PI * 2, n = 28) => { const s = [], full = a1 - a0 > 6.28, m = full ? n : n + 1; for (let i = 0; i < m; i++) { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; s.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } return s; };
  function casco(p) { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const f = q => { const h = []; for (const v of q) { while (h.length > 1 && c(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; }; return f(p).concat(f(p.slice().reverse())); }

  class Traco {
    constructor(ctx, seed = 1) { this.c = ctx; this.r = rng(seed); this.W = 2.4; this.w = 1.6; this.trem = .85; }
    semente(s) { this.r = rng(s); }
    treme(pts, fecha, amp) {
      const r = this.r, f = [r() * 7, r() * 7, r() * 7, r() * 7], a = amp ?? this.trem; let s = 0; const n = pts.length; const L = []; let tot = 0;
      for (let i = 0; i < n; i++) { if (i) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(tot); }
      return pts.map((p, i) => { s = L[i]; const j = fecha ? Math.min(1, s / 12, (tot - s) / 12) : 1; return [p[0] + j * a * (Math.sin(s / 17 + f[0]) * .6 + Math.sin(s / 7.3 + f[1]) * .35), p[1] + j * a * (Math.sin(s / 15 + f[2]) * .6 + Math.sin(s / 6.7 + f[3]) * .35)]; });
    }
    prep(pts, o, fecha) { let p = o.curva ? curva(pts, fecha) : (fecha && o.r !== 0 ? arred(pts, o.r ?? 3) : pts); p = dens(p, fecha); return this.treme(p, fecha, o.trem); }
    caminho(p) { const c = this.c; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); }
    risca(p, w, cor, fecha, o = {}) {                       // largura varia como caneta de verdade
      const c = this.c, r = this.r, f1 = r() * 7, f2 = r() * 7; c.strokeStyle = cor; c.lineCap = 'round'; c.lineJoin = 'round';
      const n = p.length, m = fecha ? n : n - 1; let falha = 0;
      for (let i = 0; i < m; i++) { if (o.falha) { if (falha > 0) { falha--; continue; } if (r() < o.falha) { falha = 2 + r() * 5 | 0; continue; } }
        const k = fecha ? 1 : Math.min(1, .45 + Math.min(i, m - i) / 6); c.lineWidth = w * k * (.98 + .24 * Math.sin(i / 6 + f1) + .12 * Math.sin(i / 2.3 + f2)); const a = p[i], b = p[(i + 1) % n]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    }
    forma(pts, o = {}) {
      const c = this.c, p = this.prep(pts, o, true); this.caminho(p); if (o.cor) { c.fillStyle = o.cor; c.fill(); }
      if (o.dentro || o.sombra || o.luz) { c.save(); this.caminho(p); c.clip(); for (const q of o.luz || []) { this.caminho(o.curvaS ? curva(q, true) : q); c.fillStyle = o.corL || luz(o.cor); c.fill(); } for (const q of o.sombra || []) { this.caminho(o.curvaS === false ? q : curva(q, true)); c.fillStyle = o.corS || sombra(o.cor); c.fill(); } o.dentro && o.dentro(); c.restore(); }
      if (o.w !== 0) this.risca(p, o.w ?? this.W, o.traco || COR.traco, true); return p;
    }
    linha(pts, o = {}) { const p = this.prep(pts, o, false); this.risca(p, o.w ?? this.w, o.cor || COR.traco, false, o); return p; }
    mancha(pts, cor, o = {}) { const p = this.prep(pts, { curva: true, ...o }, true); this.caminho(p); this.c.fillStyle = cor; this.c.fill(); }
    // várias formas com um contorno só (mão, copa, bicho, fumaça)
    uniao(lista, o = {}) {
      const c = this.c, ps = lista.map(q => this.prep(q, o, true)); const w = (o.w ?? this.W) * 2;
      c.lineJoin = 'round'; c.strokeStyle = o.traco || COR.traco; c.lineWidth = w; for (const p of ps) { this.caminho(p); c.stroke(); }
      ps.forEach((p, i) => { this.caminho(p); c.fillStyle = Array.isArray(o.cor) ? o.cor[i % o.cor.length] : o.cor; c.fill(); });
      if (o.dentro) { c.save(); c.beginPath(); for (const p of ps) { p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); } c.clip(); o.dentro(); c.restore(); }
    }
    folha(x, y, ang, len, larg, cor, o = {}) {              // lâmina com ponta, dobra k
      const k = o.k ?? .25, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx; const e = t => [x + dx * len * t + nx * len * k * t * t, y + dy * len * t + ny * len * k * t * t + (o.cai || 0) * len * t * t];
      const L = [], R = []; for (let i = 0; i <= 8; i++) { const t = i / 8, w = larg * Math.sin(Math.PI * Math.min(1, t * .86 + .13)) * (1 - t * .25); const p = e(t); L.push([p[0] + nx * w, p[1] + ny * w]); R.unshift([p[0] - nx * w, p[1] - ny * w]); }
      this.forma(L.concat(R), { cor, r: 1, w: o.w ?? this.w, trem: .4, ...(o.f || {}) }); if (o.nervura !== false && larg > 3) this.linha([e(.1), e(.45), e(.82)], { w: .9, cor: sombra(cor, 1.5), curva: true });
    }
  }
  Object.assign(g, { Traco, T: { hex, mistura, sombra, luz, varia, dens, curva, arred, elipse, casco } });
})(window);
