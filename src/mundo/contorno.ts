import { Container, Sprite, Texture } from 'pixi.js';

/**
 * O CONTORNO DO QUE SE TOCA
 *
 * Um fio claro na forma da própria figura: o desenho dela carimbado em volta, numa cor só, com o miolo
 * tirado. Faz-se uma vez por figura e fica guardado.
 */
const COR = '#fff1a8';
/** Grossura em pontos do mundo. */
const GROSSURA = 5;

interface Feito {
  readonly textura: Texture;
  readonly sobra: number;
}

const feitos = new WeakMap<Texture, Feito | null>();

function contornar(figura: Texture, escala: number): Feito | null {
  let feito = feitos.get(figura);
  if (feito !== undefined) return feito;
  const { frame, source } = figura;
  const r = source.resolution;
  const [w, h] = [Math.round(frame.width * r), Math.round(frame.height * r)];
  const sobra = Math.max(2, Math.round((GROSSURA / escala) * r));
  const tela = document.createElement('canvas');
  [tela.width, tela.height] = [w + sobra * 2, h + sobra * 2];
  const c = tela.getContext('2d')!;
  const carimbar = (dx: number, dy: number) => c.drawImage(source.resource as CanvasImageSource, frame.x * r, frame.y * r, w, h, sobra + dx, sobra + dy, w, h);
  try {
    for (let i = 0; i < 12; i++) carimbar(Math.cos((i * Math.PI) / 6) * sobra, Math.sin((i * Math.PI) / 6) * sobra);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = COR;
    c.fillRect(0, 0, tela.width, tela.height);
    c.globalCompositeOperation = 'destination-out';
    carimbar(0, 0);
    feito = { textura: Texture.from(tela), sobra: sobra / r };
    feito.textura.source.resolution = r;
  } catch {
    feito = null; // figura que não se deixa desenhar: fica sem contorno
  }
  feitos.set(figura, feito);
  return feito;
}

export interface Contornado {
  readonly figura: Sprite;
  /** De 0 a 1. */
  readonly forca: number;
}

export function montarContornos() {
  const camada = new Container();
  return {
    camada,
    /** Põe um contorno em cada figura da lista, no lugar e no tamanho em que ela está agora. */
    mostrar(lista: readonly Contornado[]): void {
      let n = 0;
      for (const { figura, forca } of lista) {
        if (figura.destroyed || !figura.visible) continue;
        const { texture: textura, anchor, scale } = figura;
        const feito = contornar(textura, Math.abs(scale.x) || 1);
        if (!feito) continue;
        const s = (camada.children[n] as Sprite | undefined) ?? camada.addChild(new Sprite());
        s.texture = feito.textura;
        const [w, h] = [textura.frame.width, textura.frame.height];
        s.anchor.set((anchor.x * w + feito.sobra) / (w + feito.sobra * 2), (anchor.y * h + feito.sobra) / (h + feito.sobra * 2));
        const em = camada.toLocal(figura.toGlobal({ x: 0, y: 0 }));
        s.position.set(em.x, em.y);
        // O tamanho na tela é o da figura, com o que os pais dela escalam. Medido por dois pontos: `worldTransform` só
        // fica certo depois do primeiro desenho, e o contorno de um lote que acaba de entrar saía enorme.
        const lado = camada.toLocal(figura.toGlobal({ x: 1, y: 0 }));
        const baixo = camada.toLocal(figura.toGlobal({ x: 0, y: 1 }));
        s.scale.set(lado.x - em.x || scale.x, baixo.y - em.y || scale.y);
        s.alpha = forca;
        s.visible = true;
        n++;
      }
      for (const sobra of camada.children.slice(n)) sobra.visible = false;
    },
  };
}
