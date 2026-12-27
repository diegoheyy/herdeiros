import type { IdFerramenta } from '../contratos';
import type { Prova, Pt, Traco } from '../mundo/provisorias';

/**
 * PROVISÓRIO, até vir `mao/*` em `public/figuras/`: a luva escolhida (creme, 3 dedos, punho azul) em
 * seis tarefas. A forma vem de `arte/prova/mao/mao.js`; aqui estão só a versão D e os objetos que
 * faltavam lá: enxada, semente e cesto.
 *
 * A origem é o dedo do jogador. A luva fica sempre acima dele, para não ser tapada.
 */
type Capsula = readonly [x0: number, y0: number, x1: number, y1: number, r0: number, r1?: number];
interface Pose {
  readonly corpo: readonly Capsula[];
  readonly fundidos: readonly Capsula[];
  /** Dedos fechados sobre um cabo: cada um com o próprio contorno. */
  readonly soltos: readonly Capsula[];
  readonly riscos: readonly Pt[][];
  readonly polegar?: readonly [Capsula, Capsula];
}

const { PI } = Math;
const CREME = '#fbf1da';
const W = 2.5;

const ABERTA: Pose = {
  corpo: [[0, 12, 3, 16, 27]],
  fundidos: [[-12, -4, -27, -48, 12.2, 11.6], [3, -8, 4, -59, 12.4, 12], [17, -2, 35, -45, 12, 11.2], [-12, 20, -48, 5, 12.5, 11.2]],
  soltos: [],
  riscos: [],
};
/** Dois dedos e o polegar juntando as pontas; o terceiro dedo dobrado ao lado. */
const PINCA: Pose = {
  corpo: [[4, 14, 8, 17, 27.5]],
  fundidos: [[4, 2, -3, -45, 12.4, 11.6], [26, 4, 24, -37, 12, 11.2], [-12, 22, -39, -17, 12.4, 11.2]],
  soltos: [],
  riscos: [],
};
const PUNHO: Pose = {
  corpo: [[-2, 10, 3, 12, 34], [0, -6, 1, -6, 30]],
  fundidos: [],
  soltos: [[-24, -30, -24, -8, 13], [1, -34, 1, -6, 13.2], [26, -31, 26, -9, 12.6]],
  riscos: [],
  polegar: [[33, 16, 33, 6, 11], [33, 6, 6, 4, 12.5, 12]],
};

