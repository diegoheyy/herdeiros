import { Application, Container, Graphics } from 'pixi.js';
import {
  ALTURA_DO_QUADRADO as A,
  LADO_DO_LOTE,
  LARGURA_DO_QUADRADO as L,
  chaveDoLote,
  doMundo,
  loteDoQuadrado,
  loteGuardado,
  paraMundo,
  tempoDeJogo,
  type ChaveLote,
  type CriarMundo,
  type Lote,
  type Ponto,
  type TempoDeJogo,
  type Toque,
} from '../contratos';
import { lotesVisiveis } from './visiveis';

/**
 * PROVISÓRIO, até `src/mundo/` e `src/mao/`. Chão isométrico que se arrasta e aproxima.
 *
 * Três coisas valem ser mantidas em quem vier no lugar:
 * - a câmera fica em números do JavaScript (15 algarismos) e cada lote vai para a placa de vídeo já
 *   descontado dela. Por isso o lote um milhão não treme;
 * - lote que sai da tela é destruído, e lote só é redesenhado quando o objeto dele muda;
 * - com nada mudando, a tela não é desenhada de novo: é o que mais poupa a bateria do celular.
 */
const ZOOM_MINIMO = 0.175;
const ZOOM_MAXIMO = 1.5;
/** Quanto o dedo pode escorregar e ainda ser um toque, em px. */
const FOLGA_DO_TOQUE = 8;

interface LoteDesenhado {
  lote: Lote;
  fases: string;
  readonly desenho: Graphics;
  /** Canto de cima do lote, em ponto do mundo. */
  readonly canto: Ponto;
}

