import { Container, Matrix, Rectangle, RenderTexture, Sprite, TilingSprite, Texture, type Renderer } from 'pixi.js';
import { ALTURA_DO_QUADRADO, LADO_DO_LOTE, LARGURA_DO_QUADRADO, LOTE_DA_SEDE, chaveDoLote, type ChaveLote, type EnderecoLote, type Ponto } from '../contratos';
import { cantoDoLote, type CameraDoMapa } from './camera';
import type { LoteNoMapa } from './lote-no-mapa';

/**
 * O MATO DE LONGE: com a fazenda inteira na tela aparecem centenas, ou milhares, de lotes que não são dele, cada um com
 * centenas de figuras. Ali o mato é um desenho só, copiado de oito lotes de verdade, que se repete até a beira da tela:
 * o custo é o mesmo de qualquer distância. Só a estrada sem fim, que passa por cima, tem uma figura por lote.
 */
const [LARGO, ALTO] = [LADO_DO_LOTE * LARGURA_DO_QUADRADO, LADO_DO_LOTE * ALTURA_DO_QUADRADO];
/** O pedaço que se repete, em unidades do mundo: cabem nele oito lotes diferentes. */
const [TRECHO_X, TRECHO_Y] = [LARGO * 2, ALTO * 2];
/** Pontos da cópia por unidade do mundo. Com isto o trecho tem 1024 x 512, que a placa sabe encolher sem tremer. */
const NITIDEZ = 1 / 3;
/** O que passa do losango do lote: a copa das árvores em cima, e a beira das figuras embaixo. */
const QUADRO = new Rectangle(-LARGO / 2, -230, LARGO, ALTO + 270);
/** A mesma transparência das sombras do mapa. */
const SOMBRA = 0.27;
/** De onde se copia: tão longe que nunca há cerca nem placa. */
const LONGE = 4000;
const MODELOS_DA_ESTRADA = 4;

const resto = (n: number, por: number): number => ((n % por) + por) % por;

/**
 * Manchas grandes e suaves de tom por cima do mato, para a repetição não virar fileira. O pedaço delas é bem
 * maior que o do mato, e não é múltiplo dele; a conta é do mundo, então elas não andam com a câmera.
 */
const [MANCHAS_X, MANCHAS_Y] = [TRECHO_X * 3.7, TRECHO_Y * 4.3];
const LADO_DAS_MANCHAS = 256;
/** Onde, de que tamanho e se é clara: fixo, para o campo ser sempre o mesmo. Em partes do pedaço. */
const MANCHAS: readonly (readonly [number, number, number, boolean])[] = [
  [0.1, 0.15, 0.24, false], [0.46, 0.06, 0.18, true], [0.76, 0.24, 0.27, false], [0.28, 0.4, 0.22, true],
  [0.58, 0.48, 0.2, false], [0.93, 0.58, 0.2, true], [0.14, 0.68, 0.26, false], [0.44, 0.78, 0.25, true],
  [0.73, 0.84, 0.19, false], [0.62, 0.22, 0.13, true], [0.34, 0.2, 0.12, false], [0.86, 0.95, 0.15, true],
];