export function desenharMao({ CENA, T }: Prova, t: Traco, ferramenta: IdFerramenta): void {
  const { COR: C } = CENA;
  const { sombra, luz, elipse, curva } = T;
  const c = t.c;

  function mao(p: Pose, giro: number): void {
    c.save();
    c.rotate(giro);
    const punho: Capsula = [3, 26, 4, 48, 20, 21];
    const tudo = t.treme(silhueta([...p.corpo, punho], [...p.fundidos, ...p.soltos, ...(p.polegar ?? [])], 9), true, 0.3);
    t.caminho(tudo);
    c.fillStyle = CREME;
    c.fill();
    c.save();
    t.caminho(tudo);
    c.clip();
    for (const d of p.soltos) t.forma(capsula(d), { cor: CREME, r: 0, w: 2, trem: 0.15 });
    for (const r of p.riscos) t.linha(r, { w: 1.9, trem: 0.1 });
    if (p.polegar) {
      t.forma(silhueta([p.polegar[0]], [p.polegar[1]], 14), { cor: CREME, r: 0, w: 2, trem: 0.1 });
      t.mancha(elipse(31, 21, 13.5, 11), CREME, { curva: false, r: 0, trem: 0 });
    }
    // Uma sombra só, na borda de baixo e da direita, seja qual for o giro.
    const dx = -5.5 * Math.cos(giro) - 6 * Math.sin(giro);
    const dy = 5.5 * Math.sin(giro) - 6 * Math.cos(giro);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = '#dccdb8';
    c.beginPath();
    c.rect(-200, -200, 400, 400);
    tudo.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)));
    c.closePath();
    c.fill('evenodd');
    c.restore();
    t.risca(tudo, W, C['traco']!, true);
    t.forma(cano(4, 42, 62, 23, 27, 6), { cor: C['azul']!, r: 4, w: W, trem: 0.3 });
    t.linha(curva([[-19, 51], [4, 57.5], [28, 51]], false), { w: 1.7, cor: '#6f95a3', trem: 0.1 });
    c.restore();
  }

  const em = (x: number, y: number, giro: number, escala: number, desenhar: () => void): void => {
    c.save();
    c.translate(x, y);
    c.rotate(giro);
    c.scale(escala, escala);
    desenhar();
    c.restore();
  };

  switch (ferramenta) {
    case 'livre':
      em(14, -52, 0, 0.92, () => mao(ABERTA, -0.3));
      return;

    case 'pano':
      em(4, -46, 0, 0.92, () => {
        pano();
        mao(ABERTA, -0.7);
      });
      return;

    case 'enxada':
      em(0, -4, 0.5, 0.92, () => {
        t.forma([[-5, -8], [-4, -190], [5, -190], [6, -8]], { cor: '#c8a076', r: 3, w: W, sombra: [[[1, 0], [2, -200], [12, -200], [12, 0]]], curvaS: false });
        t.forma([[-34, -22], [-12, -34], [14, -30], [12, -14], [-6, -10], [-30, 6], [-40, -4]], {
          cor: '#a9b4b6', r: 3, w: W, luz: [[[-40, -8], [-10, -34], [6, -34], [-34, 2]]], corL: '#d5dedd',
        } as object);
        c.translate(0, -98);
        c.translate(16, 0);
        mao(PUNHO, -PI / 2 + 0.16);
      });
      return;

    case 'semente':
      em(26, -72, 0, 0.92, () => mao(PINCA, PI + 0.42));
      for (const [x, y, g] of [[-6, -14, 0.5], [6, -2, -0.4], [-9, 3, 0.2]] as const) {
        t.forma(elipse(x, y, 4.6, 3.2, g, 0, PI * 2, 12), { cor: '#f0d79a', r: 0, w: 1.5 });
      }
      return;

    case 'regador':
      em(104, -36, 0, 0.62, () => {
        c.rotate(-0.16);
        regador();
        c.translate(20, 0);
        mao(PUNHO, -PI / 2 + 0.12);
      });
      return;

    case 'cesto':
      em(10, -34, 0, 0.92, () => {
        cesto();
        c.translate(-2, -88); // de cima para baixo, com os dedos fechados na alça
        mao(PUNHO, PI - 0.12);
      });
      return;
  }

  // ---------- objetos ----------
  function pano(): void {
    t.forma([[-74, 6], [-6, -34], [72, 4], [70, 13], [2, 53], [-72, 16]], { cor: '#d9d3d8', r: 4, w: W });
    t.forma([[-74, 6], [-6, -34], [72, 4], [2, 43]], {
      cor: '#fbf5e8', r: 5, w: W,
      dentro: () => {
        for (const k of [0.2, 0.32, 0.7, 0.82]) {
          t.linha([[-74 + 68 * k, 6 - 40 * k], [2 + 70 * k, 43 - 39 * k]], { w: 3.4, cor: '#a9c6cd' });
          t.linha([[-74 + 76 * k, 6 + 37 * k], [-6 + 78 * k, -34 + 38 * k]], { w: 3.4, cor: '#a9c6cd' });
        }
      },
    });
  }

  function regador(): void {
    const [z, e, bx] = ['#a9c0c6', '#84a0a9', -84];
    t.forma([[bx - 26, 24], [bx - 74, -20], [bx - 82, -13], [bx - 28, 44]], { cor: sombra(z, 0.55), r: 4, w: W });
    t.forma([[bx - 72, -35], [bx - 94, -18], [bx - 89, -4], [bx - 65, -22]], { cor: luz(z, 0.45), r: 5, w: W });
    const alca = curva([[bx + 22, -14], [bx + 38, -42], [-22, -52], [-2, -38], [2, -8], [0, 26], [-16, 48], [bx + 30, 36]], false);
    t.risca(alca, 12.4, C['traco']!, false);
    t.risca(alca, 7.6, z, false);
    t.forma([...elipse(bx, 40, 37, 14, 0, 0, PI, 16), ...elipse(bx, -14, 31, 12, 0, PI, 2 * PI, 16)], {
      cor: z, r: 0, w: W, curvaS: false, sombra: [[[bx + 12, -40], [bx + 60, -40], [bx + 60, 70], [bx + 16, 70]]],
    });
    t.linha(elipse(bx, 27, 36, 13.5, 0, 0.12, PI - 0.12, 14), { w: 1.7, cor: e });
    t.forma(elipse(bx, -14, 31, 12), { cor: '#cfe0e2', r: 0, w: 2 });
    t.forma(elipse(bx, -12, 25, 8.5), { cor: '#8fb6c4', r: 0, w: 1.4 });
    t.linha([[bx - 24, 4], [bx - 25, 20]], { w: 4, cor: '#d8e6e6' });
  }

  function cesto(): void {
    const palha = '#d9b67e';
    const alca = curva([[-38, -6], [-34, -56], [0, -78], [36, -58], [40, -8]], false);
    t.risca(alca, 11, C['traco']!, false);
    t.risca(alca, 6.4, '#c59a63', false);
    t.forma([[-48, -8], [48, -8], [36, 34], [16, 41], [-16, 41], [-36, 34]], {
      cor: palha, r: 7, w: W, sombra: [[[12, -20], [60, -20], [60, 50], [18, 50]]], curvaS: false,
      dentro: () => {
        for (const y of [6, 17, 28]) t.linha(curva([[-50, y - 6], [0, y + 3], [50, y - 6]], false), { w: 1.4, cor: '#a97f4c' });
        for (let x = -36; x <= 36; x += 12) t.linha([[x, -4], [x * 0.82, 42]], { w: 1.2, cor: '#a97f4c', falha: 0.05 });
      },
    });
    t.forma(elipse(0, -9, 49, 14), { cor: luz(palha, 0.4), r: 0, w: 2.2 });
    t.forma(elipse(0, -8, 40, 9.5), { cor: '#97714a', r: 0, w: 1.4 });
  }
}

