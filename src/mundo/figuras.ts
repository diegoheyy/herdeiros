import { ImageSource, Rectangle, Texture } from 'pixi.js';
import {
  FIGURAS_DA_ETAPA_1,
  LARGURA_DO_QUADRADO,
  escolherQuadro,
  type Folha,
  type IndiceDeFiguras,
  type NomeDaFigura,
  type PedidoDeQuadro,
  type Quadro,
  type Recorte,
} from '../contratos';
import { PIXELS_POR_QUADRADO, desenharMiudezas, type Miudeza, type NomeDaMiudeza } from './miudezas';

/** Um recorte pronto para virar sprite. `ax` e `ay` são o apoio, em fração do recorte. */
export interface Peca {
  readonly textura: Texture;
  readonly ax: number;
  readonly ay: number;
  /** De pixels da folha para unidades do mundo. */
  readonly escala: number;
}

export interface PecaComSombra extends Peca {
  readonly sombra: Peca | null;
}

/** Dá a figura pelo nome: a da arte, se houver; senão, a provisória. */
export interface Figuras {
  peca(nome: NomeDaFigura, pedido?: Partial<PedidoDeQuadro>): PecaComSombra;
  miudeza(nome: NomeDaMiudeza): Peca;
  destruir(): void;
}

/** Onde ficam as folhas da arte, ao lado de `indice.json`. */
const PASTA = 'figuras/';

export async function abrirFiguras(indice: IndiceDeFiguras | null): Promise<Figuras> {
  const imagens = indice ? await baixarFolhas(indice) : null;
  // Folha que não baixou vale como folha que não veio: o jogo abre com o desenho provisório.
  const daArte = indice && imagens ? indice : null;
  const faltam = FIGURAS_DA_ETAPA_1.filter((nome) => {
    const figura = daArte?.figuras[nome];
    return !figura || !imagens?.[figura.folha];
  });

  const fontesDaArte = (imagens ?? []).map((imagem) => imagem && fonte(imagem));
  const provisorias = faltam.length > 0 ? (await import('./provisorias')).desenharProvisorias(faltam) : null;
  const fonteProvisoria = provisorias && fonte(provisorias.tela);
  const { tela, miudezas } = desenharMiudezas();
  const fonteMiuda = fonte(tela);

  const falta = new Set(faltam);
  const prontas = new Map<Quadro, PecaComSombra>();
  const miudas = new Map<NomeDaMiudeza, Peca>();

  return {
    peca(nome, pedido) {
      const provisoria = falta.has(nome);
      const origem = provisoria ? provisorias!.indice : daArte!;
      const figura = origem.figuras[nome];
      if (!figura) throw new Error(`Figura sem desenho: ${nome}`);
      const quadro = escolherQuadro(figura, { ms: 0, ...pedido });
      let peca = prontas.get(quadro);
      if (!peca) {
        const folha = origem.folhas[figura.folha]!;
        const imagem = provisoria ? fonteProvisoria! : fontesDaArte[figura.folha]!;
        peca = { ...recortar(imagem, folha, quadro), sombra: quadro.sombra ? recortar(imagem, folha, quadro.sombra) : null };
        prontas.set(quadro, peca);
      }
      return peca;
    },
    miudeza(nome) {
      let peca = miudas.get(nome);
      if (!peca) {
        const m: Miudeza | undefined = miudezas.get(nome);
        if (!m) throw new Error(`Miudeza sem desenho: ${nome}`);
        peca = recortar(fonteMiuda, { pixelsPorQuadrado: PIXELS_POR_QUADRADO }, m);
        miudas.set(nome, peca);
      }
      return peca;
    },
    destruir() {
      for (const f of [...fontesDaArte, fonteProvisoria, fonteMiuda]) f?.destroy();
    },
  };
}

function recortar(fonteDaFolha: ImageSource, folha: Pick<Folha, 'pixelsPorQuadrado'>, r: Recorte): Peca {
  return {
    textura: new Texture({ source: fonteDaFolha, frame: new Rectangle(r.x, r.y, r.largura, r.altura) }),
    ax: r.apoio.x / r.largura,
    ay: r.apoio.y / r.altura,
    escala: LARGURA_DO_QUADRADO / folha.pixelsPorQuadrado,
  };
}

/** Com miniaturas prontas (mipmaps), o mapa visto de longe não pisca ao arrastar. */
function fonte(imagem: HTMLCanvasElement | ImageBitmap): ImageSource {
  return new ImageSource({ resource: imagem, autoGenerateMipmaps: true, scaleMode: 'linear', mipmapFilter: 'linear' });
}

async function baixarFolhas(indice: IndiceDeFiguras): Promise<(ImageBitmap | null)[]> {
  return Promise.all(
    indice.folhas.map(async ({ arquivo }) => {
      try {
        const resposta = await fetch(new URL(PASTA + arquivo, document.baseURI));
        if (!resposta.ok) throw new Error(`${resposta.status}`);
        // A placa espera a cor já multiplicada pela transparência; sem isto, a borda fica escura.
        return await createImageBitmap(await resposta.blob(), { premultiplyAlpha: 'premultiply' });
      } catch (erro) {
        console.warn(`Folha de figuras ${arquivo} não abriu; usando o desenho provisório`, erro);
        return null;
      }
    }),
  );
}
