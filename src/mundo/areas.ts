/**
 * ÁREAS DOS AJUDANTES: o chão pintado, o contorno em volta da área inteira e a plaquinha com o nome.
 *
 * Só aparecem quando pedidas (mouse ou dedo no ajudante, painel aberto, pintura) e somem com suavidade. A cor
 * vem da camisa do ajudante. Cada um tem o contorno um pouco mais para dentro, para duas áreas no mesmo lugar
 * se distinguirem.
 */
import { Container, Graphics, Text } from 'pixi.js';
import { LADO_DO_QUARTO, abrirChave, type Ajudante, type Ponto } from '../contratos';

/** Vermelha, amarela e azul, como as três camisas; do quarto ajudante em diante, as mesmas mais escuras. */
const CORES = [0xc4483a, 0xd9981c, 0x3b82b0, 0x7d2a22, 0x8a5c08, 0x234f6e];
/** Quanto a área aparece enquanto se pinta a de outro. */
const FRACA = 0.4;
/** Quanto leva para aparecer ou sumir. */
const SUMICO_MS = 280;

export interface PedidoDeAreas {
  readonly pintando: number | null;
  /** O do painel aberto ou o que está debaixo do ponteiro. */
  readonly vendo: readonly (number | null)[];
  naCamada(p: Ponto): Ponto;
  readonly ancora: string;
  readonly zoom: number;
  readonly calmo: boolean;
  nome(i: number): string;
}

interface Desenho {
  readonly chao: Graphics;
  readonly beira: Graphics;
  readonly placa: Container;
  chave: string;
  forca: number;
}

export function montarAreas() {
  const chao = new Container();
  const beiras = new Container();
  const desenhos: Desenho[] = [];
  let antes = 0;

  function novo(): Desenho {
    const d = { chao: new Graphics(), beira: new Graphics(), placa: new Container(), chave: '', forca: 0 };
    d.chao.visible = d.beira.visible = d.placa.visible = false;
    chao.addChild(d.chao);
    beiras.addChild(d.beira, d.placa);
    return d;
  }

  function desenhar(d: Desenho, i: number, a: Ajudante, o: PedidoDeAreas): void {
    const cor = CORES[i % CORES.length]!;
    // Em quartos do mundo, para o contorno emendar de um lote no outro.
    const pedacos = a.area.map((chave) => {
      const { x, y, q } = abrirChave(chave);
      return { gx: x * 2 + (q % 2), gy: y * 2 + Math.floor(q / 2) };
    });
    const tem = new Set(pedacos.map(({ gx, gy }) => `${gx},${gy}`));
    const ha = (gx: number, gy: number) => tem.has(`${gx},${gy}`);
    const em = (x: number, y: number) => o.naCamada({ x, y });
    const recuo = 0.1 + (i % 3) * 0.2;
    d.chao.clear();
    d.beira.clear();
    for (const { gx, gy } of pedacos) {
      const [x, y] = [gx * LADO_DO_QUARTO, gy * LADO_DO_QUARTO];
      const l = LADO_DO_QUARTO;
      d.chao.poly([em(x, y), em(x + l, y), em(x + l, y + l), em(x, y + l)].flatMap((p) => [p.x, p.y])).fill({ color: cor, alpha: 0.14 });
    }
    for (const largura of [11, 6]) {
      for (const { gx, gy } of pedacos) {
        // Cada lado sem vizinho vira um traço, recuado; as pontas se ajustam para emendar nos cantos.
        for (const [fx, fy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
          if (ha(gx + fx, gy + fy)) continue;
          const [ax, ay] = [Math.abs(fy), Math.abs(fx)];
          const ponta = (sentido: 1 | -1) => {
            const [sx, sy] = [ax * sentido, ay * sentido];
            const segue = ha(gx + sx, gy + sy);
            const ajuste = !segue ? -recuo : ha(gx + sx + fx, gy + sy + fy) ? recuo : 0;
            const cx = (gx + 0.5 + fx / 2 + sx / 2) * LADO_DO_QUARTO - fx * recuo + sx * ajuste;
            const cy = (gy + 0.5 + fy / 2 + sy / 2) * LADO_DO_QUARTO - fy * recuo + sy * ajuste;
            return em(cx, cy);
          };
          const [de, ate] = [ponta(-1), ponta(1)];
          d.beira.moveTo(de.x, de.y).lineTo(ate.x, ate.y);
        }
      }
      d.beira.stroke({ color: largura > 6 ? 0xfbf5e8 : cor, width: largura, cap: 'round' });
    }

    for (const velho of d.placa.removeChildren()) velho.destroy({ children: true });
    const topo = pedacos.reduce<{ gx: number; gy: number } | null>((t, p) => (!t || p.gx + p.gy < t.gx + t.gy ? p : t), null);
    if (!topo) return;
    const texto = new Text({ text: o.nome(i), style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 28, fontWeight: '700', fill: '#fbf5e8' } });
    texto.anchor.set(0.5);
    const fundo = new Graphics().roundRect(-texto.width / 2 - 14, -20, texto.width + 28, 40, 12).fill(cor).stroke({ color: 0x4a342a, width: 3 });
    d.placa.addChild(fundo, texto);
    const p = em(topo.gx * LADO_DO_QUARTO + 0.9 + (i % 3) * 0.9, topo.gy * LADO_DO_QUARTO + 0.9);
    d.placa.position.set(p.x, p.y);
  }

  return {
    chao,
    beiras,
    /** Devolve se o desenho mudou. */
    mostrar(ajudantes: readonly Ajudante[], ms: number, o: PedidoDeAreas): boolean {
      let mudou = false;
      const passo = o.calmo ? 1 : Math.min(0.25, (ms - antes) / SUMICO_MS);
      antes = ms;
      for (const sobra of desenhos.splice(ajudantes.length)) {
        for (const c of [sobra.chao, sobra.beira, sobra.placa]) c.destroy({ children: true });
        mudou = true;
      }
      ajudantes.forEach((a, i) => {
        const d = (desenhos[i] ??= novo());
        const alvo = o.pintando !== null ? (o.pintando === i ? 1 : FRACA) : o.vendo.includes(i) ? 1 : 0;
        if (d.forca !== alvo) {
          d.forca = alvo > d.forca ? Math.min(alvo, d.forca + passo) : Math.max(alvo, d.forca - passo);
          d.chao.alpha = d.beira.alpha = d.placa.alpha = d.forca;
          d.chao.visible = d.beira.visible = d.placa.visible = d.forca > 0;
          mudou = true;
        }
        if (d.forca === 0) return;
        const chave = `${o.ancora}|${a.area.join(' ')}|${o.nome(i)}`;
        if (chave !== d.chave) {
          d.chave = chave;
          desenhar(d, i, a, o);
          mudou = true;
        }
        const escala = Math.max(1, 0.55 / o.zoom);
        if (d.placa.scale.x !== escala) {
          d.placa.scale.set(escala);
          mudou = true;
        }
      });
      return mudou;
    },
  };
}
