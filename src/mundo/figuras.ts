import { ImageSource, Rectangle, Texture } from 'pixi.js';
import {
  FIGURAS_DA_ETAPA_1,
  FIGURAS_DA_ETAPA_2,
  FIGURAS_DO_COMECO_NOVO,
  LARGURA_DO_QUADRADO,
  conferirIndice,
  escolherQuadro,
  quadroDoGiro,
  type Folha,
  type IdFerramenta,
  type IndiceDeFiguras,
  type NomeDaFigura,
  type NomeDaSequencia,
  type PedidoDeQuadro,
  type Ponto,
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
  /** Pedaços por cima, na ordem, com o apoio no mesmo ponto: as rodas da caminhonete. */
  readonly sobre: readonly Peca[];
}

/** Dá a figura pelo nome: a da arte, se houver; senão, a de emergência. */
export interface Figuras {
  peca(nome: NomeDaFigura, pedido?: Partial<PedidoDeQuadro>): PecaComSombra;
  miudeza(nome: NomeDaMiudeza): Peca;
  /** A luva com o que a ferramenta segura. Sem a folha da arte, a foice sai desenhada aqui. */
  mao(ferramenta: IdFerramenta): Peca;
  readonly pulsoDaFoice: Ponto;
  /** Figura que só enfeita: `null` se a folha dela não baixou. */
  enfeite(nome: NomeDaFigura, pedido?: Partial<PedidoDeQuadro>): PecaComSombra | null;
  /** A caminhonete, ou o caminhão, no meio do cavalo de pau; `null` enquanto a folha não chegou. */
  giro(volta: number, caminhao?: boolean): PecaComSombra | null;
  /** Cheia ou vazia. */
  caminhonete(cheia: boolean, pedido: PedidoDeQuadro, caminhao?: boolean): PecaComSombra;
  /** Alguma figura está em forma lisa, porque a arte não baixou inteira. */
  readonly incompletas: boolean;
  /** As folhas dos ajudantes só baixam quando houver um. */
  chamarGente(): void;
  /** A casa grande, o caminhão e os detalhes: só quando a casa está perto disso. */
  chamarSede(): void;
  /** E as dos bichos, quando houver licença de um. */
  chamarBichos(): void;
  /** E as do campo (Etapa 5), quando a fazenda usa. */
  chamarCampo(): void;
  /** Só a folha em que está esta figura, sem o resto do grupo dela. */
  chamar(nome: NomeDaFigura): void;
  /** Fábricas, café e produtos feitos: só baixa quando a fazenda usa. */
  chamarFabricas(): void;
  /** Obras de água e energia (Etapa 7): só baixa quando há obra, ou a prévia de uma. */
  chamarNatureza(): void;
  destruir(): void;
}

/** Sem carga. Se a arte não tiver, sai a cheia. */
const VAZIA: Partial<Record<NomeDaSequencia, NomeDaSequencia>> = { parada: 'paradaVazia', andando: 'andandoVazia' };
/** Onde a mão segura a foice, contado do apoio: a da arte, e a de emergência. É em volta dali que o golpe gira. */
const PULSO_DA_ARTE: Ponto = { x: 90, y: -81 };
const PULSO_DA_EMERGENCIA: Ponto = { x: 48, y: -74 };

/** Onde ficam as folhas da arte, ao lado de `indice.json`. */
const PASTA = 'figuras/';