function pintarManchas(): Texture {
  const tela = document.createElement('canvas');
  tela.width = tela.height = LADO_DAS_MANCHAS;
  const c = tela.getContext('2d')!;
  for (const [x, y, raio, clara] of MANCHAS) {
    const cor = clara ? '255, 247, 216' : '104, 88, 52';
    // Também nas oito cópias em volta, para a que passa da beira entrar pelo outro lado.
    for (const dx of [-1, 0, 1]) {
      for (const dy of [-1, 0, 1]) {
        const [cx, cy, r] = [(x + dx) * LADO_DAS_MANCHAS, (y + dy) * LADO_DAS_MANCHAS, raio * LADO_DAS_MANCHAS];
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(${cor}, ${clara ? 0.34 : 0.26})`);
        g.addColorStop(0.55, `rgba(${cor}, ${clara ? 0.2 : 0.16})`);
        g.addColorStop(1, `rgba(${cor}, 0)`);
        c.fillStyle = g;
        c.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
  }
  return Texture.from(tela);
}

export function montarMatoDeLonge(renderer: Renderer, criar: (lote: EnderecoLote) => LoteNoMapa) {
  const camada = new Container({ visible: false });
  const estrada = new Container();
  const postos = new Map<ChaveLote, { readonly canto: Ponto; readonly figura: Sprite }>();
  let mato: TilingSprite | null = null;
  let manchas: TilingSprite | null = null;
  let daEstrada: Texture[] = [];

  function copiar(lote: EnderecoLote): Texture {
    const item = criar(lote);
    const tudo = new Container();
    item.sombras.alpha = SOMBRA;
    tudo.addChild(item.chao, item.sombras, item.coisas);
    const textura = renderer.generateTexture({ target: tudo, frame: QUADRO, resolution: NITIDEZ, textureSourceOptions: { autoGenerateMipmaps: true } });
    textura.source.updateMipmaps();
    item.destruir();
    tudo.destroy();
    return textura;
  }

  /** Uma cópia por passo: inteira de uma vez, trava o celular por meio segundo. */
  function* preparar(): Generator<void, void> {
    const modelos = new Map<string, Texture>();
    const trecho = new Container();
    // Todos os lotes que encostam no trecho, do fundo para a frente. Os que se repetem usam a mesma cópia.
    for (let soma = -3; soma <= 5; soma++) {
      for (let dif = -3; dif <= 5; dif++) {
        if (resto(soma, 2) !== resto(dif, 2)) continue;
        const [a, b] = [resto(dif, 4), resto(soma, 4)];
        const qual = `${a},${b}`;
        if (!modelos.has(qual)) {
          modelos.set(qual, copiar({ x: LONGE + (a + b) / 2, y: LONGE + (b - a) / 2 }));
          yield;
        }
        const modelo = modelos.get(qual)!;
        const s = trecho.addChild(new Sprite(modelo));
        s.position.set((dif * LARGO) / 2 + QUADRO.x, (soma * ALTO) / 2 + QUADRO.y);
      }
    }
    const textura = RenderTexture.create({ width: TRECHO_X, height: TRECHO_Y, resolution: NITIDEZ, autoGenerateMipmaps: true });
    renderer.render({ container: trecho, target: textura, transform: new Matrix() });
    textura.source.updateMipmaps();
    trecho.destroy({ children: true });
    for (const modelo of modelos.values()) modelo.destroy(true);
    for (let i = 0; i < MODELOS_DA_ESTRADA; i++) {
      yield;
      daEstrada.push(copiar({ x: LONGE + i, y: LOTE_DA_SEDE.y }));
    }
    mato = new TilingSprite({ texture: textura, width: 1, height: 1 });
    manchas = new TilingSprite({ texture: pintarManchas(), width: 1, height: 1 });
    camada.addChild(mato, manchas, estrada);
  }
  let passos: Generator<void, void> | null = null;
  const passo = (): boolean => !(passos ??= preparar()).next().done;

  return {
    camada,
    /** `null`: perto, cada lote se desenha inteiro. `daRua` são os lotes por onde passa a estrada, e que ninguém comprou. */
    mostrar(camera: CameraDoMapa | null, daRua: readonly EnderecoLote[] = []): void {
      camada.visible = camera !== null;
      if (!camera) return;
      while (!mato) passo();
      const { zoom } = camera;
      mato.width = camera.largura;
      mato.height = camera.altura;
      mato.tileScale.set(zoom);
      // O começo do trecho que está na tela, contado do mundo: assim a conta não perde precisão longe da origem.
      const canto = camera.noMundo({ x: 0, y: 0 });
      mato.tilePosition.set(-resto(canto.x, TRECHO_X) * zoom, -resto(canto.y, TRECHO_Y) * zoom);
      manchas!.width = camera.largura;
      manchas!.height = camera.altura;
      manchas!.tileScale.set((MANCHAS_X / LADO_DAS_MANCHAS) * zoom, (MANCHAS_Y / LADO_DAS_MANCHAS) * zoom);
      manchas!.tilePosition.set(-resto(canto.x, MANCHAS_X) * zoom, -resto(canto.y, MANCHAS_Y) * zoom);

      const ficam = new Set(daRua.map(chaveDoLote));
      for (const [chave, { figura }] of postos) {
        if (ficam.has(chave)) continue;
        figura.destroy();
        postos.delete(chave);
      }
      for (const lote of daRua) {
        const chave = chaveDoLote(lote);
        if (!postos.has(chave)) postos.set(chave, { canto: cantoDoLote(lote), figura: estrada.addChild(new Sprite(daEstrada[resto(lote.x, MODELOS_DA_ESTRADA)]!)) });
        const { canto: em, figura } = postos.get(chave)!;
        const p = camera.naTela({ x: em.x + QUADRO.x, y: em.y + QUADRO.y });
        figura.position.set(p.x, p.y);
        figura.scale.set(zoom);
      }
    },
    /** Com o mapa parado, deixa pronta mais uma cópia. Devolve se ainda falta. */
    adiantar: (): boolean => mato === null && passo(),
    /** A placa de vídeo perdeu as cópias: refaz na próxima vez. */
    esquecer(): void {
      passos = null;
      for (const { figura } of postos.values()) figura.destroy();
      postos.clear();
      for (const textura of daEstrada) textura.destroy(true);
      mato?.texture.destroy(true);
      mato?.destroy();
      manchas?.texture.destroy(true);
      manchas?.destroy();
      mato = manchas = null;
      daEstrada = [];
    },
  };
}