const cano = (x: number, y0: number, y1: number, h0: number, h1: number, b: number): Pt[] => {
  const s: Pt[] = [];
  for (let i = 0; i <= 10; i++) s.push([x + Math.cos(PI - (PI * i) / 10) * h0, y0 + Math.sin(PI - (PI * i) / 10) * b]);
  for (let i = 0; i <= 10; i++) s.push([x + Math.cos((PI * i) / 10) * h1, y1 + Math.sin((PI * i) / 10) * b]);
  return s;
};

function capsula([x0, y0, x1, y1, r]: Capsula): Pt[] {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const arco = (x: number, y: number, de: number): Pt[] =>
    Array.from({ length: 13 }, (_, i) => [x + Math.cos(de + (PI * i) / 12) * r, y + Math.sin(de + (PI * i) / 12) * r]);
  return [...arco(x1, y1, a - PI / 2), ...arco(x0, y0, a + PI / 2)];
}

/** Cápsulas somadas com encaixe macio, e o contorno tirado por marcha de quadrados. */
function silhueta(corpo: readonly Capsula[], dedos: readonly Capsula[], k: number): Pt[] {
  const distancia = (x: number, y: number, [x0, y0, x1, y1, r0, r1 = r0]: Capsula): number => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const s = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - x0 - dx * s, y - y0 - dy * s) - (r0 + (r1 - r0) * s);
  };
  const macio = (a: number, b: number, q: number): number => {
    const h = Math.max(q - Math.abs(a - b), 0) / q;
    return Math.min(a, b) - (h * h * q) / 4;
  };
  const campo = (x: number, y: number): number => {
    let [a, b] = [1e9, 1e9];
    for (const q of corpo) a = macio(a, distancia(x, y, q), 14);
    for (const q of dedos) b = macio(b, distancia(x, y, q), 1.5); // entre si os dedos não se fundem
    return macio(a, b, k);
  };

  const todos = [...corpo, ...dedos];
  const x0 = Math.min(...todos.map((q) => Math.min(q[0], q[2]) - 45));
  const y0 = Math.min(...todos.map((q) => Math.min(q[1], q[3]) - 45));
  const passo = 1.5;
  const nx = Math.ceil((Math.max(...todos.map((q) => Math.max(q[0], q[2]) + 45)) - x0) / passo);
  const ny = Math.ceil((Math.max(...todos.map((q) => Math.max(q[1], q[3]) + 45)) - y0) / passo);
  const valores = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) valores[j * (nx + 1) + i] = campo(x0 + i * passo, y0 + j * passo);
  const v = (i: number, j: number): number => valores[j * (nx + 1) + i]!;

  const ligados = new Map<string, string[]>();
  const pontos = new Map<string, Pt>();
  const beira = (i: number, j: number, deitada: boolean): string => {
    const chave = `${i},${j},${deitada}`;
    if (!pontos.has(chave)) {
      const a = v(i, j);
      const s = a / (a - (deitada ? v(i + 1, j) : v(i, j + 1)));
      pontos.set(chave, deitada ? [x0 + (i + s) * passo, y0 + j * passo] : [x0 + i * passo, y0 + (j + s) * passo]);
    }
    return chave;
  };
  const ligar = (a: string, b: string): void => {
    ligados.set(a, [...(ligados.get(a) ?? []), b]);
    ligados.set(b, [...(ligados.get(b) ?? []), a]);
  };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [a, b, c, d] = [v(i, j) < 0, v(i + 1, j) < 0, v(i + 1, j + 1) < 0, v(i, j + 1) < 0];
      const lados: string[] = [];
      if (a !== b) lados.push(beira(i, j, true));
      if (b !== c) lados.push(beira(i + 1, j, false));
      if (c !== d) lados.push(beira(i, j + 1, true));
      if (d !== a) lados.push(beira(i, j, false));
      for (let m = 0; m + 1 < lados.length; m += 2) ligar(lados[m]!, lados[m + 1]!);
    }
  }

  let maior: Pt[] = [];
  const vistos = new Set<string>();
  for (const inicio of ligados.keys()) {
    const caminho: Pt[] = [];
    let aqui: string | undefined = inicio;
    while (aqui && !vistos.has(aqui)) {
      vistos.add(aqui);
      caminho.push(pontos.get(aqui)!);
      aqui = ligados.get(aqui)!.find((q) => !vistos.has(q));
    }
    if (caminho.length > maior.length) maior = caminho;
  }
  return maior.filter((_, i) => i % 2 === 0);
}