export async function abrirFiguras(indice: IndiceDeFiguras | null): Promise<Figuras> {
  const imagens = indice ? await baixarFolhas(indice) : null;
  // Folha que não baixou não impede o jogo: o que era dela sai em formas lisas.
  const daArte = indice && imagens ? indice : null;
  const faltam = [...FIGURAS_DA_ETAPA_1, ...FIGURAS_DO_COMECO_NOVO, ...FIGURAS_DA_ETAPA_2].filter((nome) => {
    const figura = daArte?.figuras[nome];
    // O que está numa folha de `depois` só é pedido como enfeite: até ela chegar, o jogo passa sem.
    return !figura || (!imagens?.[figura.folha] && !daArte!.folhas[figura.folha]!.depois);
  });

  const fontesDaArte = (imagens ?? []).map((imagem) => imagem && fonte(imagem));
  const emergencia = faltam.length > 0 ? (await import('./sem-arte')).desenharSemArte(faltam) : null;
  const fonteDaEmergencia = emergencia && fonte(emergencia.tela);
  const { tela, miudezas } = desenharMiudezas();
  const fonteMiuda = fonte(tela);

  const falta = new Set(faltam);
  const prontas = new Map<Quadro, PecaComSombra>();
  const miudas = new Map<NomeDaMiudeza, Peca>();

  /** As folhas de enfeite baixam com o jogo já aberto. */
  const pedidas = new Set<number>();
  const baixarUma = (i: number): void => {
    const folha = daArte?.folhas[i];
    if (!folha?.depois || pedidas.has(i)) return;
    pedidas.add(i);
    void baixarFolha(folha.arquivo).then((imagem) => {
      if (!imagem) return;
      imagens![i] = imagem;
      fontesDaArte[i] = fonte(imagem);
    });
  };
  const baixarDepois = (de: 'enfeite' | 'gente' | 'bichos' | 'sede' | 'descanso' | 'campo' | 'fabricas' | 'natureza') =>
    daArte?.folhas.forEach((folha, i) => {
      if (folha.depois && (folha.grupo ?? (folha.bichos ? 'bichos' : folha.gente ? 'gente' : 'enfeite')) === de) baixarUma(i);
    });
  baixarDepois('enfeite');
  let chamouAGente = false;
  let chamouOsBichos = false;
  let chamouASede = false;
  let chamouOCampo = false;
  let chamouAsFabricas = false;
  let chamouANatureza = false;

  /** O recorte da folha, guardado para não refazer a cada quadro. */
  const pronta = (quadro: Quadro, folha: Folha, imagem: ImageSource): PecaComSombra => {
    let peca = prontas.get(quadro);
    if (!peca) {
      peca = { ...recortar(imagem, folha, quadro), sombra: quadro.sombra ? recortar(imagem, folha, quadro.sombra) : null, sobre: (quadro.sobre ?? []).map((r) => recortar(imagem, folha, r)) };
      prontas.set(quadro, peca);
    }
    return peca;
  };

  const figuras: Figuras = {
    peca(nome, pedido) {
      const semArte = falta.has(nome);
      const origem = semArte ? emergencia!.indice : daArte!;
      const figura = origem.figuras[nome];
      if (!figura) throw new Error(`Figura sem desenho: ${nome}`);
      const quadro = escolherQuadro(figura, { ms: 0, ...pedido });
      return pronta(quadro, origem.folhas[figura.folha]!, semArte ? fonteDaEmergencia! : fontesDaArte[figura.folha]!);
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
      if (ferramenta !== 'foice') return figuras.peca(`mao/${ferramenta}`);
      return figuras.enfeite('mao/foice') ?? figuras.miudeza('foice');
    },
    get pulsoDaFoice() {
      return figuras.enfeite('mao/foice') ? PULSO_DA_ARTE : PULSO_DA_EMERGENCIA;
    },
    enfeite(nome, pedido) {
      const figura = daArte?.figuras[nome];
      return figura && imagens?.[figura.folha] ? figuras.peca(nome, pedido) : null;
    },
    giro(volta, caminhao) {
      const figura = daArte?.figuras[caminhao ? 'movel/caminhaoGirando' : 'movel/caminhoneteGirando'];
      const imagem = figura && fontesDaArte[figura.folha];
      return figura && figura.modo !== 'movel' && imagem ? pronta(quadroDoGiro(figura, volta), daArte!.folhas[figura.folha]!, imagem) : null;
    },
    caminhonete(cheia, pedido, caminhao) {
      const nome = caminhao && figuras.enfeite('movel/caminhao') ? 'movel/caminhao' : 'movel/caminhonete';
      const figura = daArte?.figuras[nome];
      const vazia = VAZIA[pedido.sequencia ?? 'parada'];
      const tem = figura?.modo === 'movel' && vazia && figura.sequencias[vazia];
      return figuras.peca(nome, !cheia && tem ? { ...pedido, sequencia: vazia } : pedido);
    },
    incompletas: faltam.length > 0,
    chamarGente() {
      if (!chamouAGente) {
        baixarDepois('gente');
        baixarDepois('descanso');
      }
      chamouAGente = true;
    },
    chamarSede() {
      if (!chamouASede) baixarDepois('sede');
      chamouASede = true;
    },
    chamarBichos() {
      if (!chamouOsBichos) baixarDepois('bichos');
      chamouOsBichos = true;
    },
    chamarCampo() {
      if (!chamouOCampo) baixarDepois('campo');
      chamouOCampo = true;
    },
    chamar(nome) {
      const figura = daArte?.figuras[nome];
      if (figura) baixarUma(figura.folha);
    },
    chamarFabricas() {
      if (!chamouAsFabricas) baixarDepois('fabricas');
      chamouAsFabricas = true;
    },
    chamarNatureza() {
      if (!chamouANatureza) baixarDepois('natureza');
      chamouANatureza = true;
    },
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
  return Promise.all(indice.folhas.map(({ arquivo, depois }) => (depois ? null : baixarFolha(arquivo))));
}

async function baixarFolha(arquivo: string): Promise<ImageBitmap | null> {
  try {
    const resposta = await baixar(PASTA + arquivo);
    // A placa espera a cor já multiplicada pela transparência; sem isto, a borda fica escura.
    return await createImageBitmap(await resposta.blob(), { premultiplyAlpha: 'premultiply' });
  } catch (erro) {
    console.warn(`Folha de figuras ${arquivo} não abriu`, erro);
    return null;
  }
}