export const criarMundoProvisorio: CriarMundo = async ({ raiz, jogo, regras, hora }) => {
  const app = new Application();
  await app.init({
    preference: 'webgl',
    resizeTo: raiz,
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio, 2),
    background: 0x8b9a6b,
  });
  app.stage.eventMode = 'none'; // os gestos são tratados aqui, direto no canvas
  app.ticker.remove(app.render, app); // quem manda desenhar é `atualizar`
  const tela = app.canvas;
  raiz.append(tela);

  const palco = new Container();
  app.stage.addChild(palco);

  let centro = paraMundo({ x: LADO_DO_LOTE / 2, y: LADO_DO_LOTE / 2 });
  // No celular em pé o lote inteiro cabe na largura.
  let zoom = Math.min(1, Math.max(ZOOM_MINIMO, (raiz.clientWidth / (LADO_DO_LOTE * L)) * 0.96));
  let desatualizado = true;
  const desenhados = new Map<ChaveLote, LoteDesenhado>();
  const ouvintesDoToque = new Set<(toque: Toque) => void>();

  function atualizar(): void {
    if (!desatualizado) return;
    desatualizado = false;
    const { width, height } = app.screen;
    const agora = tempoDeJogo(jogo.estado.relogio, hora());
    const visiveis = lotesVisiveis(centro, width / zoom, height / zoom);

    const ficam = new Set(visiveis.map(chaveDoLote));
    for (const [chave, { desenho }] of desenhados) {
      if (ficam.has(chave)) continue;
      desenho.destroy();
      desenhados.delete(chave);
    }

    palco.position.set(width / 2, height / 2);
    palco.scale.set(zoom);
    for (const endereco of visiveis) {
      const chave = chaveDoLote(endereco);
      const guardado = loteGuardado(jogo.estado, endereco);
      let item = desenhados.get(chave);
      if (!item) {
        const canto = paraMundo({ x: endereco.x * LADO_DO_LOTE, y: endereco.y * LADO_DO_LOTE });
        item = { lote: regras.lote(jogo.estado, endereco), fases: '', desenho: new Graphics(), canto };
        desenhados.set(chave, item);
        palco.addChild(item.desenho);
        desenhar(item, agora);
      } else if (guardado && (guardado !== item.lote || fasesDoLote(guardado, agora) !== item.fases)) {
        item.lote = guardado;
        desenhar(item, agora);
      }
      item.desenho.position.set(item.canto.x - centro.x, item.canto.y - centro.y);
    }
    app.render();
  }

  /** As plantas crescem sem ninguém mandar ação. */
  function conferirCrescimento(): void {
    const agora = tempoDeJogo(jogo.estado.relogio, hora());
    for (const { lote, fases } of desenhados.values()) {
      if (fasesDoLote(lote, agora) !== fases) desatualizado = true;
    }
  }

  function fasesDoLote(lote: Lote, agora: TempoDeJogo): string {
    let fases = '';
    for (const { planta } of lote.quadrados) if (planta) fases += regras.faseDaPlanta(planta, agora);
    return fases;
  }

  function desenhar(item: LoteDesenhado, agora: TempoDeJogo): void {
    const { desenho: g, lote } = item;
    item.fases = fasesDoLote(lote, agora);
    g.clear();
    losango(g, 0, 0, LADO_DO_LOTE).fill(lote.dono ? 0x9aa86f : 0x7d8b5f);
    lote.quadrados.forEach((q, i) => {
      const [x, y] = [i % LADO_DO_LOTE, Math.floor(i / LADO_DO_LOTE)];
      if (q.chao === 'limpo') losango(g, x, y, 1).fill(0xcdbb8f);
      if (q.chao === 'preparado') losango(g, x, y, 1).fill(0x8f6a4a);
      const meio = paraMundo({ x: x + 0.5, y: y + 0.5 });
      if (q.tralha) g.rect(meio.x - 14, meio.y - 18, 28, 24).fill(0x6b5a50);
      if (q.planta) {
        const fase = regras.faseDaPlanta(q.planta, agora);
        g.circle(meio.x, meio.y - 6 - fase * 4, 6 + fase * 6).fill(fase === 3 ? 0xe0a83a : 0x4f7a3a);
      }
    });
    for (let i = 1; i < LADO_DO_LOTE; i++) {
      linha(g, { x: i, y: 0 }, { x: i, y: LADO_DO_LOTE });
      linha(g, { x: 0, y: i }, { x: LADO_DO_LOTE, y: i });
    }
    g.stroke({ width: 2, color: 0x3b2a20, alpha: 0.15 });
    losango(g, 0, 0, LADO_DO_LOTE).stroke({ width: 4, color: 0x3b2a20, alpha: lote.dono ? 0.8 : 0.35 });
  }

  // Gestos: um dedo arrasta, dois aproximam. A câmera nunca anda sozinha, nem por embalo.
  const dedos = new Map<number, Ponto>();
  let inicioDoToque: { id: number; ponto: Ponto } | null = null;

  const lugar = (e: MouseEvent): Ponto => {
    const caixa = tela.getBoundingClientRect();
    return { x: e.clientX - caixa.left, y: e.clientY - caixa.top };
  };
  const noMundo = (p: Ponto): Ponto => ({
    x: centro.x + (p.x - app.screen.width / 2) / zoom,
    y: centro.y + (p.y - app.screen.height / 2) / zoom,
  });

  /** O ponto do mundo que estava em `de` passa a estar em `para`, com o zoom novo. */
  function mover(de: Ponto, para: Ponto, fator = 1): void {
    const preso = noMundo(de);
    zoom = Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, zoom * fator));
    centro = {
      x: preso.x - (para.x - app.screen.width / 2) / zoom,
      y: preso.y - (para.y - app.screen.height / 2) / zoom,
    };
    desatualizado = true;
  }

  function aoEncostar(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    tela.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, lugar(e));
    inicioDoToque = dedos.size === 1 ? { id: e.pointerId, ponto: lugar(e) } : null;
  }

  function aoMover(e: PointerEvent): void {
    const antes = dedos.get(e.pointerId);
    if (!antes) return;
    const depois = lugar(e);
    if (inicioDoToque) {
      // Dentro da folga o mapa espera; ao passar dela, anda tudo de uma vez e alcança o dedo.
      if (distancia(inicioDoToque.ponto, depois) < FOLGA_DO_TOQUE) return;
      inicioDoToque = null;
    }
    const outro = [...dedos].find(([id]) => id !== e.pointerId)?.[1];
    dedos.set(e.pointerId, depois);
    if (outro) mover(meio(antes, outro), meio(depois, outro), distancia(depois, outro) / Math.max(1, distancia(antes, outro)));
    else mover(antes, depois);
  }

  function aoSoltar(e: PointerEvent): void {
    if (!dedos.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && inicioDoToque?.id === e.pointerId) {
      const naTela = lugar(e);
      const { x, y } = doMundo(noMundo(naTela));
      const quadrado = { x: Math.floor(x), y: Math.floor(y) };
      for (const ouvinte of [...ouvintesDoToque]) ouvinte({ quadrado, lote: loteDoQuadrado(quadrado), naTela });
    }
    inicioDoToque = null;
  }

  function aoRolar(e: WheelEvent): void {
    e.preventDefault();
    const passo = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
    // Pinça no touchpad chega como roda com Ctrl e passos bem menores.
    mover(lugar(e), lugar(e), Math.exp(-passo * (e.ctrlKey ? 0.01 : 0.0015)));
  }

  tela.addEventListener('pointerdown', aoEncostar);
  tela.addEventListener('pointermove', aoMover);
  tela.addEventListener('pointerup', aoSoltar);
  tela.addEventListener('pointercancel', aoSoltar);
  tela.addEventListener('wheel', aoRolar, { passive: false });

  const pararDeOuvir = jogo.aoMudar(() => (desatualizado = true));
  const aoMudarTamanho = () => (desatualizado = true);
  app.renderer.on('resize', aoMudarTamanho);
  const crescimento = setInterval(conferirCrescimento, 500);
  app.ticker.add(atualizar);

  return {
    get camera() {
      return { centro: doMundo(centro), zoom };
    },
    usar() {
      // A mão de verdade é do chat Mundo e mão. Aqui o dedo sempre move o mapa.
    },
    irPara(lote) {
      centro = paraMundo({ x: (lote.x + 0.5) * LADO_DO_LOTE, y: (lote.y + 0.5) * LADO_DO_LOTE });
      desatualizado = true;
    },
    pontoNaTela(quadrado) {
      const p = paraMundo({ x: quadrado.x + 0.5, y: quadrado.y + 0.5 });
      return {
        x: (p.x - centro.x) * zoom + app.screen.width / 2,
        y: (p.y - centro.y) * zoom + app.screen.height / 2,
      };
    },
    aoTocar(ouvinte) {
      ouvintesDoToque.add(ouvinte);
      return () => ouvintesDoToque.delete(ouvinte);
    },
    get lotesDesenhados() {
      return desenhados.size;
    },
    destruir() {
      pararDeOuvir();
      clearInterval(crescimento);
      app.destroy({ removeView: true }, { children: true });
    },
  };
};

function losango(g: Graphics, x: number, y: number, lado: number): Graphics {
  const p = paraMundo({ x, y });
  return g.poly([p.x, p.y, p.x + (lado * L) / 2, p.y + (lado * A) / 2, p.x, p.y + lado * A, p.x - (lado * L) / 2, p.y + (lado * A) / 2]);
}

function linha(g: Graphics, de: Ponto, ate: Ponto): void {
  const [a, b] = [paraMundo(de), paraMundo(ate)];
  g.moveTo(a.x, a.y).lineTo(b.x, b.y);
}

function distancia(a: Ponto, b: Ponto): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function meio(a: Ponto, b: Ponto): Ponto {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
