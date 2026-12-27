import { ImageSource, Rectangle, Texture } from 'pixi.js';
import {
  FIGURAS_DA_ETAPA_1,
  LARGURA_DO_QUADRADO,
  conferirIndice,
  escolherQuadro,
  type Folha,
  type IdFerramenta,
  type IndiceDeFiguras,
  type NomeDaFigura,
  type NomeDaSequencia,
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

/** Dá a figura pelo nome: a da arte, se houver; senão, a de emergência. */
export interface Figuras {
  peca(nome: NomeDaFigura, pedido?: Partial<PedidoDeQuadro>): PecaComSombra;
  miudeza(nome: NomeDaMiudeza): Peca;
  /** A luva com o que a ferramenta segura. */
  mao(ferramenta: IdFerramenta): Peca;
  /** Cheia ou vazia. Enquanto a arte não tem a vazia, sai a cheia. */
  caminhonete(cheia: boolean, pedido: PedidoDeQuadro): PecaComSombra;
  /** Alguma figura está em forma lisa, porque a arte não baixou inteira. */
  readonly incompletas: boolean;
  destruir(): void;
}

/**
 * Nomes que a arte está fazendo e que os contratos ainda não têm. Chegando no `indice.json`, são usados sozinhos.
 * A ferramenta de limpar é uma foice na tela, e por dentro ainda se chama `pano`.
 */
const FOICE = 'mao/foice' as NomeDaFigura;
const VAZIA = { parada: 'paradaVazia', andando: 'andandoVazia' } as unknown as Partial<Record<NomeDaSequencia, NomeDaSequencia>>;

/** Onde ficam as folhas da arte, ao lado de `indice.json`. */
const PASTA = 'figuras/';

export async function abrirFiguras(indice: IndiceDeFiguras | null): Promise<Figuras> {
  const imagens = indice ? await baixarFolhas(indice) : null;
  // Folha que não baixou não impede o jogo: o que era dela sai em formas lisas.
  const daArte = indice && imagens ? indice : null;
  const faltam = FIGURAS_DA_ETAPA_1.filter((nome) => {
    const figura = daArte?.figuras[nome];
    return !figura || !imagens?.[figura.folha];
  });

  const fontesDaArte = (imagens ?? []).map((imagem) => imagem && fonte(imagem));
  const emergencia = faltam.length > 0 ? (await import('./sem-arte')).desenharSemArte(faltam) : null;
  const fonteDaEmergencia = emergencia && fonte(emergencia.tela);
  const { tela, miudezas } = desenharMiudezas();
  const fonteMiuda = fonte(tela);

  const falta = new Set(faltam);
  const prontas = new Map<Quadro, PecaComSombra>();
  const miudas = new Map<NomeDaMiudeza, Peca>();

  const figuras: Figuras = {
    peca(nome, pedido) {
      const semArte = falta.has(nome);
      const origem = semArte ? emergencia!.indice : daArte!;
      const figura = origem.figuras[nome];
      if (!figura) throw new Error(`Figura sem desenho: ${nome}`);
      const quadro = escolherQuadro(figura, { ms: 0, ...pedido });
      let peca = prontas.get(quadro);
      if (!peca) {
        const folha = origem.folhas[figura.folha]!;
        const imagem = semArte ? fonteDaEmergencia! : fontesDaArte[figura.folha]!;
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
    mao(ferramenta) {
      if (ferramenta !== 'pano') return figuras.peca(`mao/${ferramenta}`);
      const daFoice = daArte?.figuras[FOICE];
      return daFoice && imagens?.[daFoice.folha] ? figuras.peca(FOICE) : figuras.miudeza('foice');
    },
    caminhonete(cheia, pedido) {
      const figura = daArte?.figuras['movel/caminhonete'];
      const vazia = VAZIA[pedido.sequencia ?? 'parada'];
      const tem = figura?.modo === 'movel' && vazia && figura.sequencias[vazia];
      return figuras.peca('movel/caminhonete', !cheia && tem ? { ...pedido, sequencia: vazia } : pedido);
    },
    incompletas: faltam.length > 0,
    destruir() {
      for (const f of [...fontesDaArte, fonteDaEmergencia, fonteMiuda]) f?.destroy();
    },
  };
  return figuras;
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

/** `null` se não deu: o jogo abre assim mesmo, com formas lisas. */
export async function baixarIndice(): Promise<IndiceDeFiguras | null> {
  try {
    const indice = (await (await baixar(`${PASTA}indice.json`)).json()) as IndiceDeFiguras;
    const problemas = conferirIndice(indice);
    if (problemas.length > 0) throw new Error(problemas.join('; '));
    return indice;
  } catch (erro) {
    console.warn('O índice das figuras não abriu', erro);
    return null;
  }
}

/** Internet de celular falha à toa: tenta três vezes antes de desistir. */
async function baixar(arquivo: string): Promise<Response> {
  const endereco = new URL(arquivo, document.baseURI);
  // O nome do arquivo não muda de uma versão para outra: sem isto, índice novo com folha velha embaralha tudo.
  endereco.searchParams.set('v', __VERSAO__);
  for (let vez = 1; ; vez++) {
    try {
      const resposta = await fetch(endereco, { signal: AbortSignal.timeout(20_000) });
      if (!resposta.ok) throw new Error(`${resposta.status}`);
      return resposta;
    } catch (erro) {
      if (vez === 3) throw erro;
      await new Promise((ok) => setTimeout(ok, 400 * vez));
    }
  }
}

async function baixarFolhas(indice: IndiceDeFiguras): Promise<(ImageBitmap | null)[]> {
  return Promise.all(
    indice.folhas.map(async ({ arquivo }) => {
      try {
        const resposta = await baixar(PASTA + arquivo);
        // A placa espera a cor já multiplicada pela transparência; sem isto, a borda fica escura.
        return await createImageBitmap(await resposta.blob(), { premultiplyAlpha: 'premultiply' });
      } catch (erro) {
        console.warn(`Folha de figuras ${arquivo} não abriu`, erro);
        return null;
      }
    }),
  );
}
